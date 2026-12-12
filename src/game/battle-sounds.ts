import blueFlight from '@/assets/battle-audio/gojo-blue-flight.wav';
import blueGather from '@/assets/battle-audio/gojo-blue-gather.wav';
import blueLand from '@/assets/battle-audio/gojo-blue-land.wav';
import purpleBlue from '@/assets/battle-audio/gojo-purple-blue.wav';
import purpleRed from '@/assets/battle-audio/gojo-purple-red.wav';
import purpleFusion from '@/assets/battle-audio/gojo-purple-fusion.wav';
import purpleImpact from '@/assets/battle-audio/gojo-purple-impact.wav';
import purpleBurst from '@/assets/battle-audio/gojo-purple-burst.wav';
import domainCharge from '@/assets/battle-audio/gojo-domain-charge.wav';
import air from '@/assets/battle-audio/dash-whoosh.wav';
import blade from '@/assets/battle-audio/blade-whoosh.wav';
import charge from '@/assets/battle-audio/energy-charge.wav';
import energy from '@/assets/battle-audio/energy-release.wav';
import blueRelease from '@/assets/battle-audio/gojo-blue-release.wav';
import domainRelease from '@/assets/battle-audio/gojo-domain-release.wav';
import purpleRelease from '@/assets/battle-audio/gojo-purple-release.wav';
import redCharge from '@/assets/battle-audio/gojo-red-charge.wav';
import redRelease from '@/assets/battle-audio/gojo-red-release.wav';
import guard from '@/assets/battle-audio/guard-parry.wav';
import heavy from '@/assets/battle-audio/heavy-hit.wav';
import light from '@/assets/battle-audio/light-hit.wav';
import pickup from '@/assets/battle-audio/pickup-upgrade.wav';
import warning from '@/assets/battle-audio/boss-telegraph.wav';
import bruteHit from '@/assets/enemy-hits/brute-hurt.wav';
import calamityHit from '@/assets/enemy-hits/calamity-hurt.wav';
import crawlerHit from '@/assets/enemy-hits/crawler-hurt.wav';
import hanamiHit from '@/assets/enemy-hits/hanami-hurt.wav';
import kenjakuHit from '@/assets/enemy-hits/kenjaku-hurt.wav';
import leaperHit from '@/assets/enemy-hits/leaper-hurt.wav';
import mahitoHit from '@/assets/enemy-hits/mahito-hurt.wav';
import redCollision from '@/assets/enemy-hits/red-collision.wav';
import sentryHit from '@/assets/enemy-hits/sentry-hurt.wav';
import shadeHit from '@/assets/enemy-hits/shade-hurt.wav';
import sukunaHit from '@/assets/enemy-hits/sukuna-hurt.wav';
import calamityVoice from '@/assets/battle-voices/calamity.wav';
import getoVoice from '@/assets/battle-voices/geto.wav';
import gojoEffortStrike1 from '@/assets/battle-voices/gojo-effort-strike-1.wav';
import gojoEffortStrike2 from '@/assets/battle-voices/gojo-effort-strike-2.wav';
import gojoEffortStrike3 from '@/assets/battle-voices/gojo-effort-strike-3.wav';
import gojoEffortBlue from '@/assets/battle-voices/gojo-effort-blue.wav';
import gojoEffortRed from '@/assets/battle-voices/gojo-effort-red.wav';
import gojoEffortPurple from '@/assets/battle-voices/gojo-effort-purple.wav';
import gojoEffortDomain from '@/assets/battle-voices/gojo-effort-domain.wav';
import gojoDomain from '@/assets/battle-voices/gojo-domain.wav';
import gojoPurple from '@/assets/battle-voices/gojo-purple.wav';
import hanamiVoice from '@/assets/battle-voices/hanami.wav';
import kenjakuVoice from '@/assets/battle-voices/kenjaku.wav';
import mahitoVoice from '@/assets/battle-voices/mahito.wav';
import megumiVoice from '@/assets/battle-voices/megumi.wav';
import sukunaVoice from '@/assets/battle-voices/sukuna.wav';
import sukunaFireVoice from '@/assets/battle-voices/sukuna-fire.wav';
import yutaVoice from '@/assets/battle-voices/yuta.wav';
import { BOSS_TECHNIQUE } from './boss-techniques';
import type { LimitlessSkill } from './limitless-origin';
import type { EnemyKind, TechniqueSoundCue } from './types';

export const effects = {
  blueFlight: { src: blueFlight, gap: 95 },
  blueGather: { src: blueGather, gap: 95 },
  blueLand: { src: blueLand, gap: 95 },
  purpleBlue: { src: purpleBlue, gap: 95 },
  purpleRed: { src: purpleRed, gap: 95 },
  purpleFusion: { src: purpleFusion, gap: 95 },
  purpleImpact: { src: purpleImpact, gap: 95 },
  purpleBurst: { src: purpleBurst, gap: 95 },
  domainCharge: { src: domainCharge, gap: 95 },

  air: { src: air, gap: 90 },
  blade: { src: blade, gap: 90 },
  charge: { src: charge, gap: 120 },
  energy: { src: energy, gap: 100 },
  blueRelease: { src: blueRelease, gap: 110 },
  redCharge: { src: redCharge, gap: 110 },
  redRelease: { src: redRelease, gap: 110 },
  purpleRelease: { src: purpleRelease, gap: 110 },
  domainRelease: { src: domainRelease, gap: 155 },
  redCollision: { src: redCollision, gap: 110 },
  guard: { src: guard, gap: 120 },
  heavy: { src: heavy, gap: 100 },
  light: { src: light, gap: 75 },
  pickup: { src: pickup, gap: 150 },
  warning: { src: warning, gap: 260 },
};
export type EffectCue = keyof typeof effects;

export const techniqueSounds = {
  'blue-flight': { effect: 'blueFlight', volume: 0.53, strength: 2 },
  'blue-gather': { effect: 'blueGather', volume: 0.48, strength: 2 },
  'blue-land': { effect: 'blueLand', volume: 0.37, strength: 1 },
  'purple-blue': { effect: 'purpleBlue', volume: 0.56, strength: 2 },
  'purple-red': { effect: 'purpleRed', volume: 0.62, strength: 2 },
  'purple-fusion': { effect: 'purpleFusion', volume: 0.68, strength: 2 },
  'purple-impact': { effect: 'purpleImpact', volume: 0.72, strength: 2 },
  'purple-burst': { effect: 'purpleBurst', volume: 0.84, strength: 3 },
  'domain-slash': { effect: 'blade', volume: 0.56, strength: 2 },
  'domain-finisher': { effect: 'heavy', volume: 0.88, strength: 3 },
} as const satisfies Record<TechniqueSoundCue, { effect: EffectCue; volume: number; strength: number }>;

export const enemyHits: Record<EnemyKind, string> = {
  crawler: crawlerHit,
  leaper: leaperHit,
  sentry: sentryHit,
  brute: bruteHit,
  shade: shadeHit,
  calamity: calamityHit,
  hanami: hanamiHit,
  mahito: mahitoHit,
  kenjaku: kenjakuHit,
  sukuna: sukunaHit,
};

export const voices = {
  gojoPurple,
  gojoDomain,
  gojoEffortStrike1,
  gojoEffortStrike2,
  gojoEffortStrike3,
  gojoEffortBlue,
  gojoEffortRed,
  gojoEffortPurple,
  gojoEffortDomain,
  megumi: megumiVoice,
  geto: getoVoice,
  yuta: yutaVoice,
  calamity: calamityVoice,
  hanami: hanamiVoice,
  mahito: mahitoVoice,
  kenjaku: kenjakuVoice,
  sukuna: sukunaVoice,
  sukunaFire: sukunaFireVoice,
};
export type VoiceCue = keyof typeof voices;

export const gojoNormalEfforts = ['gojoEffortStrike1', 'gojoEffortStrike2', 'gojoEffortStrike3'] as const satisfies readonly VoiceCue[];
export const gojoSkillEfforts = {
  'gojo-blue': 'gojoEffortBlue',
  'gojo-red': 'gojoEffortRed',
  'gojo-purple': 'gojoEffortPurple',
  'gojo-domain': 'gojoEffortDomain',
} as const satisfies Record<LimitlessSkill, VoiceCue>;

// Howler's HTML5 path rounds media duration up to a tenth of a second.
export const gojoEffortDurationMs = {
  gojoEffortStrike1: 147,
  gojoEffortStrike2: 210,
  gojoEffortStrike3: 281,
  gojoEffortBlue: 258,
  gojoEffortRed: 304,
  gojoEffortPurple: 150,
  gojoEffortDomain: 238,
} satisfies Record<(typeof gojoNormalEfforts)[number] | (typeof gojoSkillEfforts)[LimitlessSkill], number>;

export const heroLines: Partial<Record<string, VoiceCue>> = {
  'gojo-purple': 'gojoPurple',
  'gojo-domain': 'gojoDomain',
  'megumi-domain': 'megumi',
  'geto-uzumaki': 'geto',
  'yuta-speech': 'yuta',
  'yuta-domain': 'yuta',
};

export const limitlessReleaseSounds: Record<LimitlessSkill, { cue: EffectCue; volume: number }> = {
  'gojo-blue': { cue: 'blueRelease', volume: 0.58 },
  'gojo-red': { cue: 'redRelease', volume: 0.72 },
  'gojo-purple': { cue: 'purpleRelease', volume: 0.78 },
  'gojo-domain': { cue: 'domainRelease', volume: 0.63 },
};

export const bossLines: Partial<Record<number, VoiceCue>> = {
  [BOSS_TECHNIQUE.calamityBlast]: 'calamity',
  [BOSS_TECHNIQUE.hanamiFlower]: 'hanami',
  [BOSS_TECHNIQUE.mahitoDomain]: 'mahito',
  [BOSS_TECHNIQUE.kenjakuGravity]: 'kenjaku',
  [BOSS_TECHNIQUE.sukunaFire]: 'sukunaFire',
  [BOSS_TECHNIQUE.sukunaDomain]: 'sukuna',
  [BOSS_TECHNIQUE.sukunaGrid]: 'sukuna',
};
