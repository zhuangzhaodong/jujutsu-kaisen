import { Pause, Play, RotateCw } from 'lucide-react';
import { EndlessUpgradeHistory } from './EndlessUpgrade';
import type { EndlessState } from './types';

interface BattlePauseDialogProps {
  portrait: boolean;
  duel: boolean;
  run: EndlessState | undefined;
  onResume: () => void;
  onExit: () => void;
}

export function BattlePauseDialog({ portrait, duel, run, onResume, onExit }: BattlePauseDialogProps) {
  return (
    <div className="pause-overlay">
      <section role="dialog" aria-modal="true" aria-label={portrait ? '横屏后继续' : '战斗暂停'}>
        {portrait ? <RotateCw size={26} /> : <Pause size={26} />}
        <h2>{portrait ? '横屏后继续' : '战斗暂停'}</h2>
        <button type="button" className="primary" data-testid="resume-battle" disabled={portrait} onClick={onResume}>
          <Play size={16} />
          继续
        </button>
        <button type="button" data-testid="exit-battle" onClick={onExit}>
          {duel ? '返回挑战模式' : run === undefined ? '返回剧情模式' : '保存并返回首页'}
        </button>
        {run !== undefined && Object.keys(run.upgrades).length > 0 && (
          <details className="pause-upgrades">
            <summary data-testid="show-endless-upgrades">本局强化</summary>
            <EndlessUpgradeHistory upgrades={run.upgrades} />
          </details>
        )}
      </section>
    </div>
  );
}
