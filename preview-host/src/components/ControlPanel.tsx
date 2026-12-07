import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Circle,
  CircleAlert,
  LoaderCircle,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  isTerminalReleaseStatus,
  loadReleaseContext,
  loadReleaseJob,
  resumeReleaseJob,
  startRelease,
  type ReleaseContext,
  type ReleaseJob,
  type ReleaseKind,
} from '../runtime/releaseApi';
import {
  getReleaseSteps,
  type ReleaseStepState,
} from '../runtime/releaseSteps';

const STATUS_LABELS: Record<ReleaseJob['status'], string> = {
  CHECKING: '正在运行质量检查',
  FAILED: '失败',
  PACKAGING: '正在生成源码包',
  PASS: '成功',
  POLLING: '平台处理中',
  TIMEOUT: '等待超时',
  UNKNOWN: '提交结果未知',
  UPLOADING: '正在上传源码包',
};

function ReleaseStepIcon({ state }: { state: ReleaseStepState }) {
  if (state === 'complete') return <Check aria-hidden="true" />;
  if (state === 'active')
    return <LoaderCircle aria-hidden="true" className="release-step-spinner" />;
  if (state === 'failed') return <X aria-hidden="true" />;
  if (state === 'warning') return <CircleAlert aria-hidden="true" />;
  return <Circle aria-hidden="true" />;
}

function ReleaseChecklist({ job }: { job: ReleaseJob }) {
  return (
    <ol className="release-checklist" aria-label="提交进度">
      {getReleaseSteps(job).map((step) => (
        <li
          className={`release-step release-step--${step.state}`}
          key={step.id}
        >
          <span className="release-step-icon">
            <ReleaseStepIcon state={step.state} />
          </span>
          <span>{step.label}</span>
        </li>
      ))}
    </ol>
  );
}

export function ControlPanel() {
  const [context, setContext] = useState<ReleaseContext>();
  const [job, setJob] = useState<ReleaseJob>();
  const [pageError, setPageError] = useState<string>();
  const [showFormalConfirmation, setShowFormalConfirmation] = useState(false);
  const pollingTimer = useRef<number>();

  const refreshContext = useCallback(async () => {
    const nextContext = await loadReleaseContext();
    setContext(nextContext);
    setJob(nextContext.currentJob);
    return nextContext;
  }, []);

  useEffect(() => {
    const initialTimer = window.setTimeout(() => {
      void refreshContext().catch((error: unknown) => {
        setPageError(error instanceof Error ? error.message : String(error));
      });
    }, 0);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearTimeout(pollingTimer.current);
    };
  }, [refreshContext]);

  useEffect(() => {
    if (
      context === undefined ||
      job === undefined ||
      isTerminalReleaseStatus(job.status)
    )
      return;
    const poll = async () => {
      try {
        const nextJob = await loadReleaseJob(job.id, context.sessionToken);
        setJob(nextJob);
        if (isTerminalReleaseStatus(nextJob.status)) {
          await refreshContext();
        } else {
          pollingTimer.current = window.setTimeout(() => {
            void poll();
          }, 1_000);
        }
      } catch (error) {
        setPageError(error instanceof Error ? error.message : String(error));
      }
    };
    pollingTimer.current = window.setTimeout(() => {
      void poll();
    }, 500);
    return () => {
      window.clearTimeout(pollingTimer.current);
    };
  }, [context, job, refreshContext]);

  const submit = useCallback(
    async (kind: ReleaseKind) => {
      if (context === undefined) return;
      setPageError(undefined);
      try {
        const nextJob = await startRelease(kind, context.sessionToken);
        setJob(nextJob);
        setShowFormalConfirmation(false);
      } catch (error) {
        setPageError(error instanceof Error ? error.message : String(error));
        await refreshContext();
      }
    },
    [context, refreshContext],
  );

  const resumePolling = useCallback(async () => {
    if (context === undefined) return;
    setPageError(undefined);
    try {
      setJob(await resumeReleaseJob(context.sessionToken));
    } catch (error) {
      setPageError(error instanceof Error ? error.message : String(error));
    }
  }, [context]);

  const busy = job !== undefined && !isTerminalReleaseStatus(job.status);
  const tokenLabel = context?.tokenConfigured === true ? '已配置' : '未配置';

  return (
    <aside className="future-column release-column" aria-label="提交控制台">
      <header className="panel-header">
        <div>
          <h2>提交控制台</h2>
        </div>
        <span
          className={`config-badge ${context?.tokenConfigured === true ? 'config-badge--ready' : ''}`}
        >
          Token {tokenLabel}
        </span>
      </header>

      <div className="release-content">
        <section className="release-card" aria-label="应用提交">
          <dl className="release-meta">
            <div>
              <dt>应用 ID</dt>
              <dd>{context?.artifactId ?? '首次提交后生成'}</dd>
            </div>
            <div>
              <dt>提交方式</dt>
              <dd>基于当前源码</dd>
            </div>
          </dl>
          <div className="release-actions">
            <button
              className="primary-action"
              data-testid="submit-preview-release"
              disabled={busy || context?.tokenConfigured !== true}
              type="button"
              onClick={() => {
                void submit('preview');
              }}
            >
              {busy && job.kind === 'preview' ? '正在提交预览…' : '提交预览'}
            </button>
            <button
              data-testid="submit-formal-release"
              disabled={busy || context?.formalEnabled !== true}
              type="button"
              onClick={() => {
                setShowFormalConfirmation(true);
              }}
            >
              提交发布
            </button>
          </div>
          {context?.tokenConfigured === false ? (
            <p className="release-hint">
              请先配置
              ~/.config/lingguang-flash-apps/config.json，然后刷新页面。
            </p>
          ) : null}
        </section>

        {job === undefined ? (
          <section className="release-empty">
            完成本地开发后，可从这里提交预览或直接发布。两种提交都会重新检查并打包当前源码。
          </section>
        ) : (
          <section className="release-card release-result" aria-live="polite">
            <div className="release-status-row">
              <strong>
                {job.kind === 'preview' ? '提交预览' : '提交发布'}
              </strong>
              <span
                className={`job-status job-status--${job.status.toLowerCase()}`}
              >
                {STATUS_LABELS[job.status]}
              </span>
            </div>
            <ReleaseChecklist job={job} />
            {job.instanceId !== undefined ? (
              <p className="instance-id">instanceId: {job.instanceId}</p>
            ) : null}
            {job.error !== undefined ? (
              <p className="release-error">{job.error}</p>
            ) : null}
            {job.status === 'TIMEOUT' ? (
              <button
                className="resume-polling-action"
                data-testid="resume-release-polling"
                type="button"
                onClick={() => {
                  void resumePolling();
                }}
              >
                继续查询此任务
              </button>
            ) : null}
            {job.summary !== undefined ? (
              <div className="release-summary">
                <QRCodeSVG
                  aria-label="灵光闪应用二维码"
                  size={196}
                  value={job.summary.qrTarget}
                />
                <div>
                  <h3>{job.summary.name}</h3>
                  <p>{job.summary.artifactId}</p>
                  <p>版本 {job.summary.artifactVersion}</p>
                  <strong>请使用灵光 App 扫码访问</strong>
                  {job.kind === 'preview' ? (
                    <p>预览链接有效期为 10 分钟，请尽快扫码验证。</p>
                  ) : (
                    <p>可前往灵光 App 或网页版「我的创作」查看。</p>
                  )}
                </div>
              </div>
            ) : null}
            <details
              className="release-logs"
              open={job.status === 'FAILED' || job.status === 'UNKNOWN'}
            >
              <summary>完整日志</summary>
              <pre>{job.logs === '' ? '等待日志…' : job.logs}</pre>
            </details>
          </section>
        )}

        {pageError !== undefined ? (
          <p className="release-error">{pageError}</p>
        ) : null}
      </div>

      {showFormalConfirmation ? (
        <div className="confirmation-backdrop" role="presentation">
          <section
            aria-labelledby="formal-release-title"
            aria-modal="true"
            className="confirmation-dialog"
            role="dialog"
          >
            <h3 id="formal-release-title">确认正式发布？</h3>
            <p>
              将重新检查并打包当前源码，通过后正式发布。发布成功后可在「我的创作」查看。
            </p>
            <div className="confirmation-actions">
              <button
                data-testid="cancel-formal-release"
                type="button"
                onClick={() => {
                  setShowFormalConfirmation(false);
                }}
              >
                取消
              </button>
              <button
                className="primary-action"
                data-testid="confirm-formal-release"
                type="button"
                onClick={() => {
                  void submit('formal');
                }}
              >
                确认发布
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </aside>
  );
}
