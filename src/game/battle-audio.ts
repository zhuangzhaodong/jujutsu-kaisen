import { useEffect, useState } from 'react';
import { Howl, isMuted, onMuteChange } from '@/lib/audio';
import { BOSS_TECHNIQUE, isBossTechniqueSource } from './boss-techniques';
import {
  bossLines,
  effects,
  enemyHits,
  gojoEffortDurationMs,
  gojoNormalEfforts,
  gojoSkillEfforts,
  heroLines,
  limitlessReleaseSounds,
  techniqueSounds,
  voices,
  type EffectCue,
  type VoiceCue,
} from './battle-sounds';
import { HIT_FEEDBACK_TABLE, resolveHitMaterial, resolveHitTier } from './hit-feel-config';
import { HitSfxSynth } from './hit-sfx-synth';
import { isLimitlessSkill } from './limitless-origin';
import { isMobileDevice } from './perf-tier';
import { TYPHOON_FLASH_PROGRESS } from './typhoon-charge';
import type { BattleHit, BattleSoundEvent, BattleState, Enemy, EnemyKind, Pose } from './types';

type Lane = 'motion' | 'impact' | 'redContact' | 'technique' | 'techniqueDetail' | 'purpleBurst' | 'enemy' | 'item';
type Playing = { sound: Howl; id: number; startedPlaying: boolean };
type PlayingEffect = { clip: Playing; level: number; started: number; volume: number };
type PlayingReaction = { clip: Playing; started: number };
type EnemyContact = BattleHit & { targetId: number; targetKind: EnemyKind };
type VoiceOwner = { pose: Pose } | { enemyId: number } | { entrance: true };
type VoiceTrack = 'hero' | 'boss';
type PlayingVoice = { clip: Playing; owner: VoiceOwner; expires: number };
type EffectTrack = `${Lane}:${EffectCue}`;
const effectBank = new Map<EffectTrack, Howl>();
const voiceBank = new Map<VoiceCue, Howl>();
const reactionBank = new Map<EnemyKind, Howl[]>();
const pendingSounds = new Set<Howl>();
const activeHtml5 = new Set<Howl>();
const CORE_MOBILE_EFFECTS: readonly (readonly [Lane, EffectCue])[] = [
  ['impact', 'light'],
  ['impact', 'heavy'],
  ['motion', 'blade'],
  ['motion', 'air'],
  ['technique', 'energy'],
];
const magicLanes = ['technique', 'enemy'] as const;
const heroEffortPitch = { gojo: 1, megumi: 0.92, geto: 0.83, yuta: 1.14 } as const;
const heroEntranceVoices = { gojo: 'gojoDomain', megumi: 'megumi', geto: 'geto', yuta: 'yuta' } as const satisfies Record<string, VoiceCue>;
const bossEntranceVoices = {
  sukuna: 'sukuna',
  mahito: 'mahito',
  hanami: 'hanami',
  kenjaku: 'kenjaku',
  calamity: 'calamity',
} as const satisfies Record<string, VoiceCue>;
const effectLanes: Record<EffectCue, readonly Lane[]> = {
  blueFlight: ['techniqueDetail'],
  blueGather: ['techniqueDetail'],
  blueLand: ['techniqueDetail'],
  purpleBlue: ['techniqueDetail'],
  purpleRed: ['techniqueDetail'],
  purpleFusion: ['techniqueDetail'],
  purpleImpact: ['techniqueDetail'],
  purpleBurst: ['purpleBurst'],
  domainCharge: ['techniqueDetail'],

  air: ['motion', 'enemy'],
  blade: ['motion', 'enemy'],
  charge: ['technique', 'enemy'],
  energy: ['technique', 'enemy'],
  blueRelease: ['technique'],
  redCharge: ['technique'],
  redRelease: ['technique'],
  purpleRelease: ['technique'],
  domainRelease: ['technique'],
  redCollision: ['redContact'],
  guard: ['impact', 'technique'],
  heavy: ['impact'],
  light: ['impact', 'motion'],
  pickup: ['item'],
  warning: ['enemy'],
};
const frameMs = 1000 / 60;
const voiceLead = 55;
const reactionGap = 185;

function makeSound(src: string): Howl {
  return new Howl({ src: [src], format: ['wav'], volume: 1, pool: 1 });
}

function getEffectSound(key: EffectTrack, cue: EffectCue): Howl {
  let sound = effectBank.get(key);
  if (sound === undefined) {
    sound = makeSound(effects[cue].src);
    effectBank.set(key, sound);
  }
  return sound;
}

function getVoiceSound(cue: VoiceCue): Howl {
  let sound = voiceBank.get(cue);
  if (sound === undefined) {
    sound = makeSound(voices[cue]);
    voiceBank.set(cue, sound);
  }
  return sound;
}

function warmEnemyReactions(kind: EnemyKind, count: number): void {
  if (isMobileDevice()) return;
  const sounds = reactionBank.get(kind) ?? [];
  const cap = Math.min(count, 2);
  while (sounds.length < cap) sounds.push(makeSound(enemyHits[kind]));
  reactionBank.set(kind, sounds);
}

export function preloadBattleAudio(): void {
  if (effectBank.size > 0) return;
  if (isMobileDevice()) {
    // Only prewarm 5 core SFX on mobile to avoid opening 60+ HTML5 <audio> pipelines at once.
    for (const [lane, cue] of CORE_MOBILE_EFFECTS) {
      getEffectSound(`${lane}:${cue}`, cue);
    }
    return;
  }
  for (const cue of Object.keys(effects) as EffectCue[]) {
    for (const lane of effectLanes[cue]) getEffectSound(`${lane}:${cue}`, cue);
  }
  for (const cue of Object.keys(voices) as VoiceCue[]) getVoiceSound(cue);
  for (const kind of Object.keys(enemyHits) as EnemyKind[]) warmEnemyReactions(kind, isBossTechniqueSource(kind) ? 1 : 2);
}

const hitWeight = { light: 0, medium: 1, heavy: 2 } as const;
const reactionVolume = { light: 0.62, medium: 0.74, heavy: 0.86 } as const;

function pitchJitter(): number {
  return 0.92 + Math.random() * 0.16;
}

function hasEnemyContact(hit: BattleHit): hit is EnemyContact {
  return hit.outgoing && hit.targetId !== undefined && hit.targetKind !== undefined;
}

function clipIsActive(clip: Playing): boolean {
  return clip.startedPlaying ? clip.sound.playing(clip.id) : pendingSounds.has(clip.sound);
}

function canPlay(): boolean {
  return !document.hidden && !isMuted();
}

function startClip(
  sound: Howl,
  volume: number,
  time: number,
  tolerance: number,
  current: (clip: Playing) => boolean,
  ready: (clip: Playing) => void,
  dropped: (clip: Playing) => void,
  rate = 1,
  priority = false,
): Playing | undefined {
  if (pendingSounds.has(sound) || sound.playing()) return undefined;
  const mobile = isMobileDevice();
  if (mobile) {
    // Prune any stale entries and strictly cap concurrent HTML5 <audio> plays on mobile WebViews.
    for (const item of activeHtml5) {
      if (!pendingSounds.has(item) && !item.playing()) activeHtml5.delete(item);
    }
    const cap = priority ? 2 : 1;
    if (activeHtml5.size >= cap) return undefined;
  }
  // The HTML5 player locks volume and stop while play() is pending.
  sound.volume(volume);
  const id = sound.play();
  if (typeof id !== 'number') return undefined;
  // Never mutate playbackRate on mobile HTML5 <audio> — resampler re-init causes main-thread stalls.
  if (!mobile && rate !== 1) sound.rate(rate, id);
  pendingSounds.add(sound);
  activeHtml5.add(sound);
  const clip = { sound, id, startedPlaying: false };
  const releaseActive = () => {
    activeHtml5.delete(sound);
  };
  const callbacks: { failed: () => void; started: () => void } = {
    failed: () => {
      pendingSounds.delete(sound);
      activeHtml5.delete(sound);
      sound.off('play', callbacks.started, id);
      sound.off('end', releaseActive, id);
      sound.off('stop', releaseActive, id);
      dropped(clip);
    },
    started: () => {
      pendingSounds.delete(sound);
      sound.off('playerror', callbacks.failed, id);
      clip.startedPlaying = true;
      if (current(clip) && canPlay() && performance.now() - time <= tolerance) ready(clip);
      else {
        sound.stop(id);
        activeHtml5.delete(sound);
        dropped(clip);
      }
    },
  };
  sound.once('play', callbacks.started, id);
  sound.once('playerror', callbacks.failed, id);
  sound.once('end', releaseActive, id);
  sound.once('stop', releaseActive, id);
  return clip;
}

function stopClip(clip: Playing): void {
  activeHtml5.delete(clip.sound);
  if (clip.startedPlaying) clip.sound.stop(clip.id);
}

export class BattleAudio {
  private readonly tracks = new Map<Lane, PlayingEffect>();
  private readonly reactions = new Map<number, PlayingReaction>();
  private readonly lastEffects = new Map<EffectTrack, number>();
  private readonly voiceTracks = new Map<VoiceTrack, PlayingVoice>();
  private readonly hitSynth = new HitSfxSynth();
  private lastHitSequence = 0;
  private newestEnemy: number | undefined;
  private pendingEffort: Pose | undefined;
  private redSparkPose: Pose | undefined;

  unlock(): void {
    this.hitSynth.unlock();
  }

  dispose(): void {
    this.stop();
    this.hitSynth.dispose();
  }

  observe(state: BattleState, events: readonly BattleSoundEvent[], time: number): void {
    if (!canPlay()) {
      this.stop();
      return;
    }
    this.followVoices(state);
    if (state.phase === 'won' || (state.endless?.choices.length ?? 0) > 0) {
      this.stopCombat();
      return;
    }
    for (const event of events) this.event(event, state, time);
    const { pose } = state.player;
    if (
      state.phase !== 'lost' &&
      pose?.skill?.id === 'gojo-red' &&
      pose !== this.redSparkPose &&
      pose.frame === Math.round(pose.startup * TYPHOON_FLASH_PROGRESS)
    ) {
      this.redSparkPose = pose;
      this.effect('redCharge', 'technique', 0.42, 2, time);
    }
    this.playHeroEffort(state, time);
    this.prepareReactions(state.enemies);
    this.contacts(state, time);
  }

  playUpgrade(time: number): void {
    if (canPlay()) this.effect('pickup', 'item', 0.49, 3, time);
  }

  stopCombat(): void {
    this.pendingEffort = undefined;
    for (const track of this.voiceTracks.keys()) this.clearVoice(track);
    for (const lane of this.tracks.keys()) if (lane !== 'item') this.stopEffect(lane);
    for (const { clip } of this.reactions.values()) stopClip(clip);
    this.reactions.clear();
  }

  stop(): void {
    this.stopCombat();
    this.stopEffect('item');
  }

  private event(event: BattleSoundEvent, state: BattleState, time: number): void {
    switch (event.kind) {
      case 'cast': {
        const { pose } = event;
        const skill = pose.skill;
        if (skill === undefined || state.player.pose !== pose || state.phase === 'lost') return;
        if (skill.kind === 'dash') this.effect('air', 'motion', 0.2, 2, time);
        if (skill.id === 'gojo-domain') this.effect('domainCharge', 'techniqueDetail', 0.44, 2, time);
        else if (pose.startup >= 20 && !isLimitlessSkill(skill.id)) this.effect('charge', 'technique', 0.31, 1, time);
        if (skill.id !== 'gojo-domain' && skill.id !== 'gojo-purple') this.heroVoice(pose, state.frame, time);
        return;
      }
      case 'voice':
        if (state.player.pose === event.pose && state.phase !== 'lost') this.heroVoice(event.pose, state.frame, time);
        return;
      case 'release': {
        const { pose } = event;
        const skill = pose.skill;
        // All 4 heroes emit crisp vocal efforts on normal combos; Gojo also has limitless effort lines.
        if (skill === undefined || state.config.heroId === 'gojo') this.pendingEffort = pose;
        if (skill === undefined) {
          // Whiff swing audio sits 6-10 dB below layered hit impact SFX.
          const cue = state.config.heroId === 'yuta' ? 'blade' : 'air';
          this.effect(cue, 'motion', 0.2, 1, time, pitchJitter());
        } else if (isLimitlessSkill(skill.id)) {
          const { cue, volume } = limitlessReleaseSounds[skill.id];
          this.effect(cue, 'technique', volume, 3, time);
        } else if (skill.id === 'yuta-domain') {
          // Wild Sword-Tempest unleashes roaring gale blast + razor katana cleave!
          this.effect('redRelease', 'technique', 0.72, 3, time);
          this.effect('blade', 'motion', 0.54, 3, time, pitchJitter());
        } else if (skill.kind === 'sweep' || skill.kind === 'dash') {
          this.effect('blade', 'motion', 0.44, 3, time, pitchJitter());
        } else if (skill.kind === 'heal') {
          this.effect('pickup', 'item', 0.36, 1, time);
        } else {
          const strong = skill.kind === 'beam' || event.pose.action === 'skill4';
          this.effect(skill.kind === 'guard' ? 'guard' : 'energy', 'technique', strong ? 0.5 : 0.36, strong ? 3 : 2, time);
        }
        return;
      }
      case 'technique': {
        const { effect, volume, strength } = techniqueSounds[event.cue];
        const lane: Lane =
          event.cue === 'purple-burst'
            ? 'purpleBurst'
            : event.cue === 'domain-slash'
              ? 'motion'
              : event.cue === 'domain-finisher'
                ? 'impact'
                : 'techniqueDetail';
        if (state.phase !== 'lost') this.effect(effect, lane, volume, strength, time);
        return;
      }
      case 'entrance': {
        if (state.phase === 'lost') return;
        const cue: VoiceCue | undefined =
          event.side === 'hero'
            ? (heroEntranceVoices as Partial<Record<string, VoiceCue>>)[event.actorId]
            : (bossEntranceVoices as Partial<Record<string, VoiceCue>>)[event.actorId];
        if (cue !== undefined) {
          this.speak(cue, { entrance: true }, state.frame + 135, state.frame, time, {
            track: event.side,
            volume: event.side === 'boss' ? 0.86 : 0.78,
            durationMs: 240,
          });
        }
        return;
      }
      case 'bossTaunt': {
        if (state.phase === 'lost' || this.voiceTracks.has('boss')) return;
        const cue: VoiceCue | undefined = (bossEntranceVoices as Partial<Record<string, VoiceCue>>)[event.bossId];
        if (cue !== undefined) {
          this.speak(cue, { entrance: true }, state.frame + 96, state.frame, time, {
            track: 'boss',
            volume: 0.82,
            durationMs: 240,
          });
        }
        return;
      }
      case 'enemyWarning': {
        const technique = event.technique;
        if (technique === undefined) return;
        this.effect('warning', 'enemy', 0.35, 2, time);
        const cue = bossLines[technique];
        if (cue === undefined || state.bossCue?.enemyId !== event.enemyId || state.bossCue.frame !== state.frame) return;
        const enemy = state.enemies.find((unit) => unit.id === event.enemyId);
        if (enemy?.pose === 'warn') this.speak(cue, { enemyId: enemy.id }, state.frame + event.warningFrames, state.frame, time);
        return;
      }
      case 'enemyRelease': {
        const id = event.technique;
        if (id === undefined) {
          this.effect(event.enemy === 'sentry' ? 'charge' : 'air', 'enemy', 0.22, 1, time);
        } else {
          const slash =
            id === BOSS_TECHNIQUE.sukunaDismantle ||
            id === BOSS_TECHNIQUE.sukunaCleave ||
            id === BOSS_TECHNIQUE.sukunaGrid ||
            id === BOSS_TECHNIQUE.mahitoMorph;
          this.effect(slash ? 'blade' : 'energy', 'enemy', 0.49, 3, time);
        }
        return;
      }
      case 'guard':
        this.effect('guard', 'impact', 0.46, 3, time);
        return;
      case 'bossDodge':
        this.effect('air', 'motion', 0.56, 2, time);
        return;
      case 'landing':
        this.effect('light', 'motion', 0.19, 1, time);
        return;
      case 'bossPhase':
        this.effect('charge', 'enemy', 0.35, 1, time);
        return;
      case 'reward':
      case 'gate':
        this.effect('pickup', 'item', 0.35, 1, time);
        return;
    }
  }

  private prepareReactions(enemies: readonly Enemy[]): void {
    if (isMobileDevice()) return;
    const newest = enemies.at(-1)?.id;
    if (newest === this.newestEnemy) return;
    this.newestEnemy = newest;
    const counts = new Map<EnemyKind, number>();
    for (const { kind } of enemies) counts.set(kind, (counts.get(kind) ?? 0) + 1);
    for (const [kind, count] of counts) warmEnemyReactions(kind, count);
  }

  private contacts(state: BattleState, time: number): void {
    let playing = 0;
    for (const [target, track] of this.reactions) {
      if (clipIsActive(track.clip)) playing++;
      else if (time - track.started >= reactionGap) this.reactions.delete(target);
    }
    const hits = state.hits ?? [];
    if (hits.length === 0) return;
    const targets = new Map<number, EnemyContact>();
    let incoming = false;
    let red = false;
    let strongestNew: BattleHit | undefined;
    for (const hit of hits) {
      if (hit.amount <= 0) continue;
      if (hit.sequence > this.lastHitSequence) {
        this.lastHitSequence = hit.sequence;
        if (strongestNew === undefined || hitWeight[hit.power] > hitWeight[strongestNew.power] || hit.ultimate === true) {
          strongestNew = hit;
        }
      }
      red ||= hit.outgoing && hit.skillId === 'gojo-red';
      if (hasEnemyContact(hit)) {
        if (this.reactions.has(hit.targetId)) continue;
        const previous = targets.get(hit.targetId);
        if (previous === undefined || hitWeight[hit.power] > hitWeight[previous.power]) targets.set(hit.targetId, hit);
      } else if (!hit.outgoing) incoming = true;
    }
    // Parallel 3-band layered impact SFX (60-120Hz low+compressor, 2-4kHz mid, >8kHz high) synchronized on hit frame!
    const mobile = isMobileDevice();
    if (strongestNew !== undefined) {
      const tier = resolveHitTier(strongestNew);
      const material = resolveHitMaterial(strongestNew);
      const synthPlayed = this.hitSynth.trigger(tier, material, HIT_FEEDBACK_TABLE[tier], time);
      // On mobile, let zero-latency WebAudio HitSfxSynth carry regular hit impacts without choking HTML5 <audio>.
      if ((!mobile || !synthPlayed) && strongestNew.outgoing && strongestNew.periodic !== true) {
        const isHeavy = tier === 'heavy' || tier === 'ultimate';
        const isNormal = strongestNew.source === 'normal';
        if (isNormal && strongestNew.heroId === 'yuta') {
          // Crisp katana blade impact + metallic cut resonance on sword hits.
          this.effect('blade', 'motion', isHeavy ? 0.58 : 0.46, 3, time, 1.04 + Math.random() * 0.14);
          this.effect(isHeavy ? 'heavy' : 'light', 'impact', isHeavy ? 0.68 : 0.52, isHeavy ? 3 : 2, time, pitchJitter());
        } else {
          // Solid punch/fist impact thud on martial normal hits and techniques.
          this.effect(isHeavy ? 'heavy' : 'light', 'impact', isHeavy ? 0.74 : isNormal ? 0.58 : 0.48, isHeavy ? 3 : 2, time, pitchJitter());
        }
      }
    }
    // A projectile can hit several actors on one step but has only one collision sound.
    if (incoming) this.effect('heavy', 'impact', 0.64, 3, time, pitchJitter());
    if (red && state.effects.some((fx) => fx.skillId === 'gojo-red' && fx.waveContact?.progress === 0))
      this.effect('redCollision', 'redContact', 0.62, 3, time, pitchJitter());
    if (mobile) return;
    const headroom = Math.min(1, 2.4 / Math.max(1, playing + targets.size));
    for (const hit of targets.values()) this.playReaction(hit, reactionVolume[hit.power] * headroom, time);
  }

  private playReaction(hit: EnemyContact, volume: number, time: number): void {
    const target = hit.targetId;
    const sound = reactionBank.get(hit.targetKind)?.find((clip) => clip.state() === 'loaded' && !pendingSounds.has(clip) && !clip.playing());
    if (sound === undefined) return;
    const clip = startClip(
      sound,
      volume,
      time,
      105,
      ({ id }) => this.reactions.get(target)?.clip.id === id,
      () => undefined,
      ({ id }) => {
        if (this.reactions.get(target)?.clip.id === id) this.reactions.delete(target);
      },
      pitchJitter(),
    );
    if (clip !== undefined) this.reactions.set(target, { clip, started: time });
  }

  private heroVoice(pose: Pose, frame: number, time: number): void {
    const id = pose.skill?.id;
    if (id === undefined || (id === 'gojo-purple' && pose.linked === true)) return;
    const cue = heroLines[id];
    if (cue !== undefined) this.speak(cue, { pose }, frame + pose.startup + pose.active - pose.frame, frame, time);
  }

  private playHeroEffort(state: BattleState, time: number): void {
    const pose = this.pendingEffort;
    if (pose === undefined) return;
    if (state.player.pose !== pose || state.phase === 'lost' || pose.frame > pose.startup + pose.active) {
      this.pendingEffort = undefined;
      return;
    }
    // Let a named skill line or entrance line finish uninterrupted.
    if (this.voiceTracks.has('hero')) return;
    this.pendingEffort = undefined;
    const id = pose.skill?.id;
    const cue = id === undefined ? (gojoNormalEfforts[(pose.combo ?? 1) - 1] ?? gojoNormalEfforts[0]) : isLimitlessSkill(id) ? gojoSkillEfforts[id] : undefined;
    if (cue === undefined) return;
    const basePitch = id === undefined ? heroEffortPitch[state.config.heroId] : 1;
    const rate = basePitch * (0.96 + Math.random() * 0.08);
    const frame = state.frame;
    this.speak(cue, { pose }, frame + pose.startup + pose.active + pose.recovery - pose.frame, frame, time, {
      volume: id === undefined ? 0.7 : 0.81,
      durationMs: Math.round(gojoEffortDurationMs[cue] / Math.max(0.75, basePitch)),
      rate,
    });
  }

  private speak(
    cue: VoiceCue,
    owner: VoiceOwner,
    expires: number,
    frame: number,
    time: number,
    options?: { track?: VoiceTrack; volume?: number; durationMs?: number; rate?: number },
  ): void {
    const track: VoiceTrack = options?.track ?? ('pose' in owner ? 'hero' : 'boss');
    const sound = getVoiceSound(cue);
    if (sound.state() !== 'loaded') return;
    const duration = options?.durationMs ?? sound.duration() * 1000;
    if (duration <= 0 || duration + voiceLead > (expires - frame) * frameMs) return;
    this.clearVoice(track);
    const clip = startClip(
      sound,
      options?.volume ?? (track === 'boss' ? 0.91 : cue === 'gojoDomain' ? 0.83 : 0.76),
      time,
      voiceLead,
      (candidate) => this.voiceTracks.get(track)?.clip === candidate,
      () => {
        this.updateDuck();
      },
      (candidate) => {
        if (this.voiceTracks.get(track)?.clip === candidate) this.clearVoice(track);
      },
      options?.rate ?? 1,
      true,
    );
    if (clip === undefined) return;
    this.voiceTracks.set(track, { clip, owner, expires });
    this.updateDuck();
  }

  private followVoices(state: BattleState): void {
    for (const [track, voice] of this.voiceTracks) {
      const { owner } = voice;
      const ongoing =
        'entrance' in owner
          ? state.frame < voice.expires
          : 'pose' in owner
            ? state.player.pose === owner.pose
            : state.enemies.some((enemy) => enemy.id === owner.enemyId && enemy.hp > 0 && enemy.pose === 'warn');
      if (!ongoing || state.frame >= voice.expires || state.phase === 'lost' || !clipIsActive(voice.clip)) this.clearVoice(track);
    }
  }

  private clearVoice(track: VoiceTrack): void {
    const voice = this.voiceTracks.get(track);
    if (voice === undefined) return;
    this.voiceTracks.delete(track);
    stopClip(voice.clip);
    this.updateDuck();
  }

  private updateDuck(): void {
    const active = this.voiceTracks.size > 0;
    for (const lane of magicLanes) {
      const track = this.tracks.get(lane);
      const clip = track?.clip;
      if (track !== undefined && clip?.startedPlaying === true && clip.sound.playing(clip.id)) clip.sound.volume(track.volume * (active ? 0.58 : 1), clip.id);
    }
  }

  private effect(cue: EffectCue, lane: Lane, volume: number, level: number, time: number, rate = 1): void {
    const key: EffectTrack = `${lane}:${cue}`;
    const sound = getEffectSound(key, cue);
    if (sound.state() !== 'loaded' || pendingSounds.has(sound)) return;
    const mobile = isMobileDevice();
    const minGap = mobile ? Math.max(effects[cue].gap, 145) : effects[cue].gap;
    const prior = this.tracks.get(lane);
    if ((prior?.level ?? 0) >= level && time - (this.lastEffects.get(key) ?? -Infinity) < minGap) return;
    if (prior !== undefined && prior.clip.sound.playing(prior.clip.id)) {
      if (mobile && prior.level >= level) return;
      if (prior.level > level || (prior.level === level && time - prior.started < 90)) return;
    }
    this.stopEffect(lane);
    const magic = lane === 'technique' || lane === 'enemy';
    const gain = () => (this.voiceTracks.size > 0 && magic ? volume * 0.58 : volume);
    const clip = startClip(
      sound,
      gain(),
      time,
      110,
      ({ id }) => this.tracks.get(lane)?.clip.id === id,
      ({ id }) => sound.volume(gain(), id),
      ({ id }) => {
        if (this.tracks.get(lane)?.clip.id === id) this.tracks.delete(lane);
      },
      rate,
      level >= 3 && lane === 'technique',
    );
    if (clip === undefined) return;
    this.lastEffects.set(key, time);
    this.tracks.set(lane, { clip, level, started: time, volume });
  }

  private stopEffect(lane: Lane): void {
    const track = this.tracks.get(lane);
    if (track === undefined) return;
    this.tracks.delete(lane);
    stopClip(track.clip);
  }
}

export function useBattleAudio(enabled: boolean): BattleAudio {
  const [audio] = useState(() => new BattleAudio());
  useEffect(() => {
    return () => {
      audio.dispose();
    };
  }, [audio]);
  useEffect(() => {
    if (!enabled) return;
    preloadBattleAudio();
    const unlock = () => {
      audio.unlock();
    };
    const stop = () => {
      audio.stop();
    };
    const hidden = () => {
      if (document.hidden) stop();
    };
    const unsubscribe = onMuteChange((muted) => {
      if (muted) stop();
    });
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    window.addEventListener('blur', stop);
    document.addEventListener('visibilitychange', hidden);
    return () => {
      unsubscribe();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('blur', stop);
      document.removeEventListener('visibilitychange', hidden);
      stop();
    };
  }, [audio, enabled]);
  return audio;
}
