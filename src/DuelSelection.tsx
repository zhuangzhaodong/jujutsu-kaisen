import { ArrowLeft, Flame, RotateCcw, Swords, Zap } from 'lucide-react';
import type { CSSProperties } from 'react';
import { CURSES, HEROES, STAGES } from '@/game/data';
import { STAGE_BACKDROPS } from '@/game/stage-art';
import { BOSS_IDS, HERO_IDS, type BossId, type HeroId, type StageId } from '@/game/types';
import { HERO_PORTRAITS } from './portraits';

const bossStageMap: Record<BossId, StageId> = {
  sukuna: 'shrine',
  mahito: 'shibuya',
  hanami: 'kyoto',
  kenjaku: 'culling',
  calamity: 'school',
};

const bossMovesSummary: Record<BossId, string> = {
  sukuna: '近战连劈 · 解 · 捌 · 灶·开 · 伏魔御厨子',
  mahito: '近战变刃 · 无为转变 · 分身 · 自闭圆顿裹',
  hanami: '巨木重拳 · 咒木突刺 · 咒力花束',
  kenjaku: '咒术体术 · 反重力机构 · 咒灵召来',
  calamity: '特级爪击 · 暴冲撕裂 · 咒力冲击波',
};

interface DuelSelectionProps {
  heroId: HeroId;
  bossId: BossId;
  onSelectHero: (id: HeroId) => void;
  onSelectBoss: (id: BossId) => void;
  onStartDuel: () => void;
}

export function DuelSelection({ heroId, bossId, onSelectHero, onSelectBoss, onStartDuel }: DuelSelectionProps) {
  const hero = HEROES[heroId];
  const boss = CURSES[bossId];
  const arena = STAGES[bossStageMap[bossId]];

  return (
    <section className="duel-layout" aria-label="单挑 Boss 对决">
      <div className="duel-head">
        <div>
          <h1 className="menu-section-title">单挑对决 · Boss VS</h1>
          <p className="duel-rules">
            <span>
              <Zap size={13} aria-hidden="true" /> 技能冷却 −55%
            </span>
            <span>
              <Flame size={13} aria-hidden="true" /> 200 咒力满蓝开局
            </span>
            <span>
              <Swords size={13} aria-hidden="true" /> 1v1 首领普攻对拼
            </span>
          </p>
        </div>
        <button type="button" className="primary duel-start" data-testid="start-boss-duel" onClick={onStartDuel}>
          <Swords size={17} aria-hidden="true" />
          开始单挑
        </button>
      </div>

      <div className="duel-grid">
        <div className="duel-panel">
          <h2>己方出战（四位咒术师）</h2>
          <div className="duel-hero-grid" role="group" aria-label="选择出战角色">
            {HERO_IDS.map((id) => {
              const item = HEROES[id];
              return (
                <button
                  key={id}
                  type="button"
                  className="duel-fighter-card"
                  data-testid={`duel-hero-${id}`}
                  aria-pressed={id === heroId}
                  style={{ '--card-accent': item.color } as CSSProperties}
                  onClick={() => {
                    onSelectHero(id);
                  }}
                >
                  <img src={HERO_PORTRAITS[id]} alt="" />
                  <div>
                    <strong>{item.name}</strong>
                    <small>{item.role}</small>
                  </div>
                </button>
              );
            })}
          </div>
          <div className="duel-preview-strip" style={{ '--card-accent': hero.color } as CSSProperties}>
            <span className="duel-badge">出战</span>
            <strong>{hero.name}</strong>
            <small>{hero.skills.map((s) => s.name).join(' · ')}</small>
          </div>
        </div>

        <div className="duel-vs-divider" aria-hidden="true">
          <span>VS</span>
        </div>

        <div className="duel-panel">
          <h2>敌方首领（含两面宿傩原著招式）</h2>
          <div className="duel-boss-list" role="group" aria-label="选择单挑首领">
            {BOSS_IDS.map((id) => {
              const item = CURSES[id];
              const stageId = bossStageMap[id];
              return (
                <button
                  key={id}
                  type="button"
                  className="duel-boss-card"
                  data-testid={`duel-boss-${id}`}
                  aria-pressed={id === bossId}
                  style={{ '--card-accent': item.color } as CSSProperties}
                  onClick={() => {
                    onSelectBoss(id);
                  }}
                >
                  <img className="duel-boss-bg" src={STAGE_BACKDROPS[stageId]} alt="" />
                  <div className="duel-boss-copy">
                    <div className="duel-boss-title">
                      <strong>{item.name}</strong>
                      <em>{item.grade}</em>
                    </div>
                    <small>{bossMovesSummary[id]}</small>
                  </div>
                </button>
              );
            })}
          </div>
          <div className="duel-preview-strip" style={{ '--card-accent': boss.color } as CSSProperties}>
            <span className="duel-badge boss">主场</span>
            <strong>{arena.title}</strong>
            <small>HP {Math.round(boss.hp * 1.25)}</small>
          </div>
        </div>
      </div>
    </section>
  );
}

export interface DuelResult {
  mode: 'duel';
  hero: HeroId;
  boss: BossId;
  stage: StageId;
  won: boolean;
  seconds: number;
}

export function DuelResults({ result, onRematch, onChange }: { result: DuelResult; onRematch: () => void; onChange: () => void }) {
  const hero = HEROES[result.hero];
  const boss = CURSES[result.boss];
  return (
    <main className={result.won ? 'results victory' : 'results'}>
      <img className="result-stage-art" src={STAGE_BACKDROPS[result.stage]} alt="" />
      <section>
        <span className="seal">
          <Swords size={26} />
        </span>
        <p className="caption">
          单挑对决 · {hero.name} VS {boss.name}
        </p>
        <h1>{result.won ? '决斗胜利' : '惜败退场'}</h1>
        <p>
          用时 {result.seconds} 秒 · {result.won ? `成功正面击败 ${boss.name}！` : '观察首领普攻与术式预警空隙，善用短冷却术式反打。'}
        </p>
        <div className="result-buttons">
          <button type="button" className="primary" data-testid="duel-rematch" onClick={onRematch}>
            <RotateCcw size={16} /> 再战一局
          </button>
          <button type="button" data-testid="duel-back" onClick={onChange}>
            <ArrowLeft size={16} /> 更换对手
          </button>
        </div>
      </section>
    </main>
  );
}
