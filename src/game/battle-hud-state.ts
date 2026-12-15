import { STAGES } from './data';
import type { BattleState } from './types';

export function summarizeHud(state: BattleState) {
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
    bossHp: foe === undefined ? 0 : Math.ceil(foe.hp),
    bossMax: foe?.maxHp ?? 0,
    bossPhase: foe?.phase ?? 1,
    bossCounter: foe?.pose === 'recover' && foe.attackProgress !== undefined,
    endless: run === undefined ? undefined : { ...run, choices: [...run.choices], upgrades: { ...run.upgrades } },
  };
}

export type BattleHud = ReturnType<typeof summarizeHud>;

export function hudSnapshotsEqual(a: BattleHud, b: BattleHud): boolean {
  if (
    a.hp !== b.hp ||
    a.maxHp !== b.maxHp ||
    a.energy !== b.energy ||
    a.maxEnergy !== b.maxEnergy ||
    a.phase !== b.phase ||
    a.pending !== b.pending ||
    a.waves !== b.waves ||
    a.room !== b.room ||
    a.notice !== b.notice ||
    a.bossHp !== b.bossHp ||
    a.bossMax !== b.bossMax ||
    a.bossPhase !== b.bossPhase ||
    a.bossCounter !== b.bossCounter
  ) {
    return false;
  }
  if (a.cooldowns.length !== b.cooldowns.length) return false;
  for (let i = 0; i < a.cooldowns.length; i++) {
    const ca = a.cooldowns[i] ?? 0;
    const cb = b.cooldowns[i] ?? 0;
    if ((ca === 0) !== (cb === 0)) return false;
    // Update cooldown display at ~10 steps/sec (every 6 ticks) instead of forcing continuous React churn.
    if (Math.ceil(ca / 6) !== Math.ceil(cb / 6)) return false;
  }
  const ea = a.endless;
  const eb = b.endless;
  if (ea === undefined && eb === undefined) return true;
  if (ea === undefined || eb === undefined) return false;
  if (ea.wave !== eb.wave || ea.score !== eb.score || ea.boss !== eb.boss || ea.choices.length !== eb.choices.length) return false;
  for (let i = 0; i < ea.choices.length; i++) {
    if (ea.choices[i] !== eb.choices[i]) return false;
  }
  return true;
}
