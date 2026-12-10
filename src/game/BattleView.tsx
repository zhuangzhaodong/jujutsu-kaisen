import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import { BattleInterface } from './BattleInterface';
import { CombatFeedback } from './combat-feedback';
import { STAGES } from './data';
import { UPGRADES } from './endless';
import type { Battle } from './engine';
import { Renderer } from './renderer';
import { useBattleAudio } from './battle-audio';
import { useBattleKeyboard } from './battle-keyboard';
import { ComboAssist } from './combo-assist';
import type { Action, BattleState, UpgradeId } from './types';

export interface Joystick {
  id: number;
  x: number;
  y: number;
  delta: number;
}

function summarize(state: BattleState) {
  const run = state.endless;
  const id =
    state.config.mode === 'duel'
      ? (state.config.duelBoss ?? STAGES[state.config.stageId].boss)
      : run === undefined
        ? STAGES[state.config.stageId].boss
        : run.boss;
  const foe = state.enemies.find((enemy) => enemy.kind === id);
  return {
    hp: Math.ceil(state.player.hp),
    maxHp: state.player.maxHp,
    energy: Math.floor(state.player.energy),
    maxEnergy: state.player.maxEnergy,
    cooldowns: [...state.player.cooldowns],
    phase: state.phase,
    pending: state.enemies.length,
    waves: state.wavesRemaining,
    room: state.room,
    notice: state.notice,
    bossHp: foe?.hp ?? 0,
    bossMax: foe?.maxHp ?? 0,
    bossPhase: foe?.phase ?? 1,
    bossCounter: foe?.pose === 'recover' && foe.attackProgress !== undefined,
    endless: run === undefined ? undefined : { ...run, choices: [...run.choices], upgrades: { ...run.upgrades } },
  };
}

function drafting(state: BattleState): boolean {
  return (state.endless?.choices.length ?? 0) > 0;
}

export type BattleHud = ReturnType<typeof summarize>;
export function BattleView({
  battle,
  reducedMotion,
  comboAssist,
  battleSound,
  onFinish,
  onExit,
}: {
  battle: Battle;
  reducedMotion: boolean;
  comboAssist: boolean;
  battleSound: boolean;
  onFinish: (won: boolean) => void;
  onExit: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const keys = useRef(new Set<string>());
  const pointers = useRef(new Map<number, Action>());
  const input = useRef<Action[]>([]);
  const stick = useRef<Joystick | null>(null);
  const [stickView, setStick] = useState<Joystick | null>(null);
  const [paused, setPause] = useState(false);
  const [portrait, setPortrait] = useState(() => window.innerWidth < window.innerHeight);
  const [hud, setHud] = useState(() => summarize(battle.state));
  const [readyBattle, setReadyBattle] = useState<Battle | null>(null);
  const [upgradeNotice, setUpgradeNotice] = useState('');
  const [renderer] = useState(() => new Renderer());
  const audio = useBattleAudio(battleSound);
  const ready = readyBattle === battle;
  const pauseOpen = paused || portrait;
  const blocked = pauseOpen || (hud.endless?.choices.length ?? 0) > 0;
  const resetInput = useCallback(() => {
    keys.current.clear();
    pointers.current.clear();
    input.current = [];
    stick.current = null;
    setStick(null);
  }, []);
  const pause = useCallback(() => {
    resetInput();
    setPause(true);
  }, [resetInput]);
  const togglePause = useCallback(() => {
    resetInput();
    setPause((value) => !value);
  }, [resetInput]);
  const selectUpgrade = useCallback(
    (id: UpgradeId) => {
      if (pauseOpen || !ready || !battle.chooseUpgrade(id)) return;
      if (battleSound) audio.playUpgrade(performance.now());
      resetInput();
      const next = summarize(battle.state);
      setHud(next);
      setUpgradeNotice(`${UPGRADES[id].title} · ${String(next.endless?.upgrades[id] ?? 1)} 阶`);
    },
    [audio, battle, battleSound, pauseOpen, ready, resetInput],
  );
  const choices = useCallback(() => battle.state.endless?.choices, [battle]);
  useBattleKeyboard({ ready, portrait, pauseOpen, keys, input, choices, select: selectUpgrade, togglePause, pause, reorient: setPortrait });
  useEffect(() => {
    if (upgradeNotice.length === 0) return;
    const timeout = window.setTimeout(() => {
      setUpgradeNotice('');
    }, 1450);
    return () => {
      window.clearTimeout(timeout);
    };
  }, [upgradeNotice]);
  useEffect(() => {
    let current = true;
    const readyToFight = () => {
      if (current) setReadyBattle(battle);
    };
    const wait = window.setTimeout(readyToFight, 1600);
    const { heroId, loadout, stageId, duelBoss } = battle.state.config;
    void renderer.preloadHero(heroId, loadout, stageId, battle.state.endless !== undefined, duelBoss).then(() => {
      window.clearTimeout(wait);
      readyToFight();
    });
    return () => {
      current = false;
      window.clearTimeout(wait);
    };
  }, [battle, renderer]);

  useEffect(() => {
    const node = canvas.current;
    const context = node?.getContext('2d', { alpha: false });
    if (node === null || context === undefined || context === null) return;
    const assist = new ComboAssist();
    const feedback = new CombatFeedback();
    let knockoutStarted: number | null = null;
    let knockoutElapsed: number | undefined;
    const size = () => {
      const scale = Math.min(1.5, window.devicePixelRatio > 0 ? window.devicePixelRatio : 1);
      const rect = node.getBoundingClientRect();
      node.width = Math.max(1, Math.round(rect.width * scale));
      node.height = Math.max(1, Math.round(rect.height * scale));
      context.setTransform(node.width / 960, 0, 0, node.height / 540, 0, 0);
      renderer.draw(context, battle.state, reducedMotion, knockoutElapsed, feedback);
    };
    const observer = new ResizeObserver(size);
    observer.observe(node);
    size();
    const duration = 1000 / 60;
    let request = 0,
      previous = 0,
      pending = 0,
      lastHud = 0;
    const animate = (time: number) => {
      feedback.advance(time);
      const stopped = !ready || blocked || drafting(battle.state);
      if (stopped) {
        if (pauseOpen) audio.stop();
        else audio.stopCombat();
      }
      pending = stopped || previous === 0 ? 0 : Math.min(2 * duration, pending + (time - previous) * feedback.timeScale);
      previous = time;
      while (pending >= duration) {
        const held = [...pointers.current.values()];
        const left = keys.current.has('KeyA') || keys.current.has('ArrowLeft');
        const right = keys.current.has('KeyD') || keys.current.has('ArrowRight');
        const attackHeld = held.includes('attack') || keys.current.has('KeyJ');
        const actions = input.current.splice(0);
        const auto = comboAssist ? assist.next(battle.state, attackHeld, actions.length > 0) : undefined;
        if (auto !== undefined) actions.push(auto);
        const previousPose = battle.state.player.pose;
        const previousPoseFrame = previousPose?.frame;
        const wasGrounded = battle.state.player.grounded;
        battle.step({
          axis: left || right ? Number(right) - Number(left) : (stick.current?.delta ?? 0),
          jumpHeld: held.includes('jump') || keys.current.has('KeyK') || keys.current.has('Space'),
          attackHeld,
          actions,
        });
        pending -= duration;
        const { grounded, pose } = battle.state.player;
        if (battleSound) audio.observe(battle.state, battle.soundEvents, time);
        const hit = feedback.receive(battle.state.hits ?? [], reducedMotion);
        if (drafting(battle.state)) {
          resetInput();
          pending = 0;
          setHud(summarize(battle.state));
          lastHud = time;
          break;
        }
        if (hit !== undefined) {
          if (feedback.timeScale < 1) pending = 0;
          break;
        }
        // Present key poses before resuming fixed-tick catch-up on the next paint.
        if (wasGrounded && !grounded) break;
        if (pose !== null) {
          const release = pose.startup + 1;
          const recovery = release + pose.active;
          const phaseChanged = pose.frame !== previousPoseFrame && (pose.frame === release || pose.frame === recovery);
          if (pose !== previousPose || phaseChanged) break;
        }
      }
      const { phase } = battle.state;
      const knockoutDuration = phase === 'lost' && !reducedMotion ? renderer.knockoutDuration : 0;
      if (knockoutDuration > 0) {
        knockoutStarted ??= time;
        knockoutElapsed = time - knockoutStarted;
      }
      renderer.draw(context, battle.state, reducedMotion, knockoutElapsed, feedback);
      if (time - lastHud >= 85) {
        setHud(summarize(battle.state));
        lastHud = time;
      }
      if (phase === 'won' || (phase === 'lost' && (knockoutElapsed ?? 0) >= knockoutDuration)) {
        onFinish(phase === 'won');
        return;
      }
      request = requestAnimationFrame(animate);
    };
    request = requestAnimationFrame(animate);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(request);
      audio.stopCombat();
    };
  }, [audio, battle, battleSound, blocked, comboAssist, onFinish, pauseOpen, ready, reducedMotion, renderer, resetInput]);

  function startStick(event: PointerEvent<HTMLDivElement>) {
    if (!ready || blocked || drafting(battle.state) || stick.current !== null) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const box = event.currentTarget.getBoundingClientRect();
    const item = { id: event.pointerId, x: event.clientX - box.left, y: event.clientY - box.top, delta: 0 };
    stick.current = item;
    setStick(item);
  }
  function moveStick(event: PointerEvent<HTMLDivElement>) {
    const item = stick.current;
    if (item?.id !== event.pointerId) return;
    const box = event.currentTarget.getBoundingClientRect();
    const raw = Math.max(-1, Math.min(1, (event.clientX - box.left - item.x) / 48));
    const motion = Math.sign(raw) * Math.max(0, (Math.abs(raw) - 0.18) / 0.82);
    const next = { ...item, delta: motion };
    stick.current = next;
    setStick(next);
  }
  function endStick(event: PointerEvent<HTMLDivElement>) {
    if (stick.current?.id !== event.pointerId) return;
    stick.current = null;
    setStick(null);
  }
  function press(event: PointerEvent<HTMLButtonElement>, action: Action) {
    if (!ready || blocked || drafting(battle.state)) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, action);
    input.current.push(action);
  }
  function release(event: PointerEvent<HTMLButtonElement>) {
    pointers.current.delete(event.pointerId);
  }
  return (
    <BattleInterface
      canvas={canvas}
      config={battle.state.config}
      hud={hud}
      ready={ready}
      blocked={blocked}
      pauseOpen={pauseOpen}
      portrait={portrait}
      reducedMotion={reducedMotion}
      upgradeNotice={upgradeNotice}
      stickView={stickView}
      startStick={startStick}
      moveStick={moveStick}
      endStick={endStick}
      press={press}
      release={release}
      onKeyboardAction={(action) => {
        if (ready && !blocked && !drafting(battle.state)) input.current.push(action);
      }}
      onSelectUpgrade={selectUpgrade}
      pause={pause}
      onResume={() => {
        resetInput();
        setPause(false);
      }}
      onExit={onExit}
    />
  );
}
