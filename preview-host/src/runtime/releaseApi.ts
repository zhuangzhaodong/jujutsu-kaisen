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
  error?: string;
  id: string;
  instanceId?: string;
  kind: ReleaseKind;
  logs: string;
  status: ReleaseJobStatus;
  summary?: ReleaseSummary;
  updatedAt: string;
};

export type ReleaseContext = {
  artifactId?: string;
  currentJob?: ReleaseJob;
  formalEnabled: boolean;
  sessionToken: string;
  tokenConfigured: boolean;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

async function readResponse(response: Response): Promise<unknown> {
  const value: unknown = await response.json();
  if (!response.ok) {
    const message = isRecord(value) ? value['message'] : undefined;
    throw new Error(
      typeof message === 'string'
        ? message
        : `本地发布服务返回 ${String(response.status)}`,
    );
  }
  return value;
}

export async function loadReleaseContext(): Promise<ReleaseContext> {
  const value = await readResponse(
    await fetch('/__lingguang__/release/context'),
  );
  if (!isRecord(value) || typeof value['sessionToken'] !== 'string')
    throw new Error('本地发布服务返回了无效的上下文');
  return value as ReleaseContext;
}

export async function startRelease(
  kind: ReleaseKind,
  sessionToken: string,
): Promise<ReleaseJob> {
  const value = await readResponse(
    await fetch(`/__lingguang__/release/${kind}`, {
      method: 'POST',
      headers: { 'X-Lingguang-Release-Session': sessionToken },
    }),
  );
  if (!isRecord(value) || typeof value['id'] !== 'string')
    throw new Error('本地发布服务没有返回有效任务');
  return value as ReleaseJob;
}

export async function loadReleaseJob(
  jobId: string,
  sessionToken: string,
): Promise<ReleaseJob> {
  const value = await readResponse(
    await fetch(`/__lingguang__/release/jobs/${encodeURIComponent(jobId)}`, {
      headers: { 'X-Lingguang-Release-Session': sessionToken },
    }),
  );
  if (!isRecord(value) || typeof value['id'] !== 'string')
    throw new Error('本地发布服务没有返回有效任务');
  return value as ReleaseJob;
}

export async function resumeReleaseJob(sessionToken: string): Promise<ReleaseJob> {
  const value = await readResponse(
    await fetch('/__lingguang__/release/resume', {
      method: 'POST',
      headers: { 'X-Lingguang-Release-Session': sessionToken },
    }),
  );
  if (!isRecord(value) || typeof value['id'] !== 'string') {
    throw new Error('本地发布服务没有返回有效任务');
  }
  return value as ReleaseJob;
}

export function isTerminalReleaseStatus(status: ReleaseJobStatus): boolean {
  return (
    status === 'FAILED' ||
    status === 'PASS' ||
    status === 'TIMEOUT' ||
    status === 'UNKNOWN'
  );
}
