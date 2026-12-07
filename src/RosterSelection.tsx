import { ArrowRight, Diamond, Sparkles } from 'lucide-react';
import type { CSSProperties } from 'react';
import { HEROES } from '@/game/data';
import { HERO_IDS, type HeroId, type HeroInfo, type Skill } from '@/game/types';
import { HERO_PORTRAITS } from './portraits';

interface RosterSelectionProps {
  hero: HeroInfo;
  loadout: readonly Skill[];
  selectedSummon: string;
  onSelectHero: (id: HeroId) => void;
  onSelectSummon: (id: string) => void;
  onStartEndless: () => void;
  onOpenMaps: () => void;
}

export function RosterSelection({ hero, loadout, selectedSummon, onSelectHero, onSelectSummon, onStartEndless, onOpenMaps }: RosterSelectionProps) {
  return (
    <div className="roster-layout">
      <section className="roster-selection">
        <h1 className="menu-section-title">选择咒术师</h1>
        <div className="roster-grid" aria-label="四位咒术师">
          {HERO_IDS.map((id) => (
            <button
              key={id}
              type="button"
              className="portrait-card"
              style={{ '--hero-color': HEROES[id].color } as CSSProperties}
              data-testid={`hero-${id}`}
              aria-pressed={hero.id === id}
              onClick={() => {
                onSelectHero(id);
              }}
            >
              <img src={HERO_PORTRAITS[id]} alt="" />
              <span>{HEROES[id].name}</span>
              {hero.id === id && <Diamond size={12} aria-hidden="true" />}
            </button>
          ))}
        </div>
        <div className="briefing-bottom">
          <button className="primary" type="button" data-testid="roster-start-endless" onClick={onStartEndless}>
            开始无尽 <ArrowRight size={16} aria-hidden="true" />
          </button>
          <button className="menu-secondary" type="button" data-testid="open-maps" onClick={onOpenMaps}>
            剧情地图
          </button>
        </div>
        <div className="key-hint">移动 A/D · 普攻 J · 跳跃 K · 术式 U/I/O/P</div>
      </section>
      <section className="fighter-detail" aria-label={hero.name}>
        <div className="fighter-picture" style={{ borderColor: hero.color }}>
          <img src={HERO_PORTRAITS[hero.id]} alt="" />
          <div>
            <span className="caption">{hero.role}</span>
            <h2>{hero.name}</h2>
          </div>
        </div>
        <div className="fighter-techniques">
          <p>{hero.description}</p>
          {loadout.map((skill, index) => (
            <article key={skill.id}>
              <span className="seal" style={{ color: skill.color }}>
                <Sparkles size={15} aria-hidden="true" />
              </span>
              <div>
                <b>{skill.name}</b>
                <small>{skill.description}</small>
              </div>
              <span className="skill-cost" title="咒力消耗" aria-label={`咒力消耗 ${String(skill.cost)}`}>
                {skill.cost}
              </span>
              <span className="sr-only">快捷键 {['U', 'I', 'O', 'P'][index]}</span>
            </article>
          ))}
          {hero.alternatives !== undefined && hero.alternatives.length > 0 && (
            <label className="summon-option">
              第二式神
              <select
                value={selectedSummon}
                data-testid="select-shikigami"
                onChange={(e) => {
                  onSelectSummon(e.target.value);
                }}
              >
                <option value="">{hero.skills[1]?.name}</option>
                {hero.alternatives.map((skill) => (
                  <option key={skill.id} value={skill.id}>
                    {skill.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </section>
    </div>
  );
}
