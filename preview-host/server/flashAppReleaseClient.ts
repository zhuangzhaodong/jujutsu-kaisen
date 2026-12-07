import { readFile, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { resolve } from 'node:path';

const API_BASE_URL = 'https://cognihome.lingguang.com';
const RELEASE_PATH = '/openapi/flashapp/releaseApp.json';
const QUERY_PATH = '/openapi/flashapp/queryAppInfo.json';
const TOKEN_ENV = 'LINGGUANG_FLASH_APPS_ACCESS_TOKEN';

type UnknownRecord = Record<string, unknown>;

export type ReleaseResult = {
  instanceId: string;
};

export type QueryResult = {
  artifactId?: string;
  artifactVersion?: string;
  errorCode?: string;
  errorMessage?: string;
  instanceId?: string;
  name?: string;
  packageUrl?: string;
  status?: string;
};

export class ReleaseSubmissionUnknownError extends Error {}

function toRecord(value: unknown): UnknownRecord {
  return typeof value === 'object' && value !== null
    ? (value as UnknownRecord)
    : {};
}

function nonEmptyString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`平台响应缺少 ${field}`);
  }
  return value.trim();
}

function normalizeToken(value: string): string {
  const trimmed = value.trim();
  const token = trimmed.toLowerCase().startsWith('bearer ')
    ? trimmed.slice(7).trim()
    : trimmed;
  if (
    token === '' ||
    token.toLowerCase().startsWith('replace-') ||
    token === 'yourAccessToken'
  ) {
    throw new Error('Access Token 未配置或仍是占位值');
  }
  return token;
}

export function redactAccessToken(value: string, token: string): string {
  if (token === '') return value;
  return value
    .replaceAll(`Bearer ${token}`, 'Bearer [REDACTED]')
    .replaceAll(token, '[REDACTED]');
}

export function accessTokenConfigPath(): string {
  if (process.platform === 'win32') {
    const configuredRoot = process.env['APPDATA'];
    const root =
      configuredRoot === undefined || configuredRoot.trim() === ''
        ? resolve(homedir(), 'AppData', 'Roaming')
        : resolve(configuredRoot);
    return resolve(root, 'lingguang-flash-apps', 'config.json');
  }
  const configuredRoot = process.env['XDG_CONFIG_HOME'];
  const root =
    configuredRoot === undefined || configuredRoot.trim() === ''
      ? resolve(homedir(), '.config')
      : resolve(configuredRoot);
  return resolve(root, 'lingguang-flash-apps', 'config.json');
}

export async function loadAccessToken(): Promise<string> {
  const environmentToken = process.env[TOKEN_ENV];
  if (environmentToken !== undefined && environmentToken.trim() !== '') {
    return normalizeToken(environmentToken);
  }

  const configPath = accessTokenConfigPath();
  if (process.platform !== 'win32') {
    const permissions = (await stat(configPath)).mode & 0o777;
    if ((permissions & 0o077) !== 0)
      throw new Error(`Access Token 配置权限必须为 0600: ${configPath}`);
  }
  let value: unknown;
  try {
    value = JSON.parse(await readFile(configPath, 'utf8')) as unknown;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`无法读取 Access Token 配置 ${configPath}: ${message}`);
  }
  const accessToken = toRecord(value)['access_token'];
  if (typeof accessToken !== 'string') {
    throw new Error(`Access Token 配置缺少 access_token: ${configPath}`);
  }
  return normalizeToken(accessToken);
}

async function parseResponse(
  response: Response,
  operation: string,
  token: string,
): Promise<UnknownRecord> {
  const text = await response.text();
  if (!response.ok) {
    throw new Error(
      `${operation} 返回 HTTP ${String(response.status)}: ${redactAccessToken(text, token)}`,
    );
  }

  let value: unknown;
  try {
    value = JSON.parse(text) as unknown;
  } catch {
    throw new Error(
      `${operation} 返回了非 JSON 响应: ${redactAccessToken(text, token)}`,
    );
  }
  const payload = toRecord(value);
  const stat = payload['stat'];
  if (
    (typeof stat === 'string' &&
      ['deny', 'fail', 'failed'].includes(stat.toLowerCase())) ||
    payload['success'] !== true ||
    payload['code'] !== 'SUCCESS'
  ) {
    throw new Error(`${operation} 失败: ${redactAccessToken(text, token)}`);
  }
  return payload;
}

export class FlashAppReleaseClient {
  readonly #token: string;

  constructor(token: string) {
    this.#token = normalizeToken(token);
  }

  async release(
    packagePath: string,
    options: { artifactId?: string; preview: boolean },
  ): Promise<ReleaseResult> {
    const packageBytes = await readFile(packagePath);
    const form = new FormData();
    if (options.preview) form.append('preview', 'true');
    if (options.artifactId !== undefined)
      form.append('artifactId', options.artifactId);
    form.append(
      'Filedata',
      new Blob([packageBytes], { type: 'application/gzip' }),
      'flash-app-source.tar.gz',
    );

    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}${RELEASE_PATH}`, {
        method: 'POST',
        headers: {
          Accept: 'application/json, text/plain, */*',
          Authorization: `Bearer ${this.#token}`,
          Origin: 'https://www.lingguang.com',
          Referer: 'https://www.lingguang.com/',
        },
        body: form,
        signal: AbortSignal.timeout(300_000),
      });
    } catch (error) {
      throw new ReleaseSubmissionUnknownError(
        `提交发布传输失败，平台是否受理未知: ${redactAccessToken(String(error), this.#token)}`,
      );
    }
    const payload = await parseResponse(response, '提交发布', this.#token);
    const result = toRecord(payload['result']);
    return {
      instanceId: nonEmptyString(result['instanceId'], 'result.instanceId'),
    };
  }

  async query(instanceId: string): Promise<QueryResult> {
    const url = new URL(`${API_BASE_URL}${QUERY_PATH}`);
    url.searchParams.set('instanceId', instanceId);
    const response = await fetch(url, {
      headers: {
        Accept: 'application/json, text/plain, */*',
        Authorization: `Bearer ${this.#token}`,
        Origin: 'https://www.lingguang.com',
        Referer: 'https://www.lingguang.com/',
      },
      signal: AbortSignal.timeout(30_000),
    });
    const payload = await parseResponse(response, '查询发布', this.#token);
    return toRecord(payload['result']) as QueryResult;
  }
}
