import { ArrowLeft, ArrowRight, CircleDot, RotateCcw } from 'lucide-react';
import { STAGES } from '@/game/data';
import { STAGE_BACKDROPS } from '@/game/stage-art';
import { STAGE_IDS, type BossId, type StageId } from '@/game/types';
import { DuelResults, type DuelResult } from './DuelSelection';
import { EndlessResults, type EndlessResult } from './EndlessResults';

export type StoryResult = { mode: 'story'; stage: StageId; won: boolean };
export type GameResult = EndlessResult | DuelResult | StoryResult;

interface BattleResultSwitchProps {
  result: GameResult;
  onRetryEndless: () => void;
  onHome: () => void;
  onRematchDuel: (boss: BossId) => void;
  onChangeDuel: () => void;
  onPlayStory: (id: StageId) => void;
  onMaps: () => void;
}

export function BattleResultSwitch({ result, onRetryEndless, onHome, onRematchDuel, onChangeDuel, onPlayStory, onMaps }: BattleResultSwitchProps) {
  if (result.mode === 'endless') {
    return <EndlessResults result={result} onRetry={onRetryEndless} onHome={onHome} />;
  }
  if (result.mode === 'duel') {
    return (
      <DuelResults
        result={result}
        onRematch={() => {
          onRematchDuel(result.boss);
        }}
        onChange={onChangeDuel}
      />
    );
  }
  const next = STAGE_IDS[STAGE_IDS.indexOf(result.stage) + 1];
  return (
    <main className={result.won ? 'results victory' : 'results'}>
      <img className="result-stage-art" src={STAGE_BACKDROPS[result.stage]} alt="" />
      <section>
        <span className="seal">
          <CircleDot size={26} />
        </span>
        <p className="caption">{STAGES[result.stage].title}</p>
        <h1>{result.won ? '祓除完成' : '任务失败'}</h1>
        <p>{result.won && next !== undefined ? `已解锁 ${STAGES[next].title}` : result.won ? '全部事件已完成。' : '避开红色预警，再从恢复空隙出招。'}</p>
        <div className="result-buttons">
          {result.won && next !== undefined && (
            <button
              type="button"
              data-testid="next-stage"
              className="primary"
              onClick={() => {
                onPlayStory(next);
              }}
            >
              下一关 <ArrowRight size={16} />
            </button>
          )}
          <button
            type="button"
            data-testid="retry-stage"
            onClick={() => {
              onPlayStory(result.stage);
            }}
          >
            <RotateCcw size={16} /> 重试
          </button>
          <button type="button" data-testid="back-to-maps" onClick={onMaps}>
            <ArrowLeft size={16} /> 剧情模式
          </button>
        </div>
      </section>
    </main>
  );
}
