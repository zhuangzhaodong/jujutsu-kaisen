import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import {
  FlashAppReleaseClient,
  loadAccessToken,
  redactAccessToken,
  ReleaseSubmissionUnknownError,
  type QueryResult,
} from './flashAppReleaseClient';
import { createSourcePackage } from './sourcePackage';

const POLL_INTERVAL_MS = 10_000;
const POLL_TIMEOUT_MS = 10 * 60 * 1_000;
const IDENTITY_FILE_NAME = 'flashapp-artifact.json';

export type ReleaseKind = 'formal' | 'preview';
export type ReleaseJobStatus =
  | 'CHECKING'
  | 'FAILED'
  | 'PACKAGING'
  | 'PASS'
  | 'POLLING'
  | 'TIMEOUT'
  | 'UNKNOWN'
  | 'UPLOADING';

export type ReleaseSummary = {
  artifactId: string;
  artifactVersion: string;
  name: string;
  qrTarget: string;
  releaseType: ReleaseKind;
};

export type ReleaseJob = {
  createdAt: string;
  error: string | undefined;
  id: string;
  instanceId: string | undefined;
  kind: ReleaseKind;
  logs: string;
  status: ReleaseJobStatus;
  summary: ReleaseSummary | undefined;
  updatedAt: string;
};

type StoredState = {
  currentJob: ReleaseJob | undefined;
};

type ReleaseClient = {
  query(instanceId: string): Promise<QueryResult>;
  release(
    packagePath: string,
    options: { artifactId?: string; preview: boolean },
  ): Promise<{ instanceId: string }>;
};

type ReleaseManagerOptions = {
  clientFactory?: (token: string) => ReleaseClient;
  loadToken?: () => Promise<string>;
  pollIntervalMs?: number;
  pollTimeoutMs?: number;
  runQualityCheck?: (
    projectRoot: string,
    onOutput: (output: string) => void,
  ) => Promise<void>;
};

function now(): string {
  return new Date().toISOString();
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function buildQrTarget(accessUrl: string): string {
  const parsed = new URL(accessUrl);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:')
    throw new Error('平台返回的 packageUrl 不是 HTTP(S) URL');
  const encoded = encodeURIComponent(encodeURIComponent(accessUrl));
  return `leopards://platformapi/startapp?appId=20002117&target=flashAppDetail&fullUrl=https%3A%2F%2Fagi-static.lingguang.com%2Fapp-shell.html%3Fhtml_url%3D${encoded}`;
}

function requireResultString(value: string | undefined, name: string): string {
  if (value === undefined || value.trim() === '')
    throw new Error(`平台 PASS 响应缺少 ${name}`);
  return value.trim();
}

async function defaultRunQualityCheck(
  projectRoot: string,
  onOutput: (output: string) => void,
): Promise<void> {
  await new Promise<void>((resolvePromise, reject) => {
    const command = process.platform === 'win32' ? 'npm.cmd' : 'npm';
    const child = spawn(command, ['run', 'check'], {
      cwd: projectRoot,
      env: { ...process.env, NO_COLOR: '1' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    child.stdout.setEncoding('utf8').on('data', onOutput);
    child.stderr.setEncoding('utf8').on('data', onOutput);
    child.once('error', reject);
    child.once('exit', (code) => {
      if (code === 0) resolvePromise();
      else reject(new Error(`npm run check 失败，退出码 ${String(code)}`));
    });
  });
}

export class ReleaseManager {
  readonly #projectRoot: string;
  readonly #releaseDirectory: string;
  readonly #statePath: string;
  readonly #clientFactory: (token: string) => ReleaseClient;
  readonly #pollIntervalMs: number;
  readonly #pollTimeoutMs: number;
  readonly #runQualityCheck: (
    projectRoot: string,
    onOutput: (output: string) => void,
  ) => Promise<void>;
  readonly #loadToken: () => Promise<string>;
  #state: StoredState = {
    currentJob: undefined,
  };
  #active = false;

  constructor(projectRoot: string, options: ReleaseManagerOptions = {}) {
    this.#projectRoot = projectRoot;
    this.#releaseDirectory = join(projectRoot, '.local-preview', 'releases');
    this.#statePath = join(this.#releaseDirectory, 'state.json');
    this.#clientFactory =
      options.clientFactory ?? ((token) => new FlashAppReleaseClient(token));
    this.#loadToken = options.loadToken ?? loadAccessToken;
    this.#pollIntervalMs = options.pollIntervalMs ?? POLL_INTERVAL_MS;
    this.#pollTimeoutMs = options.pollTimeoutMs ?? POLL_TIMEOUT_MS;
    this.#runQualityCheck = options.runQualityCheck ?? defaultRunQualityCheck;
  }

  async initialize(): Promise<void> {
    await mkdir(this.#releaseDirectory, { recursive: true });
    try {
      const stored = JSON.parse(
        await readFile(this.#statePath, 'utf8'),
      ) as StoredState;
      this.#state = { currentJob: stored.currentJob };
    } catch {
      await this.#persist();
    }
    const job = this.#state.currentJob;
    if (
      job?.instanceId !== undefined &&
      (job.status === 'POLLING' || job.status === 'TIMEOUT')
    ) {
      void this.#resumePolling(job);
    }
  }

  async context(): Promise<{
    artifactId: string | undefined;
    currentJob: ReleaseJob | undefined;
    formalEnabled: boolean;
    tokenConfigured: boolean;
  }> {
    let tokenConfigured = true;
    try {
      await this.#loadToken();
    } catch {
      tokenConfigured = false;
    }
    return {
      artifactId: await this.#readArtifactId(),
      currentJob: this.#publicJob(),
      formalEnabled: tokenConfigured && !this.#active,
      tokenConfigured,
    };
  }

  getJob(jobId: string): ReleaseJob | undefined {
    const job = this.#state.currentJob;
    return job?.id === jobId ? this.#publicJob() : undefined;
  }

  async startPreview(): Promise<ReleaseJob> {
    if (this.#active) throw new Error('已有提交任务正在运行');
    const job = this.#createJob('preview', 'CHECKING');
    this.#active = true;
    await this.#persist();
    void this.#runRelease(job);
    return this.#publicJob() as ReleaseJob;
  }

  async startFormal(): Promise<ReleaseJob> {
    if (this.#active) throw new Error('已有提交任务正在运行');
    const job = this.#createJob('formal', 'CHECKING');
    this.#active = true;
    await this.#persist();
    void this.#runRelease(job);
    return this.#publicJob() as ReleaseJob;
  }

  async resumeCurrentJob(): Promise<ReleaseJob> {
    const job = this.#state.currentJob;
    if (this.#active) throw new Error('已有提交任务正在运行');
    if (job === undefined || job.status !== 'TIMEOUT' || job.instanceId === undefined) {
      throw new Error('当前没有可继续查询的超时任务');
    }
    this.#setStatus(job, 'POLLING');
    await this.#persist();
    void this.#resumePolling(job);
    return this.#publicJob() as ReleaseJob;
  }

  #createJob(kind: ReleaseKind, status: ReleaseJobStatus): ReleaseJob {
    const timestamp = now();
    const job: ReleaseJob = {
      createdAt: timestamp,
      error: undefined,
      id: randomUUID(),
      instanceId: undefined,
      kind,
      logs: '',
      status,
      summary: undefined,
      updatedAt: timestamp,
    };
    this.#state.currentJob = job;
    return job;
  }

  async #runRelease(job: ReleaseJob): Promise<void> {
    const packagePath = join(
      this.#releaseDirectory,
      `${job.kind}-${job.id}.tar.gz`,
    );
    try {
      this.#appendLog(job, '$ npm run check\n');
      await this.#runQualityCheck(this.#projectRoot, (output) => {
        this.#appendLog(job, output);
      });
      this.#setStatus(job, 'PACKAGING');
      this.#appendLog(job, '\n质量检查通过，正在生成源码包。\n');
      const packageResult = await createSourcePackage(
        this.#projectRoot,
        packagePath,
      );
      this.#appendLog(
        job,
        `源码包已生成：${basename(packagePath)} (${String(packageResult.size)} bytes)\n`,
      );
      this.#setStatus(job, 'UPLOADING');
      await this.#submitAndPoll(job, packagePath, await this.#readArtifactId());
    } catch (error) {
      await this.#finishWithError(
        job,
        job.status === 'UPLOADING' ? 'UNKNOWN' : 'FAILED',
        error,
      );
    }
  }

  async #submitAndPoll(
    job: ReleaseJob,
    packagePath: string,
    artifactId: string | undefined,
  ): Promise<void> {
    let token = '';
    try {
      token = await this.#loadToken();
      const client = this.#clientFactory(token);
      this.#appendLog(
        job,
        `${job.kind === 'preview' ? '正在提交预览' : '正在提交正式发布'}。\n`,
      );
      const release = await client.release(packagePath, {
        ...(artifactId === undefined ? {} : { artifactId }),
        preview: job.kind === 'preview',
      });
      job.instanceId = release.instanceId;
      this.#setStatus(job, 'POLLING');
      this.#appendLog(job, `平台已受理，instanceId=${release.instanceId}\n`);
      await this.#persist();
      await this.#poll(job, client, token);
    } catch (error) {
      await this.#finishWithError(
        job,
        error instanceof ReleaseSubmissionUnknownError ? 'UNKNOWN' : 'FAILED',
        new Error(redactAccessToken(getErrorMessage(error), token)),
      );
    }
  }

  async #resumePolling(job: ReleaseJob): Promise<void> {
    if (this.#active || job.instanceId === undefined) return;
    this.#active = true;
    try {
      const token = await this.#loadToken();
      this.#setStatus(job, 'POLLING');
      await this.#poll(job, this.#clientFactory(token), token);
    } catch (error) {
      await this.#finishWithError(job, 'FAILED', error);
    }
  }

  async #poll(
    job: ReleaseJob,
    client: ReleaseClient,
    token: string,
  ): Promise<void> {
    const deadline = Date.now() + this.#pollTimeoutMs;
    while (Date.now() < deadline) {
      if (job.instanceId === undefined)
        throw new Error('发布任务缺少 instanceId');
      let result: QueryResult;
      try {
        result = await client.query(job.instanceId);
      } catch (error) {
        this.#appendLog(
          job,
          `查询失败，将继续轮询：${redactAccessToken(getErrorMessage(error), token)}\n`,
        );
        await this.#persist();
        await delay(this.#pollIntervalMs);
        continue;
      }
      const status = result.status;
      this.#appendLog(job, `查询状态：${status ?? 'UNKNOWN'}\n`);
      if (status === 'PASS') {
        await this.#finishPass(job, result);
        return;
      }
      if (status === 'FAILED') {
        const details = [result.errorCode, result.errorMessage]
          .filter((value) => value !== undefined && value !== '')
          .join(': ');
        await this.#finishWithError(
          job,
          'FAILED',
          new Error(details === '' ? '平台发布失败' : details),
        );
        return;
      }
      await this.#persist();
      await delay(this.#pollIntervalMs);
    }
    job.status = 'TIMEOUT';
    job.error = `等待平台结果超过 ${String(Math.round(this.#pollTimeoutMs / 60_000))} 分钟，可使用同一 instanceId 继续查询，禁止重复提交。`;
    this.#appendLog(job, `${job.error}\n`);
    this.#active = false;
    await this.#persist();
  }

  async #finishPass(job: ReleaseJob, result: QueryResult): Promise<void> {
    const artifactId = requireResultString(result.artifactId, 'artifactId');
    const artifactVersion = requireResultString(
      result.artifactVersion,
      'artifactVersion',
    );
    const name = requireResultString(result.name, 'name');
    const packageUrl = requireResultString(result.packageUrl, 'packageUrl');
    const currentArtifactId = await this.#readArtifactId();
    if (currentArtifactId !== undefined && currentArtifactId !== artifactId) {
      throw new Error(
        `平台返回 artifactId=${artifactId}，与本地 artifactId=${currentArtifactId} 不一致`,
      );
    }
    await this.#writeArtifactId(artifactId);
    job.summary = {
      artifactId,
      artifactVersion,
      name,
      qrTarget: buildQrTarget(packageUrl),
      releaseType: job.kind,
    };
    job.status = 'PASS';
    job.error = undefined;
    job.updatedAt = now();
    this.#appendLog(
      job,
      `发布成功：${name} / ${artifactId} / v${artifactVersion}\n`,
    );
    this.#active = false;
    await this.#persist();
  }

  async #finishWithError(
    job: ReleaseJob,
    status: 'FAILED' | 'UNKNOWN',
    error: unknown,
  ): Promise<void> {
    job.status = status;
    job.error = getErrorMessage(error);
    job.updatedAt = now();
    this.#appendLog(job, `${job.error}\n`);
    this.#active = false;
    await this.#persist();
  }

  #appendLog(job: ReleaseJob, output: string): void {
    job.logs += output;
    job.updatedAt = now();
  }

  #setStatus(job: ReleaseJob, status: ReleaseJobStatus): void {
    job.status = status;
    job.updatedAt = now();
  }

  #publicJob(): ReleaseJob | undefined {
    const job = this.#state.currentJob;
    return job === undefined ? undefined : structuredClone(job);
  }

  async #readArtifactId(): Promise<string | undefined> {
    try {
      const value = JSON.parse(
        await readFile(join(this.#projectRoot, IDENTITY_FILE_NAME), 'utf8'),
      ) as unknown;
      if (typeof value !== 'object' || value === null) return undefined;
      const artifactId = (value as Record<string, unknown>)['artifactId'];
      return typeof artifactId === 'string' && artifactId.trim() !== ''
        ? artifactId.trim()
        : undefined;
    } catch {
      return undefined;
    }
  }

  async #writeArtifactId(artifactId: string): Promise<void> {
    const identityPath = join(this.#projectRoot, IDENTITY_FILE_NAME);
    const temporaryPath = `${identityPath}.${randomUUID()}.tmp`;
    const payload = { schemaVersion: 1, environment: 'pre', artifactId };
    await writeFile(temporaryPath, `${JSON.stringify(payload, null, 2)}\n`, {
      encoding: 'utf8',
      mode: 0o600,
    });
    await rename(temporaryPath, identityPath);
  }

  async #persist(): Promise<void> {
    const temporaryPath = `${this.#statePath}.${randomUUID()}.tmp`;
    await writeFile(
      temporaryPath,
      `${JSON.stringify(this.#state, null, 2)}\n`,
      'utf8',
    );
    await rename(temporaryPath, this.#statePath);
  }
}
