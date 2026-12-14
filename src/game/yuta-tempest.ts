import { drawRikaUltimateStand } from './creature-sprites';
import { drawCrossStarburst, drawShockRing3D } from './limitless-sakuga';
import { crescent, decay, disc, easeOut, line, seed01, shard, unit, type Canvas } from './technique-brush';
import type { Effect } from './types';

const FLOOR = 448;

/**
 * Draws a crisp glowing anime katana (tsuka hilt, gold tsuba guard, razor steel blade + aura rim)
 * centered near its grip/midpoint for sword rain & spinning tempest blades.
 */
export function drawAnimeKatana(c: Canvas, x: number, y: number, length: number, angle: number, accent: string, alpha: number, scale = 1): void {
  if (alpha <= 0.02 || length <= 4) return;
  const bladeLen = length * 0.76 * scale;
  const hiltLen = length * 0.24 * scale;
  const thick = Math.max(2.4, length * 0.055 * scale);

  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.globalAlpha *= alpha;

  // Outer cursed-energy aura sheath around the blade.
  c.strokeStyle = accent;
  c.lineWidth = thick * 2.15;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(0, bladeLen);
  c.stroke();

  // Deep charcoal ink silhouette + pure razor-white cutting edge tapering to kissaki tip.
  c.fillStyle = '#0c0818';
  c.beginPath();
  c.moveTo(-thick * 0.72, -2);
  c.lineTo(thick * 0.72, -2);
  c.lineTo(thick * 0.56, bladeLen * 0.86);
  c.lineTo(0, bladeLen + thick * 1.4);
  c.lineTo(-thick * 0.56, bladeLen * 0.86);
  c.closePath();
  c.fill();

  c.fillStyle = '#eef8ff';
  c.beginPath();
  c.moveTo(-thick * 0.36, 0);
  c.lineTo(thick * 0.36, 0);
  c.lineTo(thick * 0.28, bladeLen * 0.88);
  c.lineTo(0, bladeLen + thick * 0.9);
  c.lineTo(-thick * 0.28, bladeLen * 0.88);
  c.closePath();
  c.fill();

  // Pure white spine glint.
  line(c, 0, 2, 0, bladeLen * 0.92, '#ffffff', Math.max(1.1, thick * 0.28));

  // Gold circular tsuba guard + dark wrapped tsuka hilt.
  line(c, -thick * 1.9, 0, thick * 1.9, 0, '#140818', thick * 1.05);
  line(c, -thick * 1.65, 0, thick * 1.65, 0, '#ffd87c', thick * 0.65);
  line(c, 0, -2, 0, -hiltLen, '#160c20', thick * 1.15);
  line(c, 0, -3, 0, -hiltLen * 0.92, '#7d4a6e', thick * 0.55);
  c.restore();
}

/**
 * O Skill: Cursed Speech · Ten-Thousand Blade Judgement (咒言·万剑裁决) —
 * Phase 1: Full-screen Cursed Speech 「止」 freeze rings + binding seals.
 * Phase 2: 18 glowing spectral katanas materialize in a sky-array and rain down in 3 staggered meteor volleys!
 * Phase 3: Colossal spectral execution katana crashes vertically into the center!
 */
export function drawYutaSwordRain(c: Canvas, fx: Effect, reduced: boolean): void {
  const t = unit(fx.progress);
  const fade = easeOut(unit(t * 7)) * decay(t, 0.82, 0.18);
  if (fade <= 0.01) return;

  const cx = fx.x + fx.w * 0.5;
  const cy = fx.y + fx.h * 0.48;
  const span = Math.max(460, fx.w * 0.92);

  c.save();
  c.globalAlpha *= fade;

  // 1. Phase 1 (0.00..0.34): Bilateral Cursed Speech shockwave + bold 「止」 calligraphy & floor bind seals!
  if (t < 0.42) {
    const spFade = decay(t, 0.12, 0.3) ** 1.25;
    c.save();
    c.translate(cx, cy - 12);
    c.globalAlpha *= spFade;
    if (!reduced) c.globalCompositeOperation = 'lighter';
    drawCrossStarburst(c, 0, 0, (reduced ? 76 : 164) * spFade, (reduced ? 48 : 102) * spFade, 12 * spFade, '#eb3eb8', '#ffe4f8', 0, spFade, reduced);
    for (const side of [-1, 1] as const) {
      for (let i = 0; i < (reduced ? 2 : 4); i++) {
        const pulse = easeOut(unit((t - i * 0.04) * 3.1));
        if (pulse <= 0.01) continue;
        const dist = side * (28 + span * 0.46 * (0.12 + pulse * 0.88));
        drawShockRing3D(
          c,
          dist,
          0,
          12 + pulse * 22,
          30 + pulse * 72,
          0,
          i % 2 === 0 ? '#ff4cb8' : '#b268ff',
          '#ffffff',
          (4.8 - i * 0.7) * spFade,
          spFade * 0.9,
        );
      }
    }
    // Bold glowing Cursed Speech calligraphy 「止」!
    c.globalCompositeOperation = 'source-over';
    const pop = 0.82 + easeOut(unit(t * 6.5)) * 0.38;
    c.scale(pop, pop);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '900 44px "Songti SC","Noto Serif CJK SC",serif';
    c.lineWidth = 6.5;
    c.strokeStyle = '#18051ef2';
    c.strokeText('止', 0, -24);
    c.fillStyle = '#ffebfa';
    c.fillText('止', 0, -24);
    c.restore();
  }

  // Ground cursed-bind sealing band glowing across the frozen kill zone!
  const sealFade = easeOut(unit(t * 5)) * decay(t, 0.76, 0.24);
  c.save();
  c.globalAlpha *= sealFade * 0.86;
  const floorBand = c.createLinearGradient(cx - span * 0.5, 0, cx + span * 0.5, 0);
  floorBand.addColorStop(0, '#ff48b000');
  floorBand.addColorStop(0.2, '#b448ff88');
  floorBand.addColorStop(0.5, '#ff74ccbb');
  floorBand.addColorStop(0.8, '#b448ff88');
  floorBand.addColorStop(1, '#ff48b000');
  c.fillStyle = floorBand;
  c.fillRect(cx - span * 0.5, FLOOR - 9, span, 14);
  c.restore();

  // 2. Phase 2 (0.10..0.88): 18 Glowing Spectral Katanas arrayed high in the sky, then raining in 3 staggered meteor volleys!
  const bladeCount = reduced ? 9 : 18;
  for (let i = 0; i < bladeCount; i++) {
    const volley = i % 3;
    const z = seed01(fx.id * 17 + i * 31.7);
    const appearAt = 0.08 + volley * 0.05 + z * 0.04;
    const dropAt = 0.22 + volley * 0.135 + z * 0.045;
    const impactAt = dropAt + 0.09;
    if (t < appearAt) continue;

    const fracX = (i + 0.5) / bladeCount - 0.5;
    const targetX = cx + fracX * span * 0.94 + (z - 0.5) * 26;
    const tilt = fx.facing * (0.14 + (z - 0.5) * 0.26);
    const hoverY = FLOOR - 315 - (1 - Math.abs(fracX) * 1.4) * 48 - z * 34;
    const startX = targetX - Math.sin(tilt) * (FLOOR - hoverY);
    const bladeLen = 78 + z * 28;
    const accent = i % 3 === 0 ? '#7ceeff88' : i % 3 === 1 ? '#ff6ec488' : '#d28aff88';

    if (t < dropAt) {
      // Hovering & locking aim in the sky with crisp blade glints!
      const rise = easeOut(unit((t - appearAt) / Math.max(0.05, dropAt - appearAt)));
      const hoverScale = 0.55 + 0.45 * rise;
      drawAnimeKatana(c, startX, hoverY - (1 - rise) * 24, bladeLen, tilt, accent, rise * 0.94, hoverScale);
      if (t > dropAt - 0.07) {
        const g = unit((t - (dropAt - 0.07)) / 0.07);
        drawCrossStarburst(c, startX, hoverY, 34 * g, 20 * g, 3.5 * g, '#ff72cc', '#ffffff', tilt, g * 0.9, reduced);
      }
    } else if (t < impactAt) {
      // High-speed meteor sword plunge with blazing streak trail!
      const fall = unit((t - dropAt) / (impactAt - dropAt));
      const curX = startX + (targetX - startX) * fall;
      const curY = hoverY + (FLOOR - bladeLen * 0.65 - hoverY) * fall;
      c.save();
      if (!reduced) c.globalCompositeOperation = 'lighter';
      line(c, startX, hoverY, curX, curY, i % 2 === 0 ? '#9ef2ff88' : '#ff82d088', 5.5);
      line(c, startX, hoverY, curX, curY, '#ffffff', 2.2);
      c.restore();
      drawAnimeKatana(c, curX, curY, bladeLen, tilt, accent, 1, 1.05);
    } else {
      // Embedded vibrating katana + ground impact pillar & cross-slash burst!
      const post = unit((t - impactAt) / 0.46);
      const embedFade = decay(t, 0.78, 0.22);
      const vib = post < 0.22 ? Math.sin(post * 90) * 0.06 * (1 - post / 0.22) : 0;
      drawAnimeKatana(c, targetX - Math.sin(tilt) * bladeLen * 0.62, FLOOR - bladeLen * 0.62, bladeLen, tilt + vib, accent, embedFade * 0.94, 1);

      if (post < 0.42) {
        const bf = (1 - post / 0.42) ** 1.3;
        c.save();
        if (!reduced) c.globalCompositeOperation = 'lighter';
        // Rising narrow blade-impact light spike & ground shock ring!
        shard(c, targetX, FLOOR - 4, Math.sin(tilt) * 16, -(64 + z * 54) * (0.4 + (0.6 * post) / 0.42), 0.26, i % 2 === 0 ? '#86eeff' : '#ff72cc');
        shard(c, targetX, FLOOR - 4, Math.sin(tilt) * 10, -(44 + z * 34) * (0.4 + (0.6 * post) / 0.42), 0.13, '#ffffff');
        drawShockRing3D(
          c,
          targetX,
          FLOOR - 3,
          14 + (post / 0.42) * 34,
          8 + (post / 0.42) * 12,
          0,
          i % 2 === 0 ? '#7eeeff' : '#ff68c4',
          '#ffffff',
          2.6 * bf,
          bf * 0.9,
        );
        c.restore();
      }
    }
  }

  // 3. Phase 3 (0.56..1.00): Colossal Radiant Execution Katana crashing into the battlefield center!
  if (t >= 0.54) {
    const colT = unit((t - 0.54) / 0.46);
    const dropFrac = easeOut(unit(colT / 0.24));
    const landed = colT >= 0.24;
    const hitT = landed ? unit((colT - 0.24) / 0.76) : 0;
    const giantX = cx + fx.facing * 42;
    const giantLen = 286;
    const giantY = -120 + (FLOOR - giantLen * 0.74 + 120) * dropFrac;
    const giantFade = decay(colT, 0.62, 0.38);

    // Sky summoning halo ring where the colossal katana descends from!
    if (colT < 0.52) {
      const hFade = Math.sin(unit(colT / 0.52) * Math.PI);
      drawShockRing3D(c, giantX, FLOOR - 310, 96, 20, 0, '#ff68c8', '#ffffff', 3.4, hFade * 0.9);
    }

    drawAnimeKatana(c, giantX, giantY, giantLen, fx.facing * 0.05, '#ff64c4bb', giantFade, 1.38);

    if (landed) {
      const burstFade = (1 - hitT) ** 1.35;
      c.save();
      if (!reduced) c.globalCompositeOperation = 'lighter';
      // Huge bilateral horizontal blade-pressure X-slashes erupting from the colossal katana crash!
      for (const ang of [-0.26, 0.26] as const) {
        c.save();
        c.translate(giantX, FLOOR - 54);
        c.rotate(ang);
        c.globalAlpha *= burstFade;
        const slashW = (reduced ? 180 : 320) * (0.45 + 0.65 * easeOut(hitT * 2.4));
        crescent(c, slashW, 34 * burstFade + 8, '#14061e', 0.85);
        crescent(c, slashW * 0.96, 26 * burstFade + 6, '#ff60be', 0.48);
        crescent(c, slashW * 0.9, 16 * burstFade + 4, '#ffffff', 0.22);
        c.restore();
      }
      const ringR = 44 + easeOut(hitT * 2.2) * (reduced ? 150 : 240);
      drawShockRing3D(c, giantX, FLOOR - 8, ringR, ringR * 0.24, 0, '#ff56ba', '#ffffff', 6 * burstFade, burstFade * 0.96);
      drawShockRing3D(c, giantX, FLOOR - 42, ringR * 0.72, ringR * 0.52, 0, '#88eeff', '#ffffff', 4 * burstFade, burstFade * 0.84);
      drawCrossStarburst(
        c,
        giantX,
        FLOOR - 36,
        (reduced ? 110 : 225) * burstFade,
        (reduced ? 72 : 148) * burstFade,
        16 * burstFade,
        '#ff58ba',
        '#ffffff',
        0.08,
        burstFade,
        reduced,
      );
      c.restore();
    }
  }

  c.restore();
}

/* ============================================================================
 * P Skill: Authentic Mutual Love · Wild Anime Sword-Tempest (真赝相爱 · 狂风剑岚)
 * Adapts Gojo's iconic wild irregular anime sakuga gale (wild plumes, detached
 * curling C-rings, whipping tendrils, cracked earth fissures) and supercharges
 * it with spinning Domain Katanas, razor sword-qi crescent slashes & Roaring Rika!
 * ========================================================================== */

function drawTempestGroundCracks(c: Canvas, startX: number, endX: number, fade: number, seed: number, reduced: boolean): void {
  const span = Math.abs(endX - startX);
  if (span < 18 || fade <= 0.02) return;
  const dir = endX >= startX ? 1 : -1;
  const segments = Math.min(22, Math.max(5, Math.ceil(span / 32)));
  c.save();
  c.translate(startX, FLOOR);
  c.scale(dir, 1);
  c.globalAlpha *= fade * (reduced ? 0.68 : 0.95);
  c.lineCap = 'round';
  c.lineJoin = 'round';

  for (let i = 0; i < segments; i++) {
    const s = seed + i * 37.1;
    const x = (i / segments) * span;
    const w = 20 + seed01(s) * 28;
    const dip = 4 + seed01(s + 2) * 10;
    c.strokeStyle = '#090918e6';
    c.lineWidth = 2.8 + seed01(s + 4) * 2.4;
    c.beginPath();
    c.moveTo(x - 6, 1);
    c.lineTo(x + w * 0.35, -dip * 0.55);
    c.lineTo(x + w * 0.65, dip * 0.72);
    c.lineTo(x + w, -1);
    c.moveTo(x + w * 0.35, -dip * 0.55);
    c.lineTo(x + w * 0.52, -dip * 1.5);
    c.moveTo(x + w * 0.65, dip * 0.72);
    c.lineTo(x + w * 0.85, dip * 1.45);
    c.stroke();

    c.strokeStyle = i % 2 === 0 ? '#9ceeff88' : '#ff82cc88';
    c.lineWidth = 1.1;
    c.stroke();

    // Kicked-up dark earth chunks & sword-shattered rock debris blasted aloft by the tempest!
    if (!reduced && i % 2 === 0) {
      const loft = 12 + seed01(s + 7) * 48;
      const sz = 3 + seed01(s + 9) * 5;
      c.fillStyle = '#0e0d20e6';
      c.beginPath();
      c.moveTo(x + w * 0.4, -loft);
      c.lineTo(x + w * 0.4 + sz, -loft - sz * 0.7);
      c.lineTo(x + w * 0.4 + sz * 1.6, -loft + sz * 0.3);
      c.lineTo(x + w * 0.4 + sz * 0.4, -loft + sz * 0.9);
      c.closePath();
      c.fill();
    }
  }
  c.restore();
}

/**
 * Towering irregular wild anime sakuga wind plume rising asymmetrically from the ground
 * with bright white core and electric ice-blue / rose-curse edge bleed!
 */
function drawSwordWindPlume(c: Canvas, cx: number, width: number, height: number, seed: number, lean: number, roseTint: boolean, reduced: boolean): void {
  const r1 = seed01(seed + 1.3);
  const r2 = seed01(seed + 4.7);
  const r3 = seed01(seed + 9.1);
  const r4 = seed01(seed + 14.9);
  const r5 = seed01(seed + 21.7);

  const tracePlume = (scale: number, ox: number, oy: number): void => {
    const w = width * scale;
    const h = height * scale;
    const baseL = cx - w * (0.46 + r1 * 0.24) + ox;
    const baseR = cx + w * (0.44 + r2 * 0.28) + ox;
    const footY = FLOOR + 4 + oy;
    const tipX = cx + lean * w * (0.28 + r3 * 0.46) + ox;
    const tipY = FLOOR - h * (0.86 + r4 * 0.24) + oy;
    const hookX = tipX - w * (0.34 + r5 * 0.36);
    const hookY = tipY + h * (0.08 + r1 * 0.18);
    const frontCrestX = cx + w * (0.52 + r4 * 0.36) + ox;
    const frontCrestY = FLOOR - h * (0.42 + r2 * 0.34) + oy;
    const notchX = cx - w * (0.14 + r3 * 0.22) + ox;
    const notchY = FLOOR - h * (0.38 + r5 * 0.22) + oy;

    c.beginPath();
    c.moveTo(baseL - w * 0.16, footY);
    c.quadraticCurveTo(baseL - w * 0.04, footY - h * 0.16, notchX - w * 0.2, notchY + h * 0.12);
    c.quadraticCurveTo(notchX - w * 0.06, notchY - h * 0.08, notchX + w * 0.04, notchY - h * 0.02);
    c.bezierCurveTo(cx - w * (0.24 + r2 * 0.18), FLOOR - h * (0.64 + r1 * 0.18), hookX - w * 0.14, hookY - h * 0.18, tipX, tipY);
    c.bezierCurveTo(tipX + w * (0.24 + r2 * 0.26), tipY + h * (0.06 + r3 * 0.14), frontCrestX + w * 0.18, frontCrestY - h * 0.24, frontCrestX, frontCrestY);
    c.quadraticCurveTo(frontCrestX - w * (0.16 + r1 * 0.14), frontCrestY + h * 0.18, baseR + w * 0.14, footY - h * 0.12);
    c.quadraticCurveTo(baseR + w * 0.24, footY + 3, baseR - w * 0.04, footY + 2);
    c.quadraticCurveTo(cx + w * 0.08, footY - h * (0.14 + r4 * 0.12), cx - w * 0.12, footY + 2);
    c.quadraticCurveTo(baseL + w * 0.06, footY - h * 0.09, baseL - w * 0.16, footY);
    c.closePath();
  };

  // Layer 1: Luminous electric pale-cyan / rose-curse outer atmospheric glow.
  c.save();
  if (!reduced) c.globalCompositeOperation = 'lighter';
  const glowGrad = c.createRadialGradient(cx, FLOOR - height * 0.45, width * 0.08, cx, FLOOR - height * 0.42, Math.max(width, height) * 0.88);
  glowGrad.addColorStop(0, roseTint ? '#ffd0ec96' : '#c6e6ff96');
  glowGrad.addColorStop(0.5, roseTint ? '#ff6ec444' : '#78b4ff44');
  glowGrad.addColorStop(1, '#4c7cff00');
  disc(c, cx, FLOOR - height * 0.45, width * 0.94, height * 0.68, glowGrad);
  c.restore();

  // Layer 2: Crisp icy-silver / rose-lavender outer wind halo silhouette.
  tracePlume(1.13, -3, -2);
  c.fillStyle = roseTint ? '#f8a8dfb0' : '#9ccaffb0';
  c.fill();

  // Layer 3: Blinding pure-white irregular anime sakuga core with subtle slate-indigo turbulence fold for volume!
  tracePlume(0.98, 0, 0);
  const coreGrad = c.createLinearGradient(cx - width * 0.4, FLOOR - height, cx + width * 0.35, FLOOR);
  coreGrad.addColorStop(0, '#ffffff');
  coreGrad.addColorStop(0.58, '#eef6ff');
  coreGrad.addColorStop(1, roseTint ? '#e6c8e4' : '#c9def5');
  c.fillStyle = coreGrad;
  c.fill();

  // Subtle dark anime shadow-fold stroke carving turbulent wind layers inside the massive gale.
  if (!reduced) {
    c.save();
    c.strokeStyle = roseTint ? '#6e3a7848' : '#2d4c8248';
    c.lineWidth = 3.2;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(cx - width * 0.22, FLOOR - height * 0.24);
    c.quadraticCurveTo(cx + lean * width * 0.08, FLOOR - height * 0.56, cx + lean * width * 0.26, FLOOR - height * 0.72);
    c.stroke();
    c.restore();
  }
}

function drawDetachedTempestWisps(c: Canvas, originX: number, frontX: number, height: number, cel: number, seed: number, reduced: boolean): void {
  const span = Math.max(110, frontX - originX);
  c.save();
  c.lineCap = 'round';

  // 1. Iconic detached curling white wind C-rings swirling at the trailing edge of the hurricane!
  for (let r = 0; r < (reduced ? 1 : 2); r++) {
    const s = seed + cel * 13.7 + r * 47.3;
    const ringX = originX + span * (0.12 + r * 0.24 + seed01(s) * 0.12);
    const ringY = FLOOR - height * (0.32 + r * 0.2 + seed01(s + 2) * 0.22);
    const rx = 16 + seed01(s + 4) * 16;
    const ry = 24 + seed01(s + 6) * 22;
    const startA = -1.6 + seed01(s + 8) * 1.1;
    const sweepA = 3.5 + seed01(s + 10) * 1.4;
    c.strokeStyle = r === 0 ? '#a2d2ffc8' : '#ffa4dec8';
    c.lineWidth = reduced ? 7 : 13;
    c.beginPath();
    c.ellipse(ringX, ringY, rx, ry, (seed01(s + 12) - 0.5) * 0.5, startA, startA + sweepA);
    c.stroke();
    c.strokeStyle = '#ffffff';
    c.lineWidth = reduced ? 4 : 8;
    c.beginPath();
    c.ellipse(ringX, ringY, rx, ry, (seed01(s + 12) - 0.5) * 0.5, startA + 0.08, startA + sweepA - 0.08);
    c.stroke();
  }

  // 2. Wild torn-off white whipping wind tendrils arcing chaotically above and ahead of the storm!
  const tendrilCount = reduced ? 5 : 12;
  for (let i = 0; i < tendrilCount; i++) {
    const s = seed + cel * 29.3 + i * 43.1;
    const tx = originX + span * (0.1 + seed01(s) * 0.98);
    const ty = FLOOR - height * (0.18 + seed01(s + 2) * 0.88);
    const len = 38 + seed01(s + 4) * 76;
    const curveY = (seed01(s + 6) - 0.52) * 68;
    const hookBack = seed01(s + 8) > 0.62 ? -1 : 1;
    const ex = tx + len * hookBack * (0.55 + seed01(s + 10) * 0.65);
    const ey = ty + curveY;
    const cx1 = (tx + ex) * 0.5 + (seed01(s + 12) - 0.5) * 48;
    const cy1 = Math.min(ty, ey) - (18 + seed01(s + 14) * 38);
    const thick = (reduced ? 3 : 4.8) + seed01(s + 16) * 9;

    c.strokeStyle = i % 3 === 0 ? '#ffa0dcad' : '#9cc8ffad';
    c.lineWidth = thick * 1.55;
    c.beginPath();
    c.moveTo(tx, ty);
    c.quadraticCurveTo(cx1, cy1, ex, ey);
    c.stroke();

    c.strokeStyle = '#ffffff';
    c.lineWidth = thick;
    c.beginPath();
    c.moveTo(tx, ty);
    c.quadraticCurveTo(cx1, cy1, ex, ey);
    c.stroke();
  }

  // 3. Razor-sharp anime sword-qi crescent slashes & spinning Domain Katanas churning INSIDE the hurricane!
  const bladeSpinCount = reduced ? 4 : 9;
  for (let i = 0; i < bladeSpinCount; i++) {
    const s = seed + 419 + cel * 31.7 + i * 53.3;
    const bx = originX + span * (0.16 + seed01(s) * 0.84);
    const by = FLOOR - height * (0.14 + seed01(s + 2) * 0.78);
    const rot = seed01(s + 4) * Math.PI * 2 + cel * 0.45;
    const blen = 48 + seed01(s + 6) * 42;
    drawAnimeKatana(c, bx, by, blen, rot, i % 2 === 0 ? '#ff6ec896' : '#8ceeff96', 0.92, 1);
  }

  // Criss-crossing stark manga blade-qi crescent cuts tearing right across the storm wall!
  const slashCount = reduced ? 2 : 5;
  for (let i = 0; i < slashCount; i++) {
    const s = seed + 701 + cel * 41.3 + i * 29.7;
    const sx = originX + span * (0.28 + seed01(s) * 0.72);
    const sy = FLOOR - height * (0.2 + seed01(s + 2) * 0.65);
    const ang = (seed01(s + 4) - 0.5) * 1.45;
    const arcW = 112 + seed01(s + 6) * 96;
    c.save();
    c.translate(sx, sy);
    c.rotate(ang);
    crescent(c, arcW, 20, '#0e061ae0', 0.84);
    crescent(c, arcW * 0.95, 14, i % 2 === 0 ? '#ff62c2' : '#7aeaff', 0.48);
    crescent(c, arcW * 0.88, 8, '#ffffff', 0.22);
    c.restore();
  }

  // 4. High-speed white-cyan-rose kinetic wind needles ripping across the upper gale!
  if (!reduced) {
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 16; i++) {
      const s = seed + 307 + cel * 19.7 + i * 23.9;
      const sx = originX + span * (0.2 + seed01(s) * 0.9);
      const sy = FLOOR - height * (0.14 + seed01(s + 3) * 0.88);
      const dx = 54 + seed01(s + 5) * 108;
      const dy = (seed01(s + 7) - 0.35) * 46;
      c.globalAlpha = 0.3 + seed01(s + 9) * 0.5;
      shard(c, sx, sy, dx, dy, 0.2 + seed01(s + 11) * 0.15, i % 3 === 0 ? '#ffb0e2' : i % 2 === 0 ? '#e0f4ff' : '#8ec4ff');
    }
  }
  c.restore();
}

function drawChaoticSwordTempestField(c: Canvas, originX: number, frontX: number, height: number, cel: number, seed: number, reduced: boolean): void {
  const span = Math.max(160, frontX - originX);

  // 5-6 overlapping, wildly irregular towering white-silver/cyan/rose anime wind-plume waves!
  const plumeCount = reduced ? 4 : 6;
  for (let i = 0; i < plumeCount; i++) {
    const s = seed + cel * 53.7 + i * 71.3;
    const frac = 0.2 + (i / Math.max(1, plumeCount - 1)) * 0.78 + (seed01(s) - 0.5) * 0.08;
    const cx = originX + span * frac;
    const hScale = 0.72 + seed01(s + 3) * 0.54 + (i === plumeCount - 1 ? 0.16 : 0);
    const wScale = 0.21 + seed01(s + 6) * 0.19;
    const lean = (seed01(s + 9) > 0.32 ? 1 : -0.62) * (0.72 + seed01(s + 12) * 0.58);
    drawSwordWindPlume(c, cx, span * wScale, height * hScale, s + 19, lean, i % 3 === 1, reduced);
  }

  // Ground-hugging messy white splash mist connecting the chaotic plumes along the cracked earth.
  const footCount = reduced ? 4 : 8;
  for (let i = 0; i < footCount; i++) {
    const s = seed + 503 + cel * 31.1 + i * 17.7;
    const fx = originX + span * (0.18 + seed01(s) * 0.88);
    const fw = 26 + seed01(s + 2) * 52;
    const fh = 8 + seed01(s + 4) * 16;
    disc(c, fx, FLOOR - fh * 0.35, fw * 1.18, fh * 1.25, i % 3 === 0 ? '#ffa4dc88' : '#99ccff90');
    disc(c, fx, FLOOR - fh * 0.3, fw, fh, '#ffffff');
  }

  drawDetachedTempestWisps(c, originX, frontX, height, cel, seed + 101, reduced);
}

/**
 * Full-scale Ultimate renderer for Yuta's 「真赝相爱 · 狂风剑岚」!
 * Combines Full Manifestation Roaring Rika, erupting embedded domain katanas along the torn ground,
 * and a colossal surging wild anime sword-typhoon sweeping across the entire battlefield!
 */
export function drawYutaSwordTempest(c: Canvas, fx: Effect, reduced: boolean): void {
  const t = unit(fx.progress);
  const overallFade = decay(t, 0.82, 0.18);
  if (overallFade <= 0.01) return;

  const originX = fx.castOrigin?.x ?? (fx.facing === 1 ? fx.x : fx.x + fx.w);
  const head = fx.waveHead;
  const contact = fx.waveContact;
  const frontX = head?.x ?? contact?.x ?? originX + fx.facing * fx.w * easeOut(unit(t * 1.8));
  const sweptDist = Math.abs(frontX - originX);

  c.save();

  // 1. Full Manifestation Roaring Rika towering behind Yuta's cleave origin fueling the hurricane!
  drawRikaUltimateStand(c, originX - fx.facing * 26, FLOOR - 6, fx.facing, overallFade * 0.94, 1.32);

  // 2. Embedded Moonlit Domain Katanas bursting upward from the cracked earth along the swept path!
  const floorBlades = reduced ? 5 : 11;
  const bladeReach = Math.max(160, sweptDist + 70);
  for (let i = 0; i < floorBlades; i++) {
    const z = seed01(fx.id * 11 + i * 17.3);
    const dist = ((i + 0.4) / floorBlades) * bladeReach;
    if (dist > sweptDist + 56) continue;
    const rise = easeOut(unit((sweptDist + 56 - dist) / 72));
    const bx = originX + fx.facing * dist;
    const blen = (54 + z * 52) * rise;
    drawAnimeKatana(c, bx, FLOOR - blen * 0.72, blen, (z - 0.5) * 0.65, i % 2 === 0 ? '#ff7ac877' : '#8ceeff77', overallFade * 0.88, 1);
  }

  // 3. Traveling Colossal Wild Anime Sword-Typhoon (Stage 1) OR Storm-Crest Detonation (Stage 2)!
  if (head !== undefined) {
    const enterFade = easeOut(unit((sweptDist + 24) / 36));
    const height = reduced ? 188 : 228;
    const span = reduced ? 270 : 390;
    const cel = reduced ? 0 : Math.floor(sweptDist / 24);

    drawTempestGroundCracks(c, originX - fx.facing * 14, head.x + fx.facing * 48, enterFade * 0.94, fx.id + 5, reduced);

    c.save();
    c.translate(head.x + fx.facing * 32, 0);
    c.scale(fx.facing, 1);
    c.globalAlpha *= enterFade * (reduced ? 0.84 : 0.98);
    drawChaoticSwordTempestField(c, -span, 34, height, cel, fx.id * 17, reduced);
    // Leading cutting wind-pressure shock rings at the hurricane nose!
    drawShockRing3D(c, 12, FLOOR - height * 0.46, 28, height * 0.48, 0, '#9ceeff', '#ffffff', 4.4, 0.88);
    drawShockRing3D(c, -46, FLOOR - height * 0.42, 22, height * 0.38, 0, '#ff6ec8', '#ffffff', 3.4, 0.76);
    c.restore();
  } else if (contact !== undefined) {
    const progress = unit(contact.progress);
    const surge = easeOut(progress / 0.2);
    const fade = decay(progress, 0.2, 0.8) ** 1.22;
    const height = (reduced ? 196 : 248) * (1 + surge * 0.16 - progress * 0.1);
    const span = (reduced ? 260 : 410) + surge * (reduced ? 42 : 82);
    const cel = reduced ? 0 : Math.floor(progress * 22);

    drawTempestGroundCracks(c, originX - fx.facing * 12, contact.x + fx.facing * 92, fade * 0.92, fx.id + 5, reduced);

    c.save();
    c.translate(contact.x + fx.facing * (36 + surge * 54), 0);
    c.scale(fx.facing, 1);
    c.globalAlpha *= fade * (reduced ? 0.8 : 0.98);
    drawChaoticSwordTempestField(c, -span, 44, height, cel, fx.id * 29 + 11, reduced);

    // Concluding colossal storm-burst cross-starburst & shockwaves!
    if (progress < 0.56) {
      const bf = (1 - progress / 0.56) ** 1.25;
      if (!reduced) c.globalCompositeOperation = 'lighter';
      drawShockRing3D(c, -24, FLOOR - height * 0.44, 48 + surge * 92, height * 0.58, 0, '#ff64c4', '#ffffff', 6.2 * bf, bf * 0.95);
      drawCrossStarburst(
        c,
        -12,
        FLOOR - height * 0.44,
        (reduced ? 130 : 265) * bf,
        (reduced ? 95 : 190) * bf,
        18 * bf,
        '#ff60c2',
        '#ffffff',
        progress * 2.2,
        bf,
        reduced,
      );
    }
    c.restore();
  }

  c.restore();
}
