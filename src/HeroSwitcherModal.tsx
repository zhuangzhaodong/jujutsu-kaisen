import { Check, Diamond, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, type CSSProperties } from 'react';
import { HEROES } from '@/game/data';
import type { EndlessCheckpointsByHero } from '@/game/endless-checkpoint';
import { BOSS_IDS, HERO_IDS, STAGE_IDS, type HeroId, type Skill } from '@/game/types';
import { HERO_PORTRAITS } from './portraits';
import { heroProgressOf, type Profile } from './profile-storage';

interface HeroSwitcherModalProps {
  profile: Profile;
  loadout: readonly Skill[];
  checkpoints: EndlessCheckpointsByHero;
  onSelectHero: (id: HeroId) => void;
  onSelectSummon: (id: string) => void;
  onClose: () => void;
}

export function HeroSwitcherModal({ profile, loadout, checkpoints, onSelectHero, onSelectSummon, onClose }: HeroSwitcherModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const hero = HEROES[profile.hero];

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="hero-switcher-dialog"
      aria-labelledby="hero-switcher-title"
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) onClose();
      }}
    >
      <div className="hero-switcher-shell">
        <header className="hero-switcher-head">
          <div>
            <p className="caption">独立存档 · 切换互不覆盖</p>
            <h2 id="hero-switcher-title">出战咒术师</h2>
          </div>
          <button type="button" className="hero-switcher-close" data-testid="close-hero-switcher" aria-label="关闭" onClick={onClose}>
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="hero-switcher-body">
          <div className="hero-switcher-list" role="group" aria-label="切换出战咒术师">
            {HERO_IDS.map((id) => {
              const item = HEROES[id];
              const prog = heroProgressOf(profile, id);
              const saved = checkpoints[id];
              const active = id === profile.hero;
              return (
                <button
                  key={id}
                  type="button"
                  className="hero-switch-card"
                  data-testid={`switch-hero-${id}`}
                  aria-pressed={active}
                  style={{ '--hero-color': item.color } as CSSProperties}
                  onClick={() => {
                    onSelectHero(id);
                  }}
                >
                  <img src={HERO_PORTRAITS[id]} alt="" />
                  <div className="hero-switch-copy">
                    <div className="hero-switch-title">
                      <strong>{item.name}</strong>
                      <span>{item.role}</span>
                    </div>
                    <div className="hero-switch-saves">
                      {saved !== undefined && <em className="save-pill endless">无尽第 {saved.wave} 波</em>}
                      <em className="save-pill">
                        剧情 {prog.stagesCleared.length}/{STAGE_IDS.length}
                      </em>
                      {prog.duelCleared.length > 0 && (
                        <em className="save-pill duel">
                          挑战 {prog.duelCleared.length}/{BOSS_IDS.length}
                        </em>
                      )}
                      {prog.endlessBest > 0 && <em className="save-pill">最佳 {prog.endlessBest} 波</em>}
                    </div>
                  </div>
                  {active && <Diamond size={14} className="hero-switch-mark" aria-hidden="true" />}
                </button>
              );
            })}
          </div>

          <section className="hero-switcher-detail" aria-label={hero.name}>
            <div className="hero-detail-banner" style={{ borderColor: hero.color }}>
              <img src={HERO_PORTRAITS[hero.id]} alt="" />
              <div>
                <span className="caption">{hero.role}</span>
                <h3>{hero.name}</h3>
                <p>{hero.description}</p>
              </div>
            </div>

            <div className="fighter-techniques">
              {loadout.map((skill, index) => (
                <article key={skill.id}>
                  <span className="seal" style={{ color: skill.color }}>
                    <Sparkles size={14} aria-hidden="true" />
                  </span>
                  <div>
                    <b>{skill.name}</b>
                    <small>{skill.description}</small>
                  </div>
                  <span className="skill-cost" title="咒力消耗">
                    {['U', 'I', 'O', 'P'][index]} · {skill.cost}
                  </span>
                </article>
              ))}
              {hero.alternatives !== undefined && hero.alternatives.length > 0 && (
                <label className="summon-option">
                  第二式神
                  <select
                    value={profile.summon}
                    data-testid="select-shikigami"
                    onChange={(event) => {
                      onSelectSummon(event.target.value);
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

        <footer className="hero-switcher-foot">
          <span className="key-hint">移动 A/D · 普攻 J · 跳跃 K · 术式 U/I/O/P</span>
          <button type="button" className="primary" data-testid="confirm-hero-switcher" onClick={onClose}>
            <Check size={16} aria-hidden="true" /> 确认出战
          </button>
        </footer>
      </div>
    </dialog>
  );
}
