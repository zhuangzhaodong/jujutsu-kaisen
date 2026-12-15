import { useCallback, useEffect, useRef, useState } from 'react';
import { BattleInterface } from './BattleInterface';
import { hudSnapshotsEqual, summarizeHud, type BattleHud } from './battle-hud-state';
import { useBattleAudio } from './battle-audio';
import { useBattleKeyboard } from './battle-keyboard';
import { CombatFeedback } from './combat-feedback';
import { ComboAssist } from './combo-assist';
import { UPGRADES } from './endless';
import type { Battle } from './engine';
import { AdaptivePerfMonitor, computeBattleCanvasSize } from './perf-tier';
import { Renderer } from './renderer';
import { useBattleTouchControls, type Joystick } from './use-battle-joystick';
import type { Action, BattleState, UpgradeId } from './types';

export type { BattleHud, Joystick };

function drafting(state: BattleState): boolean {
  return (state.endless?.choices.length ?? 0) > 0;
}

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
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  const [paused, setPause] = useState(false);
  const [portrait, setPortrait] = useState(() => window.innerWidth < window.innerHeight);
  const [hud, setHud] = useState(() => summarizeHud(battle.state));
  const lastHudSnapRef = useRef<BattleHud>(hud);
  const [readyBattle, setReadyBattle] = useState<Battle | null>(null);
  const [upgradeNotice, setUpgradeNotice] = useState('');
  const [renderer] = useState(() => new Renderer());
  const audio = useBattleAudio(battleSound);
  const ready = readyBattle === battle;
  const pauseOpen = paused || portrait;
  const blocked = pauseOpen || (hud.endless?.choices.length ?? 0) > 0;

  const { stick, stickBaseRef, stickKnobRef, clearStick, startStick, moveStick, endStick, press, release } = useBattleTouchControls({
    battle,
    ready,
    blocked,
    pointers,
    input,
  });

  const commitHud = useCallback((next: BattleHud, force = false) => {
    if (!force && hudSnapshotsEqual(lastHudSnapRef.current, next)) return;
    lastHudSnapRef.current = next;
    setHud(next);
  }, []);

  const resetInput = useCallback(() => {
    keys.current.clear();
    pointers.current.clear();
    input.current = [];
    clearStick();
  }, [clearStick]);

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
      const next = summarizeHud(battle.state);
      commitHud(next, true);
      setUpgradeNotice(`${UPGRADES[id].title} · ${String(next.endless?.upgrades[id] ?? 1)} 阶`);
    },
    [audio, battle, battleSound, commitHud, pauseOpen, ready, resetInput],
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
    const perf = new AdaptivePerfMonitor();
    const hudIntervalMs = perf.mobile ? 120 : 85;
    let knockoutStarted: number | null = null;
    let knockoutElapsed: number | undefined;
    let drawnWhileStopped = false;

    const size = () => {
      const rect = node.getBoundingClientRect();
      const target = computeBattleCanvasSize(rect.width, rect.height, perf.mobile, perf.degraded);
      if (node.width !== target.width || node.height !== target.height) {
        node.width = target.width;
        node.height = target.height;
      }
      context.setTransform(node.width / 960, 0, 0, node.height / 540, 0, 0);
      renderer.draw(context, battle.state, reducedMotion, knockoutElapsed, feedback, perf.vfxLite);
    };
    const observer = new ResizeObserver(size);
    observer.observe(node);
    size();

    const duration = 1000 / 60;
    let request = 0;
    let previous = 0;
    let pending = 0;
    let lastHud = 0;

    const animate = (time: number) => {
      const rawDelta = previous === 0 ? duration : Math.max(0, time - previous);
      previous = time;
      const stopped = !ready || blocked || drafting(battle.state);
      if (stopped) {
        if (pauseOpen) audio.stop();
        else audio.stopCombat();
        pending = 0;
        if (!drawnWhileStopped) {
          renderer.draw(context, battle.state, reducedMotion, knockoutElapsed, feedback, perf.vfxLite);
          drawnWhileStopped = true;
        }
        request = requestAnimationFrame(animate);
        return;
      }

      drawnWhileStopped = false;
      feedback.advance(time);
      pending = Math.min(2 * duration, pending + rawDelta * feedback.timeScale);
      const allowKeyPoseBreak = rawDelta <= 22;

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
        const hit = feedback.receive(battle.state.hits ?? [], reducedMotion, perf.vfxLite);
        if (drafting(battle.state)) {
          resetInput();
          pending = 0;
          commitHud(summarizeHud(battle.state), true);
          lastHud = time;
          break;
        }
        if (hit !== undefined) {
          if (feedback.timeScale < 1) pending = 0;
          break;
        }
        if (allowKeyPoseBreak) {
          if (wasGrounded && !grounded) break;
          if (pose !== null) {
            const releaseAt = pose.startup + 1;
            const recoveryAt = releaseAt + pose.active;
            const phaseChanged = pose.frame !== previousPoseFrame && (pose.frame === releaseAt || pose.frame === recoveryAt);
            if (pose !== previousPose || phaseChanged) break;
          }
        }
      }

      const { phase } = battle.state;
      const knockoutDuration = phase === 'lost' && !reducedMotion ? renderer.knockoutDuration : 0;
      if (knockoutDuration > 0) {
        knockoutStarted ??= time;
        knockoutElapsed = time - knockoutStarted;
      }

      const drawStart = performance.now();
      renderer.draw(context, battle.state, reducedMotion, knockoutElapsed, feedback, perf.vfxLite);
      const drawMs = performance.now() - drawStart;
      if (perf.record(rawDelta, drawMs)) size();

      if (time - lastHud >= hudIntervalMs) {
        commitHud(summarizeHud(battle.state));
        lastHud = time;
      }
      if (phase === 'won' || (phase === 'lost' && (knockoutElapsed ?? 0) >= knockoutDuration)) {
        onFinishRef.current(phase === 'won');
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
  }, [audio, battle, battleSound, blocked, comboAssist, commitHud, pauseOpen, ready, reducedMotion, renderer, resetInput, stick]);

  const handleKeyboardAction = useCallback(
    (action: Action) => {
      if (ready && !blocked && !drafting(battle.state)) input.current.push(action);
    },
    [battle, blocked, ready],
  );

  const handleResume = useCallback(() => {
    resetInput();
    setPause(false);
  }, [resetInput]);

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
      stickBaseRef={stickBaseRef}
      stickKnobRef={stickKnobRef}
      startStick={startStick}
      moveStick={moveStick}
      endStick={endStick}
      press={press}
      release={release}
      onKeyboardAction={handleKeyboardAction}
      onSelectUpgrade={selectUpgrade}
      pause={pause}
      onResume={handleResume}
      onExit={onExit}
    />
  );
}
