import { ArrowLeft, RotateCcw, Trophy } from 'lucide-react';
import { HEROES, STAGES } from '@/game/data';
import { STAGE_BACKDROPS } from '@/game/stage-art';
import type { HeroId, StageId } from '@/game/types';
import { HERO_PORTRAITS } from './portraits';

export interface EndlessResult {
  mode: 'endless';
  hero: HeroId;
  arena: StageId;
  cleared: number;
  kills: number;
  score: number;
  seconds: number;
  best: number;
  newRecord: boolean;
  retired: boolean;
}

interface EndlessResultsProps {
  result: EndlessResult;
  onRetry: () => void;
  onHome: () => void;
}

function formatDuration(seconds: number): string {
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

export function EndlessResults({ result, onRetry, onHome }: EndlessResultsProps) {
  const metrics = [
    ['清场波数', result.cleared.toLocaleString('zh-CN')],
    ['击杀', result.kills.toLocaleString('zh-CN')],
    ['得分', result.score.toLocaleString('zh-CN')],
    ['用时', formatDuration(result.seconds)],
  ];

  return (
    <main className="results endless-results" data-testid="endless-results">
      <img className="result-stage-art" src={STAGE_BACKDROPS[result.arena]} alt="" />
      <section>
        <div className="endless-result-hero">
          <img src={HERO_PORTRAITS[result.hero]} alt="" />
          <div>
            <p className="caption">无尽结界</p>
            <h1>{result.retired ? '已撤离结界' : '挑战结束'}</h1>
            <p>
              {HEROES[result.hero].name} · {STAGES[result.arena].title}
            </p>
          </div>
        </div>
        <dl className="endless-metrics">
          {metrics.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <p className="endless-best" data-testid="result-endless-best">
          <Trophy size={17} aria-hidden="true" />
          <span>{result.newRecord ? '刷新本地最佳' : '本地最佳'}</span>
          <strong>{result.best.toLocaleString('zh-CN')} 波</strong>
        </p>
        <div className="result-buttons">
          <button type="button" className="primary" onClick={onRetry} data-testid="endless-retry">
            <RotateCcw size={16} aria-hidden="true" /> 再开一局
          </button>
          <button type="button" onClick={onHome} data-testid="endless-home">
            <ArrowLeft size={16} aria-hidden="true" /> 返回首页
          </button>
        </div>
      </section>
    </main>
  );
}
