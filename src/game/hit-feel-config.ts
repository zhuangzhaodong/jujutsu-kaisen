import type { BattleHit } from './types';

export type HitTier = 'light' | 'medium' | 'heavy' | 'ultimate';
export type HitMaterial = 'blade' | 'fist' | 'lightning' | 'cursed' | 'heavy' | 'blood';

export interface HitFeedbackProfile {
  readonly hitstopMs: number;
  readonly shakeOffset: number;
  readonly shakeDurationMs: number;
  readonly shakeDecayRate: number;
  readonly shakeRollDeg: number;
  readonly flashMs: number;
  readonly knockbackPx: number;
  readonly squashDurationMs: number;
  readonly squashAmount: number;
  readonly particleCount: number;
  readonly sfxGainDb: number;
  readonly size: number;
}

export const MAX_HITSTOP_MS = 120;
export const MAX_SHAKE_MS = 300;
export const HITSTOP_TIME_SCALE = 0.05;
export const COMBO_DECAY_WINDOW_MS = 1000;
export const COMBO_DECAY_FACTOR = 0.7;

/**
 * Parameterized multi-channel combat feedback table mapped from attack power tier.
 * All durations are real-time milliseconds (frame-rate independent).
 */
export const HIT_FEEDBACK_TABLE: Readonly<Record<HitTier, HitFeedbackProfile>> = {
  light: {
    hitstopMs: 48,
    shakeOffset: 3.2,
    shakeDurationMs: 145,
    shakeDecayRate: 2.8,
    shakeRollDeg: 0.25,
    flashMs: 56,
    knockbackPx: 26,
    squashDurationMs: 210,
    squashAmount: 0.14,
    particleCount: 22,
    sfxGainDb: 6,
    size: 0.88,
  },
  medium: {
    hitstopMs: 74,
    shakeOffset: 7.4,
    shakeDurationMs: 210,
    shakeDecayRate: 2.3,
    shakeRollDeg: 0.72,
    flashMs: 72,
    knockbackPx: 42,
    squashDurationMs: 245,
    squashAmount: 0.19,
    particleCount: 38,
    sfxGainDb: 7.5,
    size: 1.04,
  },
  heavy: {
    hitstopMs: 108,
    shakeOffset: 13.2,
    shakeDurationMs: 270,
    shakeDecayRate: 1.85,
    shakeRollDeg: 1.45,
    flashMs: 90,
    knockbackPx: 66,
    squashDurationMs: 275,
    squashAmount: 0.22,
    particleCount: 58,
    sfxGainDb: 9,
    size: 1.24,
  },
  ultimate: {
    hitstopMs: 120,
    shakeOffset: 16,
    shakeDurationMs: 300,
    shakeDecayRate: 1.6,
    shakeRollDeg: 1.9,
    flashMs: 100,
    knockbackPx: 80,
    squashDurationMs: 300,
    squashAmount: 0.25,
    particleCount: 78,
    sfxGainDb: 10,
    size: 1.36,
  },
};

const ULTIMATE_SKILLS = new Set(['gojo-purple', 'gojo-unlimited-purple', 'gojo-domain', 'megumi-combination', 'geto-uzumaki', 'yuta-domain']);

export function resolveHitTier(hit: Pick<BattleHit, 'power' | 'skillId' | 'ultimate' | 'crit'>): HitTier {
  if (hit.ultimate === true || (hit.power === 'heavy' && hit.skillId !== undefined && ULTIMATE_SKILLS.has(hit.skillId))) {
    return 'ultimate';
  }
  if (hit.crit === true && hit.power === 'medium') return 'heavy';
  return hit.power;
}

export function resolveHitMaterial(hit: Pick<BattleHit, 'skillId' | 'source' | 'outgoing' | 'power' | 'heroId'>): HitMaterial {
  const id = hit.skillId ?? '';
  if (!hit.outgoing) return 'blood';
  if (hit.source === 'normal') return hit.heroId === 'yuta' ? 'blade' : 'fist';
  if (id === 'yuta-ice' || id === 'yuta-speech' || id === 'yuta-domain' || id === 'gojo-domain') return 'blade';
  if (id === 'megumi-nue' || id === 'megumi-combination') return 'lightning';
  if (
    id === 'gojo-red' ||
    id === 'gojo-purple' ||
    id === 'gojo-unlimited-purple' ||
    id === 'geto-uzumaki' ||
    id === 'geto-playful-cloud' ||
    id === 'geto-dragon' ||
    id === 'yuta-rika'
  ) {
    return 'heavy';
  }
  if (hit.source === 'skill' || hit.source === 'summon') return 'cursed';
  return hit.power === 'heavy' ? 'heavy' : 'fist';
}

export function hitColorFor(hit: Pick<BattleHit, 'skillId' | 'outgoing' | 'crit' | 'source' | 'heroId'>): string {
  if (hit.crit === true && hit.outgoing) return '#ffe678';
  switch (hit.skillId ?? '') {
    case 'gojo-blue':
      return '#72c8ff';
    case 'gojo-red':
      return '#ff425a';
    case 'gojo-purple':
      return '#eb94ff';
    case 'gojo-unlimited-purple':
      return '#f09cff';
    case 'gojo-domain':
      return '#dff4ff';
    case 'megumi-nue':
      return '#ffb838';
    case 'megumi-dogs':
      return '#eb344a';
    case 'megumi-domain':
      return '#8ce0d4';
    case 'megumi-combination':
      return '#f04258';
    case 'geto-playful-cloud':
      return '#ff5e68';
    case 'geto-dragon':
      return '#a8f0ff';
    case 'geto-parade':
      return '#c47cff';
    case 'geto-uzumaki':
      return '#ffd282';
    case 'yuta-rika':
      return '#e87aff';
    case 'yuta-ice':
      return '#98eeff';
    case 'yuta-speech':
      return '#ff78d4';
    case 'yuta-domain':
      return '#ffa8dc';
    default:
      if (!hit.outgoing) return '#ff6b8b';
      if (hit.source === 'normal') {
        if (hit.heroId === 'gojo') return '#8ce4ff';
        if (hit.heroId === 'megumi') return '#54d4c4';
        if (hit.heroId === 'geto') return '#ffd982';
        return '#ffffff';
      }
      return '#ffd6a9';
  }
}
