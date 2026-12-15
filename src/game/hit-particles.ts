import { drawLimitlessContact } from './limitless-effects';
import { isLimitlessSkill, type LimitlessSkill } from './limitless-origin';
import { drawCrossStarburst, drawShockRing3D } from './limitless-sakuga';
import { hitColorFor, resolveHitMaterial, type HitFeedbackProfile, type HitMaterial } from './hit-feel-config';
import { shard } from './technique-brush';
import type { BattleHit, Enemy, Facing, HeroId } from './types';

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
  heroId: HeroId | undefined;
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

function drawHeroNormalImpact(c: CanvasRenderingContext2D, s: PooledShockwave, frac: number, peak: number): void {
  const spread = 1 + frac * 0.78;
  const hero = s.heroId ?? 'gojo';

  if (hero === 'yuta') {
    // 乙骨忧太：缓褪纯白冰银居合刀闪 + 淡桃粉过咒残光（无圆圈）
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = peak * 0.72;
    const bloom = c.createRadialGradient(0, 0, 1, 0, 0, 32 * spread);
    bloom.addColorStop(0, '#ffffff');
    bloom.addColorStop(0.45, '#ffadd888');
    bloom.addColorStop(1, '#ff7ec400');
    c.fillStyle = bloom;
    c.beginPath();
    c.arc(0, 0, 32 * spread, 0, Math.PI * 2);
    c.fill();
    c.restore();

    c.globalAlpha = peak * 0.96;
    shard(c, -28 * spread, 16 * spread, 80 * spread, -36 * spread, 0.24, '#140a1ed8');
    shard(c, -26 * spread, 15 * spread, 76 * spread, -34 * spread, 0.14, '#ffffff');
    shard(c, -12 * spread, -14 * spread, 42 * spread, 30 * spread, 0.13, '#ffb0d8');
    drawCrossStarburst(c, 0, 0, 50 * spread, 18 * spread, 4.4 * peak, '#ff98cc', '#ffffff', -0.42, peak * 0.9, false);
    return;
  }

  if (hero === 'megumi') {
    // 伏黑惠：浓墨黑影撕裂 + 冷碧银墨飞溅（鲜明水墨影绘风，无圆圈）
    c.globalAlpha = peak * 0.95;
    shard(c, -18 * spread, 12 * spread, 64 * spread, -22 * spread, 0.42, '#06080ff0');
    shard(c, -10 * spread, -10 * spread, 48 * spread, 24 * spread, 0.34, '#0c121ee8');
    shard(c, -14 * spread, 9 * spread, 56 * spread, -19 * spread, 0.16, '#56d8c8');
    shard(c, 4, -4, 34 * spread, -10 * spread, 0.12, '#e8faf8');
    // Scattered sumi-e ink droplets bursting outward on impact.
    c.fillStyle = '#070b12';
    c.beginPath();
    c.arc(24 * spread, -18 * spread, 4.2 * peak, 0, Math.PI * 2);
    c.arc(32 * spread, 10 * spread, 3.2 * peak, 0, Math.PI * 2);
    c.arc(-14 * spread, -16 * spread, 2.8 * peak, 0, Math.PI * 2);
    c.fill();
    return;
  }

  if (hero === 'geto') {
    // 夏油杰：暗墨紫金体术震掌爆裂（高对比墨痕斜斩 + 紫金冲击弧 + 锐利电弧，摒弃模糊光团）
    const arcR = 32 * spread;
    c.save();
    // 1. Crisp concave martial-palm shock crescent (high-contrast sumi ink + amethyst + antique gold).
    c.lineCap = 'round';
    c.globalAlpha = peak * 0.94;
    c.strokeStyle = '#0c0518ee';
    c.lineWidth = 9.5 * (1 - frac * 0.45);
    c.beginPath();
    c.arc(-8 * spread, 0, arcR, -1.05, 1.05);
    c.stroke();

    c.strokeStyle = '#8b3dff';
    c.lineWidth = 4.6 * (1 - frac * 0.42);
    c.beginPath();
    c.arc(-6 * spread, 0, arcR + 1.5, -0.96, 0.96);
    c.stroke();

    c.strokeStyle = '#ffd982';
    c.lineWidth = 2.2 * (1 - frac * 0.35);
    c.beginPath();
    c.arc(-4 * spread, 0, arcR + 2.8, -0.82, 0.82);
    c.stroke();

    // 2. Razor diagonal dark-ink fracture slashes & gold core flash!
    shard(c, -22 * spread, 12 * spread, 74 * spread, -26 * spread, 0.24, '#0c0518f0');
    shard(c, -18 * spread, 10 * spread, 66 * spread, -23 * spread, 0.13, '#ffd982');
    shard(c, -14 * spread, -13 * spread, 52 * spread, 25 * spread, 0.18, '#160828e6');
    shard(c, -10 * spread, -10 * spread, 46 * spread, 21 * spread, 0.1, '#d898ff');

    // 3. Crackling antique-gold cursed-energy arcs snapping off the impact!
    c.strokeStyle = '#fff0c4';
    c.lineWidth = 1.9;
    c.globalAlpha = peak * 0.92;
    c.beginPath();
    c.moveTo(-4, 0);
    c.lineTo(14 * spread, -11 * spread);
    c.lineTo(24 * spread, -4 * spread);
    c.lineTo(42 * spread, -17 * spread);
    c.moveTo(0, 2);
    c.lineTo(16 * spread, 12 * spread);
    c.lineTo(26 * spread, 6 * spread);
    c.lineTo(38 * spread, 19 * spread);
    c.stroke();

    // 4. Crisp white-gold palm-strike starburst glint (sharp anime impact, no muddy halo).
    c.globalCompositeOperation = 'lighter';
    drawCrossStarburst(c, 4 * spread, 0, 52 * spread, 24 * spread, 4.6 * peak, '#a64dff', '#ffe8a8', -0.18, peak * 0.94, false);
    c.restore();
    return;
  }

  // 五条悟：青白无下限空震裂闪（缓褪冰蓝纯白空间折光，无圆圈）
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = peak * 0.84;
  const bloom = c.createRadialGradient(0, 0, 1, 0, 0, 36 * spread);
  bloom.addColorStop(0, '#ffffff');
  bloom.addColorStop(0.42, '#78dcffaa');
  bloom.addColorStop(0.78, '#2878ff44');
  bloom.addColorStop(1, '#1438ff00');
  c.fillStyle = bloom;
  c.beginPath();
  c.arc(0, 0, 36 * spread, 0, Math.PI * 2);
  c.fill();
  c.restore();

  c.globalAlpha = peak * 0.96;
  shard(c, -4, 2, 54 * spread, -11 * spread, 0.34, '#0c1a38cc');
  shard(c, 0, 0, 52 * spread, -10 * spread, 0.2, '#8ce8ff');
  shard(c, 0, 0, 40 * spread, -7 * spread, 0.13, '#ffffff');
  shard(c, 0, 0, 34 * spread, 20 * spread, 0.15, '#54b8ff');
  drawCrossStarburst(c, 0, 0, 54 * spread, 32 * spread, 5.8 * peak, '#3ea8ff', '#eefaff', 0.12, peak * 0.95, false);
}

function drawEdgeImpact(c: CanvasRenderingContext2D, s: PooledShockwave, ageMs: number): void {
  // Normal impacts linger slower (~225ms) so every character's signature strike reads cleanly.
  const duration = s.normal ? 225 : 88;
  const frac = ageMs / duration;
  if (frac >= 1) return;
  const peak = s.normal ? (1 - frac) ** 1.15 : (1 - frac) ** 1.75;
  c.save();
  c.translate(s.x, s.y);
  c.scale(s.direction * s.size, s.size);
  if (s.reduced) {
    c.globalAlpha = peak * 0.82;
    shard(c, 0, 0, 26, -4, 0.65, s.color);
  } else if (s.normal) {
    drawHeroNormalImpact(c, s, frac, peak);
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

function normalSparkColor(heroId: HeroId | undefined, i: number): string {
  switch (heroId) {
    case 'megumi':
      return i % 3 === 0 ? '#5ad8c8' : i % 3 === 1 ? '#0a0e18' : '#d6f0ee';
    case 'geto':
      return i % 4 === 0 ? '#ffe39a' : i % 4 === 1 ? '#b064ff' : i % 4 === 2 ? '#fff4d4' : '#1b0d2c';
    case 'yuta':
      return i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#ff9ed0' : '#d2eaff';
    case 'gojo':
    case undefined:
      return i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#7ee0ff' : '#3d98ff';
  }
}

/**
 * Zero-allocation pre-allocated object pools for directional hit sparks,
 * impact flashes, and batch-rendered floating damage numbers.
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
    heroId: undefined,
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

  spawn(hit: BattleHit, profile: HitFeedbackProfile, reduced: boolean, mobileLite = false): void {
    const color = hitColorFor(hit);
    const material = resolveHitMaterial(hit);
    const isNormal = hit.source === 'normal' && hit.crit !== true;
    const lite = reduced || mobileLite;
    const shock = this.shocks[this.shockCursor];
    this.shockCursor = (this.shockCursor + 1) % SHOCK_POOL_SIZE;
    if (shock !== undefined) {
      shock.active = true;
      shock.x = hit.x;
      shock.y = hit.y;
      shock.ageMs = 0;
      shock.lifeMs = hit.skillId === 'gojo-red' ? 255 : isNormal ? 235 : 190;
      shock.size = isNormal ? profile.size * 1.14 : profile.size;
      shock.color = color;
      shock.direction = hit.direction;
      shock.reduced = lite;
      shock.normal = isNormal;
      shock.heroId = hit.heroId;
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
      num.color = color;
      num.heavy = hit.power === 'heavy' || hit.ultimate === true;
      num.crit = hit.crit === true;
      num.size = profile.size;
    }

    const scaled = isNormal ? Math.max(10, Math.round(profile.particleCount * 0.85)) : profile.particleCount;
    const baseCount = reduced
      ? Math.max(5, Math.round(scaled * 0.35))
      : mobileLite
        ? Math.max(6, Math.round((hit.periodic === true ? 6 : scaled) * 0.48))
        : hit.periodic === true
          ? 10
          : scaled;
    const sparkSoftCap = mobileLite ? 72 : 130;
    const count = this.activeSparks > sparkSoftCap ? Math.max(4, Math.round(baseCount * 0.45)) : baseCount;
    const coneHalf = material === 'blade' ? 0.85 : material === 'heavy' ? 1.35 : 1.1;
    for (let i = 0; i < count; i++) {
      const spark = this.sparks[this.sparkCursor];
      this.sparkCursor = (this.sparkCursor + 1) % SPARK_POOL_SIZE;
      if (spark === undefined) continue;
      const spread = (Math.random() * 2 - 1) * coneHalf;
      const speed = (95 + Math.random() * 280) * profile.size;
      if (!spark.active) this.activeSparks++;
      spark.active = true;
      spark.x = hit.x + (Math.random() - 0.5) * 6;
      spark.y = hit.y + (Math.random() - 0.5) * 8;
      spark.vx = Math.cos(spread) * speed * hit.direction;
      spark.vy = Math.sin(spread) * speed - (65 + Math.random() * 55);
      spark.size = material === 'heavy' ? 2.1 + Math.random() * 3.4 : isNormal ? 1.6 + Math.random() * 2.4 : 1.3 + Math.random() * 2.5;
      spark.ageMs = 0;
      spark.lifeMs = isNormal ? 240 + Math.random() * 230 : 200 + Math.random() * 300;
      spark.material = material;
      spark.color = isNormal ? normalSparkColor(hit.heroId, i) : i % 3 === 0 ? '#ffffff' : i % 5 === 0 && material === 'cursed' ? '#140c24' : color;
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

  draw(c: CanvasRenderingContext2D, enemies: readonly Enemy[], mobileLite = false): void {
    c.save();
    for (const spark of this.sparks) {
      if (!spark.active) continue;
      const rem = 1 - spark.ageMs / spark.lifeMs;
      const sz = spark.size * (0.35 + rem * 0.65);
      c.globalAlpha = rem ** 1.4;
      c.fillStyle = spark.color;
      if (spark.material === 'heavy' || mobileLite) {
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
        // Never draw layered concentric rings on normal attacks; keep rings strictly for heavy skills.
        if (!shock.normal) {
          const ringFrac = shock.ageMs / 165;
          if (ringFrac < 1) {
            const r = (10 + 48 * (1 - (1 - ringFrac) ** 2.2)) * shock.size;
            const alpha = (1 - ringFrac) ** 1.85 * (shock.reduced ? 0.62 : 0.92);
            drawShockRing3D(c, shock.x, shock.y, r * 0.72, r, shock.direction * 0.36, shock.color, '#ffffff', 2.8 * (1 - ringFrac) + 0.6, alpha);
          }
        }
      }
    }

    // Batch-render pooled floating damage numbers with quantized font sizes to avoid font-atlas churn.
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.strokeStyle = '#120d1c';
    c.lineWidth = 3.2;
    let lastPx = -1;
    for (const num of this.numbers) {
      if (!num.active) continue;
      const t = num.ageMs / num.lifeMs;
      const easeUp = 1 - (1 - Math.min(1, t * 1.35)) ** 2.4;
      const x = num.x + num.driftX * t;
      const y = num.y - 30 * easeUp;
      const punch = num.heavy || num.crit ? 1 + 0.32 * Math.max(0, 1 - num.ageMs / 120) ** 2 : 1 + 0.14 * Math.max(0, 1 - num.ageMs / 90);
      const rawPx = (num.crit ? 19 : num.heavy ? 18 : 15) * Math.min(1.22, num.size) * punch;
      const px = Math.max(12, Math.round(rawPx / 2) * 2);
      c.globalAlpha = Math.min(1, (1 - t) * 2.5);
      if (px !== lastPx) {
        c.font = `900 ${String(px)}px system-ui,sans-serif`;
        lastPx = px;
      }
      const text = num.crit ? `${String(num.amount)}!` : String(num.amount);
      if (!mobileLite || num.heavy || num.crit) {
        c.strokeText(text, x, y);
      } else {
        c.fillStyle = '#120d1c';
        c.fillText(text, x + 1, y + 1);
      }
      c.fillStyle = num.color;
      c.fillText(text, x, y);
    }
    c.restore();
  }
}
