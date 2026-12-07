import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { ReleaseJob } from '../runtime/releaseApi';
import { getReleaseSteps } from '../runtime/releaseSteps';
import { ControlPanel } from './ControlPanel';

function createJob(
  status: ReleaseJob['status'],
  overrides: Partial<ReleaseJob> = {},
): ReleaseJob {
  return {
    createdAt: '2026-08-26T00:00:00.000Z',
    id: 'release-job',
    kind: 'preview',
    logs: '',
    status,
    updatedAt: '2026-08-26T00:00:00.000Z',
    ...overrides,
  };
}

describe('ControlPanel header', () => {
  it('omits the legacy release console eyebrow text', () => {
    const markup = renderToStaticMarkup(<ControlPanel />);

    expect(markup).not.toContain('RELEASE CONSOLE');
    expect(markup).toContain('提交控制台');
  });
});

describe('release checklist', () => {
  it('marks completed preview stages and the active stage', () => {
    expect(getReleaseSteps(createJob('UPLOADING'))).toEqual([
      { id: 'checking', label: '本地检查', state: 'complete' },
      { id: 'packaging', label: '生成源码包', state: 'complete' },
      { id: 'uploading', label: '上传源码包', state: 'active' },
      { id: 'platform', label: '平台生成预览', state: 'pending' },
    ]);
  });

  it('marks every preview stage complete after success', () => {
    expect(getReleaseSteps(createJob('PASS')).map(({ state }) => state)).toEqual(
      ['complete', 'complete', 'complete', 'complete'],
    );
  });

  it('runs formal release through the same stages', () => {
    expect(
      getReleaseSteps(createJob('POLLING', { kind: 'formal' })),
    ).toEqual([
      { id: 'checking', label: '本地检查', state: 'complete' },
      { id: 'packaging', label: '生成源码包', state: 'complete' },
      { id: 'uploading', label: '上传源码包', state: 'complete' },
      { id: 'platform', label: '平台正式发布', state: 'active' },
    ]);
  });

  it('locates terminal problems on the affected stage', () => {
    expect(
      getReleaseSteps(
        createJob('FAILED', { logs: '质量检查通过，正在生成源码包。' }),
      )[1]?.state,
    ).toBe('failed');
    expect(getReleaseSteps(createJob('UNKNOWN'))[2]?.state).toBe('warning');
    expect(getReleaseSteps(createJob('TIMEOUT'))[3]?.state).toBe('warning');
  });
});
