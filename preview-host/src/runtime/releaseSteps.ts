import type { ReleaseJob } from './releaseApi';

type ReleaseStepId = 'checking' | 'packaging' | 'platform' | 'uploading';

export type ReleaseStepState =
  | 'active'
  | 'complete'
  | 'failed'
  | 'pending'
  | 'warning';

type ReleaseStep = {
  id: ReleaseStepId;
  label: string;
  state: ReleaseStepState;
};

const PREVIEW_STEPS: ReadonlyArray<Pick<ReleaseStep, 'id' | 'label'>> = [
  { id: 'checking', label: '本地检查' },
  { id: 'packaging', label: '生成源码包' },
  { id: 'uploading', label: '上传源码包' },
  { id: 'platform', label: '平台生成预览' },
];

const FORMAL_STEPS: ReadonlyArray<Pick<ReleaseStep, 'id' | 'label'>> = [
  { id: 'checking', label: '本地检查' },
  { id: 'packaging', label: '生成源码包' },
  { id: 'uploading', label: '上传源码包' },
  { id: 'platform', label: '平台正式发布' },
];

function getCurrentStepId(job: ReleaseJob): ReleaseStepId {
  switch (job.status) {
    case 'CHECKING':
      return 'checking';
    case 'PACKAGING':
      return 'packaging';
    case 'POLLING':
    case 'PASS':
    case 'TIMEOUT':
      return 'platform';
    case 'UPLOADING':
    case 'UNKNOWN':
      return 'uploading';
    case 'FAILED':
      if (job.instanceId !== undefined) return 'platform';
      return job.logs.includes('质量检查通过') ? 'packaging' : 'checking';
  }
}

export function getReleaseSteps(job: ReleaseJob): ReleaseStep[] {
  const definitions = job.kind === 'preview' ? PREVIEW_STEPS : FORMAL_STEPS;
  const currentIndex = definitions.findIndex(
    ({ id }) => id === getCurrentStepId(job),
  );

  return definitions.map((step, index) => {
    let state: ReleaseStepState = 'pending';
    if (job.status === 'PASS' || index < currentIndex) state = 'complete';
    else if (index === currentIndex) {
      if (job.status === 'FAILED') state = 'failed';
      else if (job.status === 'TIMEOUT' || job.status === 'UNKNOWN')
        state = 'warning';
      else state = 'active';
    }
    return { ...step, state };
  });
}
