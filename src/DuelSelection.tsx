import { ArrowLeft, Check, RotateCcw, Swords } from 'lucide-react';
import type { CSSProperties } from 'react';
import { DUEL_BOSS_HP_SCALE } from '@/game/boss-techniques';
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
  duelCleared: readonly BossId[];
  onSelectHero: (id: HeroId) => void;
  onSelectBoss: (id: BossId) => void;
  onStartDuel: () => void;
}

export function DuelSelection({ heroId, bossId, duelCleared, onSelectHero, onSelectBoss, onStartDuel }: DuelSelectionProps) {
  const hero = HEROES[heroId];
  const boss = CURSES[bossId];
  const arena = STAGES[bossStageMap[bossId]];

  return (
    <section className="duel-layout" aria-label="挑战模式">
      <div className="duel-head">
        <div>
          <h1 className="menu-section-title">挑战模式 · Boss VS</h1>
        </div>
        <button type="button" className="primary duel-start" data-testid="start-boss-duel" onClick={onStartDuel}>
          <Swords size={17} aria-hidden="true" />
          开始挑战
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
          <h2>敌方首领（首领瞬移 / 格挡 / 突进对抗）</h2>
          <div className="duel-boss-list" role="group" aria-label="选择挑战首领">
            {BOSS_IDS.map((id) => {
              const item = CURSES[id];
              const stageId = bossStageMap[id];
              const cleared = duelCleared.includes(id);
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
                      <div className="duel-boss-badges">
                        {cleared && (
                          <span className="duel-cleared-badge">
                            <Check size={11} aria-hidden="true" /> 已击败
                          </span>
                        )}
                        <em>{item.grade}</em>
                      </div>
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
            <small>HP {Math.round(boss.hp * DUEL_BOSS_HP_SCALE)}</small>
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
          挑战模式 · {hero.name} VS {boss.name}
        </p>
        <h1>{result.won ? '挑战胜利' : '挑战失败'}</h1>
        <p>
          用时 {result.seconds} 秒 · {result.won ? `成功正面击败 ${boss.name}！` : '观察首领瞬移、格挡与近身连招空隙，抓住破绽反击。'}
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
