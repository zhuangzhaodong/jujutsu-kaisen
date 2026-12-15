import {
  COMBO_DECAY_FACTOR,
  COMBO_DECAY_WINDOW_MS,
  HIT_FEEDBACK_TABLE,
  HITSTOP_TIME_SCALE,
  MAX_HITSTOP_MS,
  MAX_SHAKE_MS,
  resolveHitTier,
  type HitTier,
} from './hit-feel-config';
import { HitParticlePool } from './hit-particles';
import type { BattleHit, Enemy, Facing } from './types';

interface FlashState {
  remainingMs: number;
  durationMs: number;
  heavy: boolean;
}

interface DeformState {
  elapsedMs: number;
  durationMs: number;
  amount: number;
}

const DEG_TO_RAD = Math.PI / 180;

/** Smooth 1D Perlin-style value noise in [-1, 1] for organic camera shake without harsh teleport jumps. */
function smoothNoise(t: number, seed: number): number {
  const i = Math.floor(t);
  const f = t - i;
  const u = f * f * (3 - 2 * f);
  const hash = (n: number): number => {
    const v = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
    return (v - Math.floor(v)) * 2 - 1;
  };
  return hash(i) * (1 - u) + hash(i + 1) * u;
}

export class CombatFeedback {
  private readonly particles = new HitParticlePool();
  private readonly flashes = new Map<number, FlashState>();
  private readonly deforms = new Map<number, DeformState>();
  private lastSequence = 0;
  private lastNow = -1;
  private now = 0;

  // Hitstop state (real-time ms, unaffected by timeScale)
  private hitstopRemainingMs = 0;
  private slowRemainingMs = 0;
  private lastHitstopAt = -Infinity;
  private comboChain = 0;

  // Trauma camera shake state (additive only, never accumulated into base camera)
  private trauma = 0;
  private shakeElapsedMs = MAX_SHAKE_MS;
  private shakeMaxOffset = 16;
  private shakeMaxRollRad = 1.9 * DEG_TO_RAD;
  private shakeDecayRate = 2.2;
  private shakeDirection: Facing = 1;
  private shakeDirectionalPush = 0;
  private shakeSeed = 1;

  advance(nowMs: number): void {
    const deltaMs = this.lastNow < 0 ? 0 : Math.min(60, Math.max(0, nowMs - this.lastNow));
    this.lastNow = nowMs;
    this.now = nowMs;
    if (deltaMs <= 0) return;

    if (this.hitstopRemainingMs > 0) this.hitstopRemainingMs = Math.max(0, this.hitstopRemainingMs - deltaMs);
    else if (this.slowRemainingMs > 0) this.slowRemainingMs = Math.max(0, this.slowRemainingMs - deltaMs);

    if (this.trauma > 0) {
      this.shakeElapsedMs += deltaMs;
      this.trauma = Math.max(0, this.trauma - this.shakeDecayRate * (deltaMs / 1000));
      if (this.shakeElapsedMs >= MAX_SHAKE_MS) this.trauma = 0;
    }

    for (const [id, flash] of this.flashes) {
      flash.remainingMs -= deltaMs;
      if (flash.remainingMs <= 0) this.flashes.delete(id);
    }
    for (const [id, deform] of this.deforms) {
      deform.elapsedMs += deltaMs;
      if (deform.elapsedMs >= deform.durationMs) this.deforms.delete(id);
    }

    this.particles.step(deltaMs);
  }

  get timeScale(): number {
    if (this.hitstopRemainingMs > 0) return HITSTOP_TIME_SCALE;
    if (this.slowRemainingMs > 0) return 0.36;
    return 1;
  }

  receive(hits: readonly BattleHit[], reduced: boolean, mobileLite = false): BattleHit | undefined {
    let strongest: BattleHit | undefined;
    let strongestTier: HitTier = 'light';
    let strongestMs = -1;

    for (const hit of hits) {
      if (hit.sequence <= this.lastSequence) continue;
      this.lastSequence = hit.sequence;
      const tier = resolveHitTier(hit);
      const profile = HIT_FEEDBACK_TABLE[tier];

      // Channel 5: Pooled particles + shockwave + floating damage numbers (parallel on hit frame).
      this.particles.spawn(hit, profile, reduced, mobileLite);

      // Channel 3 & 4: Hit flash (50-100ms) + squash-and-stretch deformation (200-300ms).
      const actorId = hit.outgoing ? hit.targetId : -1;
      if (actorId !== undefined) {
        this.flashes.set(actorId, {
          remainingMs: profile.flashMs,
          durationMs: profile.flashMs,
          heavy: tier === 'heavy' || tier === 'ultimate',
        });
        this.deforms.set(actorId, {
          elapsedMs: 0,
          durationMs: profile.squashDurationMs,
          amount: reduced ? profile.squashAmount * 0.45 : profile.squashAmount,
        });
      }

      if (hit.periodic !== true && profile.hitstopMs > strongestMs) {
        strongest = hit;
        strongestTier = tier;
        strongestMs = profile.hitstopMs;
      }
    }

    if (strongest === undefined) return undefined;
    const profile = HIT_FEEDBACK_TABLE[strongestTier];

    // Channel 1: Real-time Hitstop (capped <= 120ms, x0.7 decay for rapid combo hits < 1000ms).
    const sinceLast = this.now - this.lastHitstopAt;
    this.comboChain = sinceLast < COMBO_DECAY_WINDOW_MS ? Math.min(4, this.comboChain + 1) : 0;
    if (sinceLast >= (mobileLite ? 130 : 95) || strongestTier === 'ultimate') {
      const decayed = profile.hitstopMs * COMBO_DECAY_FACTOR ** this.comboChain;
      const cap = mobileLite ? 82 : MAX_HITSTOP_MS;
      const duration = Math.min(cap, decayed * (reduced ? 0.55 : mobileLite ? 0.78 : 1));
      this.hitstopRemainingMs = Math.max(this.hitstopRemainingMs, duration);
      this.lastHitstopAt = this.now;
      if (!reduced && strongestTier === 'ultimate') this.slowRemainingMs = mobileLite ? 72 : 115;
    }

    // Channel 2: Trauma Camera Shake (<= 300ms, decay 1.5-3.0/s, smooth X/Y + roll <= 2deg + directional bias).
    if (!reduced) {
      const nextTrauma = Math.min(1, Math.sqrt(profile.shakeOffset / 16));
      if (nextTrauma >= this.trauma || this.shakeElapsedMs > 180) {
        this.trauma = Math.min(1, Math.max(this.trauma * 0.65 + nextTrauma * 0.65, nextTrauma));
        this.shakeElapsedMs = 0;
        this.shakeMaxOffset = Math.max(this.shakeMaxOffset * 0.5, profile.shakeOffset);
        this.shakeMaxRollRad = Math.min(2 * DEG_TO_RAD, profile.shakeRollDeg * DEG_TO_RAD);
        this.shakeDecayRate = profile.shakeDecayRate;
        this.shakeDirection = strongest.direction;
        this.shakeDirectionalPush = strongestTier === 'heavy' || strongestTier === 'ultimate' ? 0.34 : 0.1;
        this.shakeSeed = (this.shakeSeed * 1.618 + strongest.sequence) % 997;
      }
    }

    return strongest;
  }

  /** Additive camera offset [dx, dy, rollRad] — never accumulated into base camera pose. */
  get shake(): readonly [number, number, number] {
    if (this.trauma <= 0.005 || this.shakeElapsedMs >= MAX_SHAKE_MS) return [0, 0, 0];
    const power = this.trauma * this.trauma;
    const t = this.shakeElapsedMs * 0.042;
    const nx = smoothNoise(t, this.shakeSeed + 1.3);
    const ny = smoothNoise(t * 1.17, this.shakeSeed + 7.9);
    const nr = smoothNoise(t * 0.91, this.shakeSeed + 19.4);
    const kick = this.shakeElapsedMs < 95 ? (1 - this.shakeElapsedMs / 95) * this.shakeDirectionalPush : 0;
    const dx = power * this.shakeMaxOffset * (nx * 0.85 + this.shakeDirection * kick);
    const dy = power * this.shakeMaxOffset * ny * 0.72;
    const roll = power * this.shakeMaxRollRad * nr;
    return [dx, dy, roll];
  }

  flash(id: number): number {
    const state = this.flashes.get(id);
    if (state === undefined) return 0;
    return Math.max(0, Math.min(1, state.remainingMs / state.durationMs));
  }

  flashHeavy(id: number): boolean {
    return this.flashes.get(id)?.heavy === true;
  }

  /** Elastic squash-and-stretch deformation [scaleX, scaleY]: hit (1.2, 0.8) -> elastic overshoot -> (1, 1). */
  deform(id: number): readonly [number, number] {
    const state = this.deforms.get(id);
    if (state === undefined) return [1, 1];
    const t = Math.min(1, state.elapsedMs / state.durationMs);
    // Damped elastic cosine wave: starts at +1 (squash 1+amt, 1-amt), overshoots to stretch, settles to 0.
    const spring = Math.exp(-6.2 * t) * Math.cos(t * Math.PI * 2.8);
    const dx = state.amount * spring;
    return [1 + dx, 1 - dx];
  }

  draw(c: CanvasRenderingContext2D, enemies: readonly Enemy[] = [], mobileLite = false): void {
    this.particles.draw(c, enemies, mobileLite);
  }
}

export class ActorFlash {
  private buffer: HTMLCanvasElement | undefined;
  private blits = 0;

  beginFrame(): void {
    this.blits = 0;
  }

  draw(
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    opacity: number,
    sprite: (target: CanvasRenderingContext2D) => void,
    rim = false,
    mobileLite = false,
  ): void {
    if (opacity <= 0.025 || typeof document === 'undefined') return;
    // Skip expensive 320x290 offscreen silhouette blits on mobile or beyond 2/frame so AoE hits stay 60fps.
    if (mobileLite || this.blits >= 2) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = opacity * (rim ? 0.56 : 0.42);
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.ellipse(x, y - 54, rim ? 38 : 32, rim ? 56 : 48, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
      return;
    }
    this.blits++;
    if (this.buffer === undefined) {
      this.buffer = document.createElement('canvas');
      this.buffer.width = 320;
      this.buffer.height = 290;
    }
    const tile = this.buffer.getContext('2d');
    if (tile === null) return;
    const left = x - this.buffer.width / 2;
    const top = y - this.buffer.height + 55;
    tile.resetTransform();
    tile.clearRect(0, 0, this.buffer.width, this.buffer.height);
    tile.save();
    tile.translate(-left, -top);
    sprite(tile);
    tile.restore();
    tile.globalCompositeOperation = 'source-in';
    tile.fillStyle = '#ffffff';
    tile.fillRect(0, 0, this.buffer.width, this.buffer.height);
    tile.globalCompositeOperation = 'source-over';
    c.save();
    if (rim && opacity > 0.35) {
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = opacity * 0.38;
      c.drawImage(this.buffer, left - 2, top);
      c.drawImage(this.buffer, left + 2, top);
      c.globalCompositeOperation = 'source-over';
    }
    c.globalAlpha *= opacity;
    c.drawImage(this.buffer, left, top);
    c.restore();
  }
}
