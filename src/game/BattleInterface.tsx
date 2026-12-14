import {
  ArrowUp,
  AudioLines,
  ChevronLeft,
  ChevronRight,
  Circle,
  CircleDot,
  Crosshair,
  Diamond,
  Flame,
  Ghost,
  HandFist,
  Maximize,
  MoveRight,
  Orbit,
  Pause,
  PawPrint,
  Skull,
  Sparkles,
  Swords,
  Target,
  Waves,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef, type CSSProperties, type ComponentType, type PointerEvent, type RefObject } from 'react';
import { HERO_PORTRAITS } from '@/portraits';
import { BattlePauseDialog } from './BattlePauseDialog';
import type { BattleHud, Joystick } from './BattleView';
import { CURSES, HEROES, STAGES } from './data';
import { endlessSkillCooldown, endlessSkillCost } from './endless';
import { EndlessUpgrade } from './EndlessUpgrade';
import { BladeRainIcon, IaidoSlashIcon, SpreadWingEagleIcon, SwordTempestIcon } from './SkillIcons';
import { SKILL_ACTIONS, type Action, type RunConfig, type SkillKind, type UpgradeId } from './types';
import './BattleHud.css';

type ActionIcon = LucideIcon | ComponentType<{ size?: number | string; 'aria-hidden'?: boolean | 'true' | 'false' }>;

const skillIcons: Record<SkillKind, ActionIcon> = {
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
const domainIcons: Partial<Record<string, ActionIcon>> = {
  'gojo-domain': Maximize,
  'megumi-domain': Maximize,
  'yuta-domain': SwordTempestIcon,
  'yuta-rika': Ghost,
  'yuta-ice': IaidoSlashIcon,
  'yuta-speech': BladeRainIcon,
  'geto-playful-cloud': Swords,
  'geto-dragon': Flame,
  'geto-parade': Skull,
  'geto-uzumaki': Orbit,
};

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
    { action: 'attack', label: '普攻', icon: HandFist as ActionIcon, color: '#f6f4ff', cool: 0, full: 0, cost: 0, ultimate: false },
    { action: 'jump', label: '跳跃', icon: ArrowUp as ActionIcon, color: '#8ec5ff', cool: 0, full: 0, cost: 0, ultimate: false },
    ...config.loadout.flatMap((skill, index) => {
      const action = SKILL_ACTIONS[index];
      if (action === undefined) return [];
      return [
        {
          action,
          label: skill.name,
          icon: domainIcons[skill.id] ?? (skill.summon === 'dogs' ? PawPrint : skill.summon === 'nue' ? SpreadWingEagleIcon : skillIcons[skill.kind]),
          color: skill.color,
          cool: hud.cooldowns[index] ?? 0,
          full: endlessSkillCooldown(skill.cooldown, run?.upgrades.refinement),
          cost: endlessSkillCost(skill.cost, run?.upgrades.efficiency),
          ultimate: index === 3,
        },
      ];
    }),
  ] as const;

  return (
    <main className="battle-root" style={{ '--stage-accent': map.color } as CSSProperties}>
      <div className="battle-surface" data-testid="battle-surface" data-blocked={blocked || undefined}>
        <canvas ref={canvas} aria-label={duel ? `挑战模式 ${bossName}` : run === undefined ? map.title : '无尽试炼'} aria-busy={!ready} />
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
              <strong>挑战模式 · VS</strong>
              <span>{bossName}</span>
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
              {duel && (
                <small className="boss-hp-num" aria-hidden="true">
                  {Math.ceil(hud.bossHp)}/{hud.bossMax}
                </small>
              )}
              {(hud.bossPhase === 2 || hud.bossCounter) && (
                <small data-counter={hud.bossCounter || undefined}>
                  {[hud.bossPhase === 2 ? '第二阶段' : '', hud.bossCounter ? '可反击' : ''].filter(Boolean).join(' · ')}
                </small>
              )}
            </div>
            <div
              className="bar boss"
              data-duel={duel || undefined}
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
              {actions.map(({ action, label, icon: Icon, color, cool, full, cost, ultimate }) => (
                <button
                  key={action}
                  type="button"
                  data-testid={`action-${action}`}
                  aria-label={label}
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
                  <Icon size={action === 'attack' ? 24 : 20} aria-hidden="true" />
                  <span>{cool > 0 ? `${String(Math.ceil(cool / 60))} 秒` : label}</span>
                </button>
              ))}
            </div>
          </>
        )}
        {!pauseOpen && run !== undefined && run.choices.length > 0 && <EndlessUpgrade run={run} onSelect={onSelectUpgrade} onPause={pause} />}
        {pauseOpen && <BattlePauseDialog portrait={portrait} duel={duel} run={run} onResume={onResume} onExit={onExit} />}
      </div>
    </main>
  );
}
