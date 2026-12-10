import {
  ArrowUp,
  AudioLines,
  Bird,
  ChevronLeft,
  ChevronRight,
  Circle,
  CircleDot,
  Crosshair,
  Diamond,
  HandFist,
  Maximize,
  MoveRight,
  Orbit,
  Pause,
  PawPrint,
  Play,
  RotateCw,
  Sparkles,
  Swords,
  Target,
  Waves,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef, type CSSProperties, type PointerEvent, type RefObject } from 'react';
import { HERO_PORTRAITS } from '@/portraits';
import type { BattleHud, Joystick } from './BattleView';
import { CURSES, HEROES, STAGES } from './data';
import { endlessSkillCooldown, endlessSkillCost } from './endless';
import { EndlessUpgrade, EndlessUpgradeHistory } from './EndlessUpgrade';
import { SKILL_ACTIONS, type Action, type RunConfig, type SkillKind, type UpgradeId } from './types';
import './BattleHud.css';

const keyLabels = ['U', 'I', 'O', 'P'];
const skillIcons: Record<SkillKind, LucideIcon> = {
  guard: Diamond,
  pull: Orbit,
  repulse: Target,
  beam: Crosshair,
  summon: CircleDot,
  swarm: Sparkles,
  ritual: Maximize,
  burst: Waves,
  dash: MoveRight,
  sweep: Swords,
  speech: AudioLines,
  heal: Circle,
};
const domainIcons: Partial<Record<string, LucideIcon>> = { 'gojo-domain': Maximize, 'megumi-domain': Maximize, 'yuta-domain': Maximize };

interface BattleInterfaceProps {
  canvas: RefObject<HTMLCanvasElement>;
  config: RunConfig;
  hud: BattleHud;
  ready: boolean;
  blocked: boolean;
  pauseOpen: boolean;
  portrait: boolean;
  reducedMotion: boolean;
  upgradeNotice: string;
  stickView: Joystick | null;
  startStick: (event: PointerEvent<HTMLDivElement>) => void;
  moveStick: (event: PointerEvent<HTMLDivElement>) => void;
  endStick: (event: PointerEvent<HTMLDivElement>) => void;
  press: (event: PointerEvent<HTMLButtonElement>, action: Action) => void;
  release: (event: PointerEvent<HTMLButtonElement>) => void;
  onKeyboardAction: (action: Action) => void;
  onSelectUpgrade: (id: UpgradeId) => void;
  pause: () => void;
  onResume: () => void;
  onExit: () => void;
}

export function BattleInterface({
  canvas,
  config,
  hud,
  ready,
  blocked,
  pauseOpen,
  portrait,
  reducedMotion,
  upgradeNotice,
  stickView,
  startStick,
  moveStick,
  endStick,
  press,
  release,
  onKeyboardAction,
  onSelectUpgrade,
  pause,
  onResume,
  onExit,
}: BattleInterfaceProps) {
  const map = STAGES[config.stageId];
  const hero = HEROES[config.heroId];
  const run = hud.endless;
  const duel = config.mode === 'duel';
  const duelBoss = duel ? (config.duelBoss ?? map.boss) : null;
  const boss = duelBoss ?? run?.boss ?? null;
  const bossName = boss === null ? map.bossName : CURSES[boss].name;
  const notice = ready ? [hud.notice, upgradeNotice].filter(Boolean).join(' ｜ ') : '载入角色动作…';
  const buttons = useRef<HTMLDivElement>(null);
  const lastCooldowns = useRef(hud.cooldowns);
  useEffect(() => {
    const previous = lastCooldowns.current;
    lastCooldowns.current = hud.cooldowns;
    if (reducedMotion || blocked) return;
    SKILL_ACTIONS.forEach((action, index) => {
      if ((previous[index] ?? 0) <= 0 || (hud.cooldowns[index] ?? 0) > 0) return;
      buttons.current
        ?.querySelector(`[data-testid="action-${action}"] svg`)
        ?.animate([{ filter: 'brightness(2.2) drop-shadow(0 0 6px currentColor)' }, { filter: 'none' }], { duration: 280, easing: 'ease-out' });
    });
  }, [blocked, hud.cooldowns, reducedMotion]);
  const actions = [
    { action: 'attack', label: '普攻', key: 'J', icon: HandFist, color: '#f6f4ff', cool: 0, full: 0, cost: 0, ultimate: false },
    { action: 'jump', label: '跳跃', key: 'K', icon: ArrowUp, color: '#8ec5ff', cool: 0, full: 0, cost: 0, ultimate: false },
    ...config.loadout.flatMap((skill, index) => {
      const action = SKILL_ACTIONS[index];
      if (action === undefined) return [];
      return [
        {
          action,
          label: skill.name,
          key: keyLabels[index] ?? '',
          icon: domainIcons[skill.id] ?? (skill.summon === 'dogs' ? PawPrint : skill.summon === 'nue' ? Bird : skillIcons[skill.kind]),
          color: skill.color,
          cool: hud.cooldowns[index] ?? 0,
          full: duel ? Math.max(24, Math.round(skill.cooldown * 0.45)) : endlessSkillCooldown(skill.cooldown, run?.upgrades.refinement),
          cost: duel ? Math.max(4, Math.round(skill.cost * 0.75)) : endlessSkillCost(skill.cost, run?.upgrades.efficiency),
          ultimate: index === 3,
        },
      ];
    }),
  ] as const;

  return (
    <main className="battle-root" style={{ '--stage-accent': map.color } as CSSProperties}>
      <div className="battle-surface" data-testid="battle-surface" data-blocked={blocked || undefined}>
        <canvas ref={canvas} aria-label={duel ? `单挑对决 ${bossName}` : run === undefined ? map.title : '无尽试炼'} aria-busy={!ready} />
        <div className="battle-header">
          <div className="fighter-hud">
            <span className="hud-portrait" style={{ borderColor: hero.color }}>
              <img src={HERO_PORTRAITS[hero.id]} alt="" />
            </span>
            <div className="fighter-vitals">
              <strong>{hero.name}</strong>
              <div className="vital-row">
                <div className="bar life" role="meter" aria-label="生命" aria-valuenow={hud.hp} aria-valuemin={0} aria-valuemax={hud.maxHp}>
                  <i style={{ width: `${String((100 * hud.hp) / hud.maxHp)}%` }} />
                </div>
                <small aria-hidden="true">
                  {hud.hp}/{hud.maxHp}
                </small>
              </div>
              <div className="vital-row">
                <div className="bar energy" role="meter" aria-label="咒力" aria-valuenow={hud.energy} aria-valuemin={0} aria-valuemax={hud.maxEnergy}>
                  <i style={{ width: `${String(Math.min(100, (100 * hud.energy) / Math.max(1, hud.maxEnergy)))}%` }} />
                </div>
                <small aria-hidden="true">{duel ? `${String(hud.energy)}/${String(hud.maxEnergy)}` : hud.energy}</small>
              </div>
            </div>
          </div>
          {duel ? (
            <div className="room-indicator duel-indicator" data-testid="battle-room">
              <strong>单挑对决 · VS</strong>
              <span>短冷却 · 高咒力</span>
            </div>
          ) : run === undefined ? (
            <div className="room-indicator" data-testid="battle-room">
              <strong>{map.title}</strong>
              {hud.phase === 'gate' ? '向右穿过结界' : hud.bossMax > 0 ? '首领战' : `剩余 ${String(hud.pending)} · 待刷 ${String(hud.waves)} 波`}
            </div>
          ) : (
            <div className="room-indicator endless-indicator" data-testid="battle-room">
              <strong data-testid="endless-wave">第 {run.wave} 波</strong>
              <span>{run.choices.length > 0 ? '已清场' : boss !== null ? '首领战' : hud.pending > 0 ? `存活 ${String(hud.pending)}` : '下一波准备中'}</span>
              <span data-testid="endless-score">{run.score} 分</span>
            </div>
          )}
          <button className="pause-button" type="button" data-testid="pause-battle" aria-label="暂停" disabled={blocked} onClick={pause}>
            <Pause size={20} />
          </button>
        </div>
        {hud.bossMax > 0 && (
          <div className="boss-hud">
            <div className="boss-hud-name">
              <strong>{bossName}</strong>
              {(hud.bossPhase === 2 || hud.bossCounter) && (
                <small data-counter={hud.bossCounter || undefined}>
                  {[hud.bossPhase === 2 ? '第二阶段' : '', hud.bossCounter ? '可反击' : ''].filter(Boolean).join(' · ')}
                </small>
              )}
            </div>
            <div
              className="bar boss"
              role="meter"
              aria-label={`${bossName}生命`}
              aria-valuenow={Math.ceil(hud.bossHp)}
              aria-valuemin={0}
              aria-valuemax={hud.bossMax}
            >
              <i style={{ width: `${String((100 * hud.bossHp) / hud.bossMax)}%` }} />
            </div>
          </div>
        )}
        {!blocked && notice.length > 0 && (
          <div className="battle-notice" role="status">
            {notice}
          </div>
        )}
        {ready && !blocked && (
          <>
            <div
              className="joystick-zone"
              data-testid="battle-joystick"
              onPointerDown={startStick}
              onPointerMove={moveStick}
              onPointerUp={endStick}
              onPointerCancel={endStick}
              onLostPointerCapture={endStick}
            >
              <div
                className={stickView === null ? 'joystick' : 'joystick active'}
                style={stickView === null ? undefined : { left: stickView.x, top: stickView.y }}
              >
                <ChevronLeft className="stick-left" size={14} aria-hidden="true" />
                <ChevronRight className="stick-right" size={14} aria-hidden="true" />
                <span style={{ transform: `translateX(${String((stickView?.delta ?? 0) * 24)}px)` }} />
              </div>
            </div>
            <div className="battle-buttons" ref={buttons}>
              {actions.map(({ action, label, key, icon: Icon, color, cool, full, cost, ultimate }) => (
                <button
                  key={action}
                  type="button"
                  data-testid={`action-${action}`}
                  aria-label={`${label} ${key}`}
                  aria-keyshortcuts={action === 'jump' ? 'K Space' : key}
                  data-action={action}
                  data-ultimate={ultimate || undefined}
                  data-ready={(cool === 0 && cost <= hud.energy && action !== 'attack' && action !== 'jump') || undefined}
                  data-cooling={cool > 0 || undefined}
                  data-low-energy={(cool === 0 && cost > hud.energy) || undefined}
                  style={{ '--action-color': color, '--cooldown-progress': `${String((100 * cool) / Math.max(1, full))}%` } as CSSProperties}
                  onPointerDown={(e) => {
                    press(e, action);
                  }}
                  onPointerUp={release}
                  onPointerCancel={release}
                  onLostPointerCapture={release}
                  onClick={(e) => {
                    if (e.detail === 0) onKeyboardAction(action);
                  }}
                >
                  {cool > 0 && <i aria-hidden="true" />}
                  {key.length > 0 && (
                    <kbd className="key-badge" aria-hidden="true">
                      {key}
                    </kbd>
                  )}
                  <Icon size={action === 'attack' ? 24 : 20} aria-hidden="true" />
                  <span>{cool > 0 ? `${String(Math.ceil(cool / 60))} 秒` : label}</span>
                </button>
              ))}
            </div>
          </>
        )}
        {!pauseOpen && run !== undefined && run.choices.length > 0 && <EndlessUpgrade run={run} onSelect={onSelectUpgrade} onPause={pause} />}
        {pauseOpen && (
          <div className="pause-overlay">
            <section role="dialog" aria-modal="true" aria-label={portrait ? '横屏后继续' : '战斗暂停'}>
              {portrait ? <RotateCw size={26} /> : <Pause size={26} />}
              <h2>{portrait ? '横屏后继续' : '战斗暂停'}</h2>
              <button type="button" className="primary" data-testid="resume-battle" disabled={portrait} onClick={onResume}>
                <Play size={16} />
                继续
              </button>
              <button type="button" data-testid="exit-battle" onClick={onExit}>
                {duel ? '返回单挑界面' : run === undefined ? '返回地图' : '保存并返回首页'}
              </button>
              {run !== undefined && Object.keys(run.upgrades).length > 0 && (
                <details className="pause-upgrades">
                  <summary data-testid="show-endless-upgrades">本局强化</summary>
                  <EndlessUpgradeHistory upgrades={run.upgrades} />
                </details>
              )}
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
