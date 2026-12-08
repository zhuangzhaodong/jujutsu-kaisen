import { decay, disc, easeOut, seed01, shard, unit, type Canvas } from './technique-brush';
import type { Effect } from './types';

const floorHeight = 448;

function drawGroundCracks(c: Canvas, startX: number, endX: number, floorY: number, fade: number, seed: number, reduced: boolean): void {
  const span = Math.abs(endX - startX);
  if (span < 16 || fade <= 0.02) return;
  const dir = endX >= startX ? 1 : -1;
  const segments = Math.min(18, Math.max(4, Math.ceil(span / 28)));
  c.save();
  c.translate(startX, floorY);
  c.scale(dir, 1);
  c.globalAlpha *= fade * (reduced ? 0.65 : 0.92);
  c.lineCap = 'round';
  c.lineJoin = 'round';

  for (let i = 0; i < segments; i++) {
    const s = seed + i * 37.1;
    const x = (i / segments) * span;
    const w = 18 + seed01(s) * 26;
    const dip = 3 + seed01(s + 2) * 8;
    // Dark torn ground fissure web under the fierce wind blast.
    c.strokeStyle = '#090d18d8';
    c.lineWidth = 2.4 + seed01(s + 4) * 2.2;
    c.beginPath();
    c.moveTo(x - 6, 1);
    c.lineTo(x + w * 0.35, -dip * 0.55);
    c.lineTo(x + w * 0.65, dip * 0.72);
    c.lineTo(x + w, -1);
    c.moveTo(x + w * 0.35, -dip * 0.55);
    c.lineTo(x + w * 0.52, -dip * 1.4);
    c.moveTo(x + w * 0.65, dip * 0.72);
    c.lineTo(x + w * 0.85, dip * 1.35);
    c.stroke();

    // Kicked-up dark earth debris / pebbles scattered by the gale.
    if (!reduced && i % 2 === 0) {
      const loft = 8 + seed01(s + 7) * 34;
      const sz = 2.4 + seed01(s + 9) * 3.8;
      c.fillStyle = '#0d1322dd';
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
 * Draws an irregular, wild, torn-up anime sakuga wind plume rising asymmetrically from the ground
 * and whipping erratically forward/backward like the user's reference screenshot.
 */
function drawWildWindPlume(c: Canvas, cx: number, floorY: number, width: number, height: number, seed: number, lean: number, reduced: boolean): void {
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
    const footY = floorY + 4 + oy;
    const tipX = cx + lean * w * (0.28 + r3 * 0.44) + ox;
    const tipY = floorY - h * (0.86 + r4 * 0.24) + oy;
    const hookX = tipX - w * (0.34 + r5 * 0.36);
    const hookY = tipY + h * (0.08 + r1 * 0.18);
    const frontCrestX = cx + w * (0.52 + r4 * 0.36) + ox;
    const frontCrestY = floorY - h * (0.42 + r2 * 0.34) + oy;
    const notchX = cx - w * (0.14 + r3 * 0.22) + ox;
    const notchY = floorY - h * (0.38 + r5 * 0.22) + oy;

    c.beginPath();
    // Ragged ground-scraping base left -> whipping upward crest -> torn backward hook -> jagged forward surge -> splash foot right.
    c.moveTo(baseL - w * 0.16, footY);
    c.quadraticCurveTo(baseL - w * 0.04, footY - h * 0.16, notchX - w * 0.2, notchY + h * 0.12);
    c.quadraticCurveTo(notchX - w * 0.06, notchY - h * 0.08, notchX + w * 0.04, notchY - h * 0.02);
    c.bezierCurveTo(cx - w * (0.24 + r2 * 0.18), floorY - h * (0.64 + r1 * 0.18), hookX - w * 0.14, hookY - h * 0.18, tipX, tipY);
    // Torn forward whipping crest flaring asymmetrically outward
    c.bezierCurveTo(tipX + w * (0.24 + r2 * 0.26), tipY + h * (0.06 + r3 * 0.14), frontCrestX + w * 0.18, frontCrestY - h * 0.24, frontCrestX, frontCrestY);
    // Chaotic inner tear / turbulent fold sweeping back down toward the ground
    c.quadraticCurveTo(frontCrestX - w * (0.16 + r1 * 0.14), frontCrestY + h * 0.18, baseR + w * 0.14, footY - h * 0.12);
    c.quadraticCurveTo(baseR + w * 0.24, footY + 3, baseR - w * 0.04, footY + 2);
    c.quadraticCurveTo(cx + w * 0.08, footY - h * (0.14 + r4 * 0.12), cx - w * 0.12, footY + 2);
    c.quadraticCurveTo(baseL + w * 0.06, footY - h * 0.09, baseL - w * 0.16, footY);
    c.closePath();
  };

  // Layer 1: Luminous electric pale-blue/indigo outer atmospheric glow (gives the bright anime energy bleed!).
  c.save();
  if (!reduced) c.globalCompositeOperation = 'lighter';
  const glowGrad = c.createRadialGradient(cx, floorY - height * 0.45, width * 0.08, cx, floorY - height * 0.42, Math.max(width, height) * 0.85);
  glowGrad.addColorStop(0, '#c2e0ff94');
  glowGrad.addColorStop(0.5, '#78a8ff44');
  glowGrad.addColorStop(1, '#4c7cff00');
  disc(c, cx, floorY - height * 0.45, width * 0.9, height * 0.65, glowGrad);
  c.restore();

  // Layer 2: Soft icy-blue outer wind halo silhouette.
  tracePlume(1.13, -3, -2);
  c.fillStyle = '#9ac4ffb0';
  c.fill();

  // Layer 3: Blinding pure-white irregular anime sakuga core.
  tracePlume(0.98, 0, 0);
  c.fillStyle = '#ffffff';
  c.fill();
}

/**
 * Draws irregular detached curling white wind rings / whipping hooks trailing near Gojo's fist and darting off the main plumes.
 */
function drawDetachedWildWisps(c: Canvas, originX: number, frontX: number, floorY: number, height: number, cel: number, seed: number, reduced: boolean): void {
  const span = Math.max(90, frontX - originX);
  c.save();
  c.lineCap = 'round';

  // 1. Iconic irregular detached C-ring / swirling puff near the trailing edge (just like the reference!).
  const ringX = originX + span * (0.14 + seed01(seed + cel * 7.3) * 0.12);
  const ringY = floorY - height * (0.34 + seed01(seed + cel * 11.1) * 0.24);
  const rx = 14 + seed01(seed + cel * 3.1) * 14;
  const ry = 20 + seed01(seed + cel * 5.7) * 18;
  const startA = -1.6 + seed01(seed + cel * 13.7) * 1.1;
  const sweepA = 3.4 + seed01(seed + cel * 17.3) * 1.4;
  c.strokeStyle = '#9ec6ffc4';
  c.lineWidth = reduced ? 7 : 12;
  c.beginPath();
  c.ellipse(ringX, ringY, rx, ry, (seed01(seed + cel) - 0.5) * 0.5, startA, startA + sweepA);
  c.stroke();
  c.strokeStyle = '#ffffff';
  c.lineWidth = reduced ? 4 : 7.5;
  c.beginPath();
  c.ellipse(ringX, ringY, rx, ry, (seed01(seed + cel) - 0.5) * 0.5, startA + 0.08, startA + sweepA - 0.08);
  c.stroke();

  // 2. Chaotic torn-off irregular white whipping wind tendrils arcing wildly above and ahead of the blast!
  const tendrilCount = reduced ? 4 : 10;
  for (let i = 0; i < tendrilCount; i++) {
    const s = seed + cel * 29.3 + i * 43.1;
    const tx = originX + span * (0.12 + seed01(s) * 0.96);
    const ty = floorY - height * (0.18 + seed01(s + 2) * 0.88);
    const len = 34 + seed01(s + 4) * 68;
    const curveY = (seed01(s + 6) - 0.52) * 62;
    const hookBack = seed01(s + 8) > 0.62 ? -1 : 1;
    const ex = tx + len * hookBack * (0.55 + seed01(s + 10) * 0.65);
    const ey = ty + curveY;
    const cx1 = (tx + ex) * 0.5 + (seed01(s + 12) - 0.5) * 44;
    const cy1 = Math.min(ty, ey) - (16 + seed01(s + 14) * 34);
    const thick = (reduced ? 3 : 4.5) + seed01(s + 16) * 8.5;

    c.strokeStyle = '#99c2ffaa';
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

  // 3. Diagonal & horizontal blurred high-speed white-blue kinetic blast streaks ripping across the upper wind walls!
  if (!reduced) {
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 14; i++) {
      const s = seed + 307 + cel * 19.7 + i * 23.9;
      const sx = originX + span * (0.25 + seed01(s) * 0.85);
      const sy = floorY - height * (0.16 + seed01(s + 3) * 0.86);
      const dx = 48 + seed01(s + 5) * 96;
      const dy = (seed01(s + 7) - 0.35) * 42;
      c.globalAlpha = 0.26 + seed01(s + 9) * 0.48;
      shard(c, sx, sy, dx, dy, 0.22 + seed01(s + 11) * 0.16, i % 2 === 0 ? '#dbeeff' : '#8eb8ff');
    }
  }
  c.restore();
}

function drawChaoticGaleField(c: Canvas, originX: number, frontX: number, floorY: number, height: number, cel: number, seed: number, reduced: boolean): void {
  const span = Math.max(120, frontX - originX);

  // 4-5 overlapping, wildly irregular, asymmetrical white-blue anime wind-plume waves surging horizontally!
  const plumeCount = reduced ? 3 : 5;
  for (let i = 0; i < plumeCount; i++) {
    const s = seed + cel * 53.7 + i * 71.3;
    const frac = 0.26 + (i / Math.max(1, plumeCount - 1)) * 0.72 + (seed01(s) - 0.5) * 0.1;
    const cx = originX + span * frac;
    // Uneven irregular heights — NOT uniform straight bands and NOT growing small-to-big!
    const hScale = 0.68 + seed01(s + 3) * 0.56 + (i === plumeCount - 1 ? 0.14 : 0);
    const wScale = 0.22 + seed01(s + 6) * 0.2;
    const lean = (seed01(s + 9) > 0.35 ? 1 : -0.65) * (0.7 + seed01(s + 12) * 0.6);
    drawWildWindPlume(c, cx, floorY, span * wScale, height * hScale, s + 19, lean, reduced);
  }

  // Ground-hugging messy white splash mist connecting the chaotic plumes along the cracked earth.
  const footCount = reduced ? 3 : 7;
  for (let i = 0; i < footCount; i++) {
    const s = seed + 503 + cel * 31.1 + i * 17.7;
    const fx = originX + span * (0.2 + seed01(s) * 0.85);
    const fw = 22 + seed01(s + 2) * 44;
    const fh = 7 + seed01(s + 4) * 14;
    disc(c, fx, floorY - fh * 0.35, fw * 1.15, fh * 1.2, '#99c4ff90');
    disc(c, fx, floorY - fh * 0.3, fw, fh, '#ffffff');
  }

  drawDetachedWildWisps(c, originX, frontX, floorY, height, cel, seed + 101, reduced);
}

function drawTravel(c: Canvas, fx: Effect, head: { x: number; y: number }, reduced: boolean): void {
  const originX = fx.castOrigin?.x ?? head.x;
  const distance = Math.abs(head.x - originX);
  const enterFade = easeOut(unit((distance + 18) / 26));
  const enhanced = fx.enhanced === true;
  const height = enhanced ? 168 : 146;
  const span = reduced ? (enhanced ? 230 : 196) : enhanced ? 320 : 276;
  // Stepped ~18fps organic anime sakuga turbulence so the chaotic shapes whip and snap dynamically!
  const cel = reduced ? 0 : Math.floor(distance / 26);

  // Dark torn ground fissures ripped from Gojo's punch out to the surging gale front!
  drawGroundCracks(c, originX - fx.facing * 12, head.x + fx.facing * 36, floorHeight, enterFade * 0.9, fx.id + 5, reduced);

  c.save();
  c.translate(head.x + fx.facing * 26, 0);
  c.scale(fx.facing, 1);
  c.globalAlpha *= enterFade * (reduced ? 0.82 : 0.98);
  drawChaoticGaleField(c, -span, 24, floorHeight, height, cel, fx.id * 17, reduced);
  c.restore();
}

function drawBrokenWind(c: Canvas, fx: Effect, contact: NonNullable<Effect['waveContact']>, reduced: boolean): void {
  const progress = unit(contact.progress);
  const surge = easeOut(progress / 0.22);
  const fade = decay(progress, 0.16, 0.84) ** 1.24;
  const enhanced = fx.enhanced === true;
  const height = (enhanced ? 174 : 152) * (1 + surge * 0.14 - progress * 0.12);
  const span = (reduced ? 215 : enhanced ? 330 : 284) + surge * (reduced ? 34 : 62);
  const cel = reduced ? 0 : Math.floor(progress * 20);
  const originX = fx.castOrigin?.x ?? contact.x - fx.facing * 140;

  drawGroundCracks(c, originX - fx.facing * 10, contact.x + fx.facing * 72, floorHeight, fade * 0.85, fx.id + 5, reduced);

  c.save();
  c.translate(contact.x + fx.facing * (34 + surge * 44), 0);
  c.scale(fx.facing, 1);
  c.globalAlpha *= fade * (reduced ? 0.78 : 0.96);
  drawChaoticGaleField(c, -span, 32, floorHeight, height, cel, fx.id * 29 + 11, reduced);
  c.restore();
}

export function drawTyphoon(c: Canvas, fx: Effect, reduced: boolean): void {
  const head = fx.waveHead;
  const contact = fx.waveContact;
  if (head === undefined && contact === undefined) return;
  c.save();
  if (head !== undefined) drawTravel(c, fx, head, reduced);
  else if (contact !== undefined) drawBrokenWind(c, fx, contact, reduced);
  c.restore();
}
