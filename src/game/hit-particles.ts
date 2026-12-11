import { drawLimitlessContact } from './limitless-effects';
import { isLimitlessSkill, type LimitlessSkill } from './limitless-origin';
import { drawCrossStarburst, drawShockRing3D } from './limitless-sakuga';
import { hitColorFor, resolveHitMaterial, type HitFeedbackProfile, type HitMaterial } from './hit-feel-config';
import { shard } from './technique-brush';
import type { BattleHit, Enemy, Facing } from './types';

interface PooledSpark {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  ageMs: number;
  lifeMs: number;
  color: string;
  material: HitMaterial;
}

interface PooledShockwave {
  active: boolean;
  x: number;
  y: number;
  ageMs: number;
  lifeMs: number;
  size: number;
  color: string;
  direction: Facing;
  reduced: boolean;
  normal: boolean;
  yutaNormal: boolean;
  material: HitMaterial;
  limitless: LimitlessSkill | undefined;
  targetId: number | undefined;
}

interface PooledDamageNumber {
  active: boolean;
  x: number;
  y: number;
  driftX: number;
  ageMs: number;
  lifeMs: number;
  amount: number;
  color: string;
  heavy: boolean;
  crit: boolean;
  size: number;
}

const SPARK_POOL_SIZE = 240;
const SHOCK_POOL_SIZE = 24;
const NUMBER_POOL_SIZE = 36;
const GRAVITY_PX_S2 = 520;

function drawEdgeImpact(c: CanvasRenderingContext2D, s: PooledShockwave, ageMs: number): void {
  const frac = ageMs / 82;
  if (frac >= 1) return;
  const peak = (1 - frac) ** 2;
  c.save();
  c.translate(s.x, s.y);
  c.scale(s.direction * s.size, s.size);
  if (s.reduced) {
    c.globalAlpha = peak * 0.72;
    shard(c, 0, 0, 18, -3, 0.85, s.normal && !s.yutaNormal ? '#c4cbd8' : '#fff5ff');
  } else if (s.normal) {
    const spread = 1 + frac * 0.86;
    c.globalAlpha = peak * (s.yutaNormal ? 0.92 : 0.85);
    if (s.yutaNormal) {
      shard(c, -2, 2, 62 * spread, -12 * spread, 0.34, '#0c101c');
      shard(c, 0, 0, 58 * spread, -11 * spread, 0.2, '#ffffff');
      shard(c, 2, -2, 34 * spread, 16 * spread, 0.16, '#dbe7f8');
    } else {
      shard(c, -2, 3, 56 * spread, -12 * spread, 0.56, '#07090f');
      shard(c, -2, 2, 44 * spread, -9 * spread, 0.3, s.color);
      shard(c, 0, 0, 36 * spread, -7 * spread, 0.2, '#f0f5ff');
      shard(c, 2, -1, 24 * spread, 18 * spread, 0.18, s.color);
    }
    if (s.size >= 1.05) {
      drawCrossStarburst(c, 0, 0, 44 * spread, 28 * spread, 4.5 * peak, s.color, '#ffffff', s.direction * 0.22, peak * 0.88, false);
    }
  } else {
    const spread = 1 + frac * 0.92;
    c.globalAlpha = peak * 0.94;
    shard(c, -1, 2, 58 * spread, -14 * spread, 0.78, '#0c0a18');
    shard(c, -3, 3, 46 * spread, -11 * spread, 0.36, s.color);
    shard(c, 0, 0, 44 * spread, -10 * spread, 0.24, '#ffffff');
    if (s.material === 'blade' || s.material === 'lightning') {
      drawCrossStarburst(c, 0, 0, 38 * spread, 24 * spread, 4.5 * peak, s.color, '#ffffff', s.direction * 0.2, peak * 0.9, false);
    } else {
      shard(c, 2, -1, 22 * spread, -30 * spread, 0.24, '#f2eaff');
      shard(c, -2, 1, 21 * spread, 24 * spread, 0.2, s.color);
    }
  }
  c.restore();
}

/**
 * Zero-allocation pre-allocated object pools for directional hit sparks,
 * expanding impact shockwave sprites, and batch-rendered floating damage numbers.
 */
export class HitParticlePool {
  private readonly sparks: PooledSpark[] = Array.from({ length: SPARK_POOL_SIZE }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 0,
    ageMs: 0,
    lifeMs: 0,
    color: '',
    material: 'blade',
  }));
  private readonly shocks: PooledShockwave[] = Array.from({ length: SHOCK_POOL_SIZE }, () => ({
    active: false,
    x: 0,
    y: 0,
    ageMs: 0,
    lifeMs: 0,
    size: 1,
    color: '',
    direction: 1,
    reduced: false,
    normal: false,
    yutaNormal: false,
    material: 'blade',
    limitless: undefined,
    targetId: undefined,
  }));
  private readonly numbers: PooledDamageNumber[] = Array.from({ length: NUMBER_POOL_SIZE }, () => ({
    active: false,
    x: 0,
    y: 0,
    driftX: 0,
    ageMs: 0,
    lifeMs: 0,
    amount: 0,
    color: '',
    heavy: false,
    crit: false,
    size: 1,
  }));
  private sparkCursor = 0;
  private shockCursor = 0;
  private numberCursor = 0;
  private activeSparks = 0;

  spawn(hit: BattleHit, profile: HitFeedbackProfile, reduced: boolean): void {
    const color = hitColorFor(hit);
    const material = resolveHitMaterial(hit);
    const isNormal = hit.source === 'normal' && hit.crit !== true;
    const isYutaNormal = isNormal && hit.heroId === 'yuta';
    const shock = this.shocks[this.shockCursor];
    this.shockCursor = (this.shockCursor + 1) % SHOCK_POOL_SIZE;
    if (shock !== undefined) {
      shock.active = true;
      shock.x = hit.x;
      shock.y = hit.y;
      shock.ageMs = 0;
      shock.lifeMs = hit.skillId === 'gojo-red' ? 255 : isNormal ? 175 : 190;
      shock.size = isNormal ? profile.size * 1.12 : profile.size;
      shock.color = color;
      shock.direction = hit.direction;
      shock.reduced = reduced;
      shock.normal = isNormal;
      shock.yutaNormal = isYutaNormal;
      shock.material = material;
      shock.limitless = hit.periodic !== true && isLimitlessSkill(hit.skillId) ? hit.skillId : undefined;
      shock.targetId = hit.targetId;
    }

    const num = this.numbers[this.numberCursor];
    this.numberCursor = (this.numberCursor + 1) % NUMBER_POOL_SIZE;
    if (num !== undefined) {
      num.active = true;
      num.x = hit.x + (Math.random() * 2 - 1) * 10;
      num.y = hit.y - 10;
      num.driftX = hit.direction * (3 + Math.random() * 6);
      num.ageMs = 0;
      num.lifeMs = hit.power === 'heavy' || hit.crit === true ? 560 : 460;
      num.amount = hit.amount;
      num.color = isNormal && !isYutaNormal ? '#dfe4ee' : color;
      num.heavy = hit.power === 'heavy' || hit.ultimate === true;
      num.crit = hit.crit === true;
      num.size = profile.size;
    }

    const scaled = isNormal ? Math.max(12, Math.round(profile.particleCount * 0.9)) : profile.particleCount;
    const baseCount = reduced ? Math.max(6, Math.round(scaled * 0.35)) : hit.periodic === true ? 10 : scaled;
    const count = this.activeSparks > 130 ? Math.max(6, Math.round(baseCount * 0.5)) : baseCount;
    const coneHalf = material === 'blade' ? 0.85 : material === 'heavy' ? 1.35 : 1.1;
    for (let i = 0; i < count; i++) {
      const spark = this.sparks[this.sparkCursor];
      this.sparkCursor = (this.sparkCursor + 1) % SPARK_POOL_SIZE;
      if (spark === undefined) continue;
      const spread = (Math.random() * 2 - 1) * coneHalf;
      const speed = (95 + Math.random() * 310) * profile.size;
      if (!spark.active) this.activeSparks++;
      spark.active = true;
      spark.x = hit.x + (Math.random() - 0.5) * 6;
      spark.y = hit.y + (Math.random() - 0.5) * 8;
      spark.vx = Math.cos(spread) * speed * hit.direction;
      spark.vy = Math.sin(spread) * speed - (65 + Math.random() * 55);
      spark.size = material === 'heavy' ? 2.1 + Math.random() * 3.4 : isNormal ? 1.4 + Math.random() * 2.2 : 1.3 + Math.random() * 2.5;
      spark.ageMs = 0;
      spark.lifeMs = isNormal ? 190 + Math.random() * 230 : 200 + Math.random() * 300;
      spark.material = material;
      spark.color = isNormal
        ? isYutaNormal
          ? i % 2 === 0
            ? '#ffffff'
            : '#c6d2e2'
          : i % 3 === 0
            ? '#dce4f0'
            : '#141720'
        : i % 3 === 0
          ? '#ffffff'
          : i % 5 === 0 && material === 'cursed'
            ? '#140c24'
            : color;
    }
  }

  step(deltaMs: number): void {
    const dt = deltaMs / 1000;
    for (const spark of this.sparks) {
      if (!spark.active) continue;
      spark.ageMs += deltaMs;
      if (spark.ageMs >= spark.lifeMs) {
        spark.active = false;
        this.activeSparks = Math.max(0, this.activeSparks - 1);
        continue;
      }
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      spark.vy += GRAVITY_PX_S2 * dt;
      spark.vx *= 1 - Math.min(0.18, dt * 1.6);
    }
    for (const shock of this.shocks) {
      if (!shock.active) continue;
      shock.ageMs += deltaMs;
      if (shock.ageMs >= shock.lifeMs) shock.active = false;
    }
    for (const num of this.numbers) {
      if (!num.active) continue;
      num.ageMs += deltaMs;
      if (num.ageMs >= num.lifeMs) num.active = false;
    }
  }

  draw(c: CanvasRenderingContext2D, enemies: readonly Enemy[]): void {
    c.save();
    for (const spark of this.sparks) {
      if (!spark.active) continue;
      const rem = 1 - spark.ageMs / spark.lifeMs;
      const sz = spark.size * (0.35 + rem * 0.65);
      c.globalAlpha = rem ** 1.4;
      c.fillStyle = spark.color;
      if (spark.material === 'heavy') {
        c.fillRect(spark.x - sz * 0.5, spark.y - sz * 0.5, sz * 1.15, sz * 0.9);
      } else {
        const tailScale = spark.material === 'blade' || spark.material === 'lightning' ? 0.032 : 0.022;
        c.beginPath();
        c.moveTo(spark.x + spark.vx * tailScale * rem, spark.y + spark.vy * tailScale * rem);
        c.lineTo(spark.x - sz * 0.4, spark.y + sz);
        c.lineTo(spark.x + sz * 0.4, spark.y - sz);
        c.closePath();
        c.fill();
      }
    }

    for (const shock of this.shocks) {
      if (!shock.active) continue;
      if (shock.limitless !== undefined) {
        drawLimitlessContact(c, shock.limitless, shock.x, shock.y, shock.ageMs, shock.size, shock.direction, shock.reduced, shock.targetId, enemies);
      } else {
        drawEdgeImpact(c, shock, shock.ageMs);
        const ringFrac = shock.ageMs / 165;
        if (ringFrac < 1) {
          const r = (10 + 48 * (1 - (1 - ringFrac) ** 2.2)) * shock.size;
          const alpha = (1 - ringFrac) ** 1.85 * (shock.reduced ? 0.62 : 0.92);
          drawShockRing3D(c, shock.x, shock.y, r * 0.72, r, shock.direction * 0.36, shock.color, '#ffffff', 2.8 * (1 - ringFrac) + 0.6, alpha);
        }
      }
    }

    // Batch-render pooled floating damage numbers (shared align/stroke setup).
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.strokeStyle = '#120d1c';
    c.lineWidth = 3.2;
    for (const num of this.numbers) {
      if (!num.active) continue;
      const t = num.ageMs / num.lifeMs;
      const easeUp = 1 - (1 - Math.min(1, t * 1.35)) ** 2.4;
      const x = num.x + num.driftX * t;
      const y = num.y - 30 * easeUp;
      // Scale punch: heavy/crit pops 1.3 -> 1.0 cleanly in first 120ms!
      const punch = num.heavy || num.crit ? 1 + 0.32 * Math.max(0, 1 - num.ageMs / 120) ** 2 : 1 + 0.14 * Math.max(0, 1 - num.ageMs / 90);
      const px = Math.round((num.crit ? 19 : num.heavy ? 18 : 15) * Math.min(1.22, num.size) * punch);
      c.globalAlpha = Math.min(1, (1 - t) * 2.5);
      c.font = `900 ${String(px)}px system-ui,sans-serif`;
      const text = num.crit ? `${String(num.amount)}!` : String(num.amount);
      c.strokeText(text, x, y);
      c.fillStyle = num.color;
      c.fillText(text, x, y);
    }
    c.restore();
  }
}
