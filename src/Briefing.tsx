import { ArrowRight, Diamond, Settings2, Swords, Trophy } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { HEROES } from '@/game/data';
import type { EndlessCheckpoint } from '@/game/endless-checkpoint';
import menuArt from '@/assets/menu/night-rift.webp';
import rosterArt from '@/assets/menu/briefing-hall.webp';
import type { HeroInfo } from '@/game/types';
import { HERO_PORTRAITS } from './portraits';

export type MenuScreen = 'home' | 'duel' | 'roster' | 'stages';

const screenLabels: Record<MenuScreen, string> = { home: '首页', duel: '单挑', roster: '角色', stages: '地图' };

interface BriefingProps {
  screen: MenuScreen;
  onNavigate: (screen: MenuScreen) => void;
  reducedMotion: boolean;
  comboAssist: boolean;
  battleSound: boolean;
  onReducedMotion: (enabled: boolean) => void;
  onComboAssist: (enabled: boolean) => void;
  onBattleSound: (enabled: boolean) => void;
  saveNotice: boolean;
  children: ReactNode;
}

export function Briefing({
  screen,
  onNavigate,
  reducedMotion,
  comboAssist,
  battleSound,
  onReducedMotion,
  onComboAssist,
  onBattleSound,
  saveNotice,
  children,
}: BriefingProps) {
  return (
    <main className="briefing" data-screen={screen}>
      <img className="briefing-art" src={screen === 'roster' ? rosterArt : menuArt} alt="" />
      <div className="briefing-shell">
        <header className="briefing-header">
          <div className="game-brand">
            <span className="seal small" aria-hidden="true">
              <Diamond size={15} />
            </span>
            <span>咒术回战</span>
          </div>
          <nav aria-label="战前准备" className="tabs">
            {(Object.keys(screenLabels) as MenuScreen[]).map((id) => (
              <button
                key={id}
                type="button"
                data-testid={`tab-${id}`}
                aria-pressed={screen === id}
                onClick={() => {
                  onNavigate(id);
                }}
              >
                {screenLabels[id]}
              </button>
            ))}
          </nav>
          <details className="menu-settings">
            <summary data-testid="briefing-settings" aria-label="设置">
              <Settings2 size={17} aria-hidden="true" />
              <span>设置</span>
            </summary>
            <div className="menu-settings-body">
              <label className="motion">
                <input
                  type="checkbox"
                  data-testid="reduce-effects"
                  checked={reducedMotion}
                  onChange={(event) => {
                    onReducedMotion(event.target.checked);
                  }}
                />
                减弱动效
              </label>
              <label className="motion" title="按住普攻，三连击后尝试依次接术式">
                <input
                  type="checkbox"
                  data-testid="combo-assist"
                  checked={comboAssist}
                  onChange={(event) => {
                    onComboAssist(event.target.checked);
                  }}
                />
                术式连携
              </label>
              <label className="motion">
                <input
                  type="checkbox"
                  data-testid="battle-sound"
                  checked={battleSound}
                  onChange={(event) => {
                    onBattleSound(event.target.checked);
                  }}
                />
                战斗音效
              </label>
            </div>
          </details>
        </header>
        {children}
        {saveNotice && (
          <p className="storage-message" role="status">
            当前容器无法保存进度，本次可继续试玩。
          </p>
        )}
      </div>
    </main>
  );
}

interface MenuHomeProps {
  hero: HeroInfo;
  best: number;
  checkpoint: EndlessCheckpoint | null;
  onResume: () => void;
  onPlay: () => void;
  onDuel: () => void;
  onRoster: () => void;
  onMaps: () => void;
}

export function MenuHome({ hero, best, checkpoint, onResume, onPlay, onDuel, onRoster, onMaps }: MenuHomeProps) {
  return (
    <section className="menu-home">
      <div className="home-copy">
        <p className="home-caption">
          <Diamond size={12} aria-hidden="true" />
          同人试玩
        </p>
        <h1>无尽结界</h1>
        <p className="home-description">支持无尽试炼与 Boss 1v1 单挑对决。自由挑选咒术师与宿傩等特级首领正面交锋。</p>
        <div className="home-status">
          <div className="home-fighter">
            <img src={HERO_PORTRAITS[hero.id]} alt="" />
            <div>
              <span>出战咒术师</span>
              <strong>{hero.name}</strong>
            </div>
          </div>
          <div className="home-best" data-testid="home-endless-best">
            <Trophy size={19} aria-hidden="true" />
            <div>
              <span>本地最佳</span>
              <strong>{best.toLocaleString('zh-CN')} 波</strong>
            </div>
          </div>
        </div>
        {checkpoint !== null && (
          <p className="run-checkpoint" data-testid="endless-checkpoint">
            本机存档 · {HEROES[checkpoint.heroId].name} · 第 {checkpoint.wave} 波{checkpoint.choices.length > 0 ? '待选强化' : ''}
          </p>
        )}
        <div className="home-actions">
          {checkpoint !== null && (
            <button type="button" className="primary" data-testid="home-resume-endless" onClick={onResume}>
              继续无尽 <ArrowRight size={17} aria-hidden="true" />
            </button>
          )}
          <button type="button" className={checkpoint === null ? 'primary' : 'menu-secondary'} data-testid="home-start-endless" onClick={onPlay}>
            {checkpoint === null ? '开始无尽' : '新开一局'}
            {checkpoint === null && <ArrowRight size={17} aria-hidden="true" />}
          </button>
          <button type="button" className="menu-secondary duel-cta" data-testid="home-open-duel" onClick={onDuel}>
            <Swords size={16} aria-hidden="true" />
            单挑 Boss
          </button>
          <button type="button" className="menu-secondary" data-testid="home-open-roster" onClick={onRoster}>
            选择角色
          </button>
          <button type="button" className="menu-secondary" data-testid="home-open-maps" onClick={onMaps}>
            剧情地图
          </button>
        </div>
      </div>
    </section>
  );
}

export function ReplaceEndlessDialog({ checkpoint, onCancel, onConfirm }: { checkpoint: EndlessCheckpoint; onCancel: () => void; onConfirm: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="endless-replace-dialog"
      aria-labelledby="replace-endless-title"
      aria-describedby="replace-endless-description"
      onCancel={onCancel}
    >
      <h2 id="replace-endless-title">开始新一局？</h2>
      <p id="replace-endless-description">当前第 {checkpoint.wave} 波存档将被新一局替换。</p>
      <div>
        <button type="button" data-testid="keep-endless-checkpoint" onClick={onCancel}>
          保留存档
        </button>
        <button type="button" data-testid="replace-endless-checkpoint" onClick={onConfirm}>
          开始新局
        </button>
      </div>
    </dialog>
  );
}
