import { mkdirSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import type {
  LocalPreviewDatabase,
  LocalDbRequest,
} from './localPreviewDatabase';
import { readLocalPreviewManifest } from './localPreviewManifest';
import { ReleaseManager } from './releaseManager';
import { validateDatabaseProject } from '../../scripts/database-contract.mjs';

const DB_API_PATH = '/__lingguang__/db';
const MANIFEST_API_PATH = '/__lingguang__/manifest';
const RELEASE_CONTEXT_PATH = '/__lingguang__/release/context';
const RELEASE_PREVIEW_PATH = '/__lingguang__/release/preview';
const RELEASE_FORMAL_PATH = '/__lingguang__/release/formal';
const RELEASE_RESUME_PATH = '/__lingguang__/release/resume';
const RELEASE_JOB_PREFIX = '/__lingguang__/release/jobs/';
const MAX_BODY_BYTES = 32 * 1024 * 1024;

type UnknownRecord = Record<string, unknown>;

function toRecord(value: unknown): UnknownRecord {
  return typeof value === 'object' && value !== null
    ? (value as UnknownRecord)
    : {};
}

function parseDbRequest(value: unknown): LocalDbRequest | null {
  const record = toRecord(value);
  const sql = record['sql'];
  const binds = record['binds'];
  const timeoutMs = record['timeoutMs'];
  if (typeof sql !== 'string' || sql.trim() === '') {
    return null;
  }
  if (binds !== undefined && !Array.isArray(binds)) {
    return null;
  }
  if (timeoutMs !== undefined && typeof timeoutMs !== 'number') {
    return null;
  }
  return {
    sql,
    ...(Array.isArray(binds) ? { binds } : {}),
    ...(typeof timeoutMs === 'number' ? { timeoutMs } : {}),
  };
}

async function readJsonBody(request: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    request.on('data', (chunk: unknown) => {
      if (!(chunk instanceof Uint8Array)) {
        reject(new TypeError('Unsupported request body chunk'));
        return;
      }
      totalBytes += chunk.byteLength;
      if (totalBytes > MAX_BODY_BYTES) {
        reject(new Error('Request body is too large'));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.once('end', () => {
      try {
        const body = Buffer.concat(chunks).toString('utf8');
        resolve(JSON.parse(body) as unknown);
      } catch (error) {
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    });
    request.once('error', (error: Error) => {
      reject(error);
    });
  });
}

function sendJson(
  response: ServerResponse,
  statusCode: number,
  value: unknown,
): void {
  response.statusCode = statusCode;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.end(JSON.stringify(value));
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function localPreviewApiPlugin(projectRoot: string): Plugin {
  const localDataDirectory = join(projectRoot, '.local-preview');
  const databasePath = join(localDataDirectory, 'app.sqlite');
  let localDatabase: LocalPreviewDatabase | undefined;
  const releaseManager = new ReleaseManager(projectRoot);
  const releaseSessionToken = randomBytes(24).toString('base64url');

  return {
    name: 'local-preview-api',
    apply: 'serve',
    async configureServer(server) {
      const manifestPath = join(projectRoot, 'manifest.json');
      mkdirSync(localDataDirectory, { recursive: true });
      const { LocalPreviewDatabase: LocalPreviewDatabaseConstructor } =
        await import('./localPreviewDatabase');
      const databaseBundle = validateDatabaseProject({ projectRoot });
      localDatabase = new LocalPreviewDatabaseConstructor({
        databasePath,
        databaseBundle,
      });
      await releaseManager.initialize();
      console.info('[local-preview] SQLite ready', {
        databasePath,
        migrations: localDatabase.migrationIds,
      });

      server.httpServer?.once('close', () => {
        localDatabase?.close();
        localDatabase = undefined;
      });

      server.watcher.add(manifestPath);
      server.watcher.on('change', (changedPath) => {
        if (changedPath === manifestPath) {
          server.ws.send({ type: 'full-reload' });
        }
      });

      server.middlewares.use((request, response, next) => {
        const requestUrl = new URL(request.url ?? '/', 'http://127.0.0.1');
        const isReleasePath =
          requestUrl.pathname === RELEASE_CONTEXT_PATH ||
          requestUrl.pathname === RELEASE_PREVIEW_PATH ||
          requestUrl.pathname === RELEASE_FORMAL_PATH ||
          requestUrl.pathname === RELEASE_RESUME_PATH ||
          requestUrl.pathname.startsWith(RELEASE_JOB_PREFIX);
        if (isReleasePath) {
          const expectedOrigin = `http://${request.headers.host ?? ''}`;
          if (
            request.headers.origin !== undefined &&
            request.headers.origin !== expectedOrigin
          ) {
            sendJson(response, 403, {
              message: 'Release API origin check failed',
            });
            return;
          }
          if (requestUrl.pathname === RELEASE_CONTEXT_PATH) {
            if (request.method !== 'GET') {
              sendJson(response, 405, { message: 'Method not allowed' });
              return;
            }
            void releaseManager
              .context()
              .then((context) => {
                sendJson(response, 200, {
                  ...context,
                  sessionToken: releaseSessionToken,
                });
              })
              .catch((error: unknown) => {
                sendJson(response, 500, { message: getErrorMessage(error) });
              });
            return;
          }
          if (
            request.headers['x-lingguang-release-session'] !==
            releaseSessionToken
          ) {
            sendJson(response, 403, {
              message: 'Release API session check failed',
            });
            return;
          }
          if (
            requestUrl.pathname === RELEASE_PREVIEW_PATH ||
            requestUrl.pathname === RELEASE_FORMAL_PATH ||
            requestUrl.pathname === RELEASE_RESUME_PATH
          ) {
            if (request.method !== 'POST') {
              sendJson(response, 405, { message: 'Method not allowed' });
              return;
            }
            const start =
              requestUrl.pathname === RELEASE_PREVIEW_PATH
                ? releaseManager.startPreview()
                : requestUrl.pathname === RELEASE_FORMAL_PATH
                  ? releaseManager.startFormal()
                  : releaseManager.resumeCurrentJob();
            void start
              .then((job) => {
                sendJson(response, 202, job);
              })
              .catch((error: unknown) => {
                sendJson(response, 409, { message: getErrorMessage(error) });
              });
            return;
          }
          if (requestUrl.pathname.startsWith(RELEASE_JOB_PREFIX)) {
            if (request.method !== 'GET') {
              sendJson(response, 405, { message: 'Method not allowed' });
              return;
            }
            const jobId = decodeURIComponent(
              requestUrl.pathname.slice(RELEASE_JOB_PREFIX.length),
            );
            const job = releaseManager.getJob(jobId);
            sendJson(
              response,
              job === undefined ? 404 : 200,
              job ?? { message: 'Release job not found' },
            );
            return;
          }
        }
        if (requestUrl.pathname === MANIFEST_API_PATH) {
          if (request.method !== 'GET') {
            sendJson(response, 405, { message: 'Method not allowed' });
            return;
          }
          void readLocalPreviewManifest(projectRoot)
            .then((manifest) => {
              sendJson(response, 200, manifest);
            })
            .catch((error: unknown) => {
              sendJson(response, 500, { message: getErrorMessage(error) });
            });
          return;
        }
        if (requestUrl.pathname !== DB_API_PATH) {
          next();
          return;
        }
        if (request.method !== 'POST') {
          sendJson(response, 405, { message: 'Method not allowed' });
          return;
        }

        void readJsonBody(request)
          .then((bodyValue) => {
            const body = toRecord(bodyValue);
            const action = body['action'];
            const dbRequest = parseDbRequest(body['request']);
            if (
              (action !== 'lingguang.db.query' &&
                action !== 'lingguang.db.execute') ||
              dbRequest === null
            ) {
              sendJson(response, 400, { message: 'Invalid local DB request' });
              return;
            }
            if (localDatabase === undefined) {
              sendJson(response, 503, {
                message: 'Local database is unavailable',
              });
              return;
            }

            const result =
              action === 'lingguang.db.query'
                ? localDatabase.query(dbRequest)
                : localDatabase.execute(dbRequest);
            sendJson(response, 200, result);
          })
          .catch((error: unknown) => {
            sendJson(response, 500, { message: getErrorMessage(error) });
          });
      });
    },
  };
}
