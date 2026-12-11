import { drawCrossStarburst, drawShockRing3D } from './limitless-sakuga';
import { skillTexture } from './skill-textures';
import { drawGlowingSphere3D, SPHERE_3D_BLUE } from './sphere-3d';
import { decay, disc, easeOut, seed01, shard, TAU, unit, type Canvas } from './technique-brush';
import type { Effect, Facing } from './types';

const INDIGO = '#081c88';
const COBALT = '#1a45ff';
const ICE = '#c8f3ff';
const CELL = 384;

function blueCell(c: Canvas, sprite: HTMLImageElement, row: number, cel: number, x: number, y: number, w: number, h: number, blend: number): void {
  c.save();
  c.globalAlpha *= 1 - blend;
  c.drawImage(sprite, cel * CELL, row * CELL, CELL, CELL, x, y, w, h);
  c.restore();
  c.save();
  c.globalAlpha *= blend;
  c.drawImage(sprite, (1 - cel) * CELL, row * CELL, CELL, CELL, x, y, w, h);
  c.restore();
}

function blueTexture(): HTMLImageElement | undefined {
  const sprite = skillTexture('gojo-blue');
  return sprite?.naturalWidth === CELL * 2 ? sprite : undefined;
}

function glare(c: Canvas, radius: number, brightness: number): void {
  const aura = c.createRadialGradient(0, 0, radius * 0.24, 0, 0, radius * 1.95);
  aura.addColorStop(0, '#2a6aff');
  aura.addColorStop(0.45, '#0b32f0aa');
  aura.addColorStop(0.74, '#071b7850');
  aura.addColorStop(1, '#07057800');
  disc(c, 0, 0, radius * 1.95, radius * 1.88, aura);
  if (brightness <= 0) return;

  c.save();
  c.globalAlpha *= brightness;
  const white = c.createRadialGradient(-radius * 0.08, -radius * 0.14, radius * 0.12, 0, 0, radius);
  white.addColorStop(0, '#ffffff');
  white.addColorStop(0.42, '#e4fcff');
  white.addColorStop(0.64, '#9eeaff');
  white.addColorStop(0.86, '#2678ff');
  white.addColorStop(1, '#143cf000');
  disc(c, 0, 0, radius, radius * 0.98, white);
  c.restore();
}

function flareTongue(c: Canvas, radius: number, spin: number, index: number): void {
  const random = seed01(index + 211);
  const breath = 0.92 + 0.12 * Math.sin(spin * 2 + index);
  const r = radius * (0.86 + random * 0.6) * breath;
  const ink = c.createLinearGradient(-r * 0.9, -r * 0.58, r * 0.38, r * 0.92);
  ink.addColorStop(0, '#1129cc00');
  ink.addColorStop(0.36, '#0b20b9af');
  ink.addColorStop(0.68, index === 1 ? '#1d4fffdd' : '#1039eeeb');
  ink.addColorStop(1, '#1d5bff18');
  c.save();
  c.rotate(spin * 0.78 + index * 1.52 + random * 0.41);
  c.fillStyle = ink;
  c.beginPath();
  c.moveTo(r * 0.12, r * 0.29);
  c.bezierCurveTo(r * 0.57, r * 0.11, r * 0.67, -r * 0.65, r * 0.2, -r * 0.91);
  c.bezierCurveTo(r * -0.14, -r * 1.07, -r * 0.46, -r * 0.92, -r * (0.65 + random * 0.24), -r * 1.04);
  c.quadraticCurveTo(-r * 0.41, -r * 0.82, -r * 0.86, -r * 0.85);
  c.bezierCurveTo(-r * 0.27, -r * 0.53, r * 0.3, -r * 0.68, r * 0.32, -r * 0.26);
  c.bezierCurveTo(r * 0.39, -r * 0.05, r * 0.21, r * 0.12, r * 0.12, r * 0.29);
  c.fill();
  c.restore();
}

function gatheringLights(c: Canvas, age: number, radius: number, merge: number, reduced: boolean): void {
  const count = reduced ? 6 : 12;
  const rotation = reduced ? -0.45 : age * -14.5;
  for (let i = 0; i < count; i++) {
    const offset = seed01(i + 193);
    const phase = unit((merge - offset * 0.24) / 0.76);
    const a = rotation + ((i + offset * 0.33) / count) * TAU - phase * 1.35;
    const reach = radius * (1.45 + 0.55 * offset - 1.32 * phase);
    const x = Math.cos(a) * reach;
    const y = Math.sin(a) * reach * 0.84;
    const size = (1.8 + offset * 2.1) * (1 - phase * 0.48);
    c.save();
    c.globalAlpha *= (1 - phase) ** 0.55;
    disc(c, x, y, size * 2.6, size * 2.45, '#204dffa8');
    disc(c, x, y, size, size * 0.92, i % 3 === 0 ? '#ffffff' : ICE);
    if (!reduced) shard(c, x, y, -Math.cos(a) * (14 + offset * 24), -Math.sin(a) * (12 + offset * 18), 0.14, '#5ec4ffcc');
    c.restore();
  }
}

/**
 * Draws Gojo's overhead 3D Blue singularity sphere (头顶聚蓝球) gathering directly above his head before warping.
 */
export function drawBlueOverheadCharge(c: Canvas, x: number, y: number, amount: number, reduced: boolean): void {
  const charge = easeOut(unit(amount * 1.15));
  if (charge <= 0.01) return;
  const radius = 8 + charge * (reduced ? 15 : 22);
  const spin = reduced ? -0.4 : -amount * 14;
  const flame = blueTexture();

  c.save();
  c.translate(x, y);
  if (!reduced) c.globalCompositeOperation = 'lighter';
  c.globalAlpha *= 0.35 + charge * 0.65;

  // Swirling blue flame aura around the overhead sphere.
  if (flame !== undefined) {
    c.save();
    const size = radius * 3.1;
    c.rotate(spin * 0.9);
    blueCell(c, flame, 0, 0, -size / 2, -size / 2, size, size, reduced ? 0 : (1 - Math.cos(amount * 18)) * 0.5);
    c.restore();
  } else {
    for (let i = 0; i < (reduced ? 3 : 5); i++) flareTongue(c, radius * 1.25, spin, i);
  }

  c.globalCompositeOperation = 'source-over';
  drawGlowingSphere3D(c, {
    x: 0,
    y: 0,
    radius,
    phase: spin * 0.45,
    palette: SPHERE_3D_BLUE,
    reduced,
    rings: 3,
    sparks: 10,
    intensity: 0.72 + charge * 0.28,
  });

  if (!reduced) c.globalCompositeOperation = 'lighter';
  drawShockRing3D(c, 0, 0, radius * (1.85 - charge * 0.55), radius * (0.62 - charge * 0.16), -0.26, '#267cff', '#d8faff', 2.1, charge * 0.88);
  gatheringLights(c, amount * 0.6, radius * 1.3, amount, reduced);

  // Crisp optical glint star right as the overhead blue orb locks in for teleport.
  if (amount > 0.68) {
    const snap = Math.sin(((amount - 0.68) / 0.32) * Math.PI);
    drawCrossStarburst(c, 0, 0, 56 * snap, 38 * snap, 5, '#1d6eff', '#9ceeff', -0.18, snap * 0.95, reduced);
  }
  c.restore();
}

/**
 * Draws Gojo's instantaneous spatial-compression warp rift connecting origin -> destination (瞬移绕背).
 */
export function drawBlueWarpTrail(
  c: Canvas,
  fromX: number,
  fromY: number,
  x: number,
  y: number,
  facing: Facing,
  progress: number,
  frame: number,
  reduced: boolean,
): void {
  const t = unit(progress);
  const fade = decay(t, 0.15, 0.85);
  if (fade <= 0.01) return;

  const sy = fromY - 58;
  const ey = y - 58;
  const dx = x - fromX;
  const dy = ey - sy;

  c.save();
  if (!reduced) c.globalCompositeOperation = 'lighter';

  // Departure vertical spatial compression slit & blue ring.
  const depFade = decay(t, 0, 0.65);
  if (depFade > 0.02) {
    drawCrossStarburst(c, fromX, sy, 32 * depFade, 82 * depFade, 4, '#1b64ff', '#aef0ff', 0, depFade * 0.9, reduced);
    drawShockRing3D(c, fromX, sy, 14 + (1 - depFade) * 34, 46 + (1 - depFade) * 20, 0, '#2a82ff', '#e4fcff', 2.2 * depFade, depFade * 0.85);
  }

  // Blazing high-speed warp tether cutting straight across space between origin and current blink point.
  if (Math.hypot(dx, dy) > 12) {
    const grad = c.createLinearGradient(fromX, sy, x, ey);
    grad.addColorStop(0, '#184eff00');
    grad.addColorStop(0.35, '#2274ffaa');
    grad.addColorStop(0.85, '#9cecffea');
    grad.addColorStop(1, '#ffffff');
    c.strokeStyle = grad;
    c.lineWidth = (reduced ? 10 : 22) * fade;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(fromX, sy);
    c.lineTo(x, ey);
    c.stroke();

    c.strokeStyle = '#ffffff';
    c.lineWidth = (reduced ? 3 : 6) * fade;
    c.beginPath();
    c.moveTo(fromX + dx * 0.2, sy + dy * 0.2);
    c.lineTo(x, ey);
    c.stroke();

    // Jagged electric cyan warp shards ripping along the teleport vector.
    if (!reduced) {
      for (let i = 0; i < 8; i++) {
        const u = (i + 0.35) / 8;
        const px = fromX + dx * u;
        const py = sy + dy * u + (seed01(frame * 3 + i * 19) - 0.5) * 34;
        c.globalAlpha = fade * (0.45 + 0.5 * u);
        shard(c, px, py, -facing * (18 + seed01(i * 11 + frame) * 32), (seed01(i * 23) - 0.5) * 14, 0.26, i % 2 === 0 ? '#ffffff' : '#58beff');
      }
    }
  }

  // Overhead Blue orb streaking right above Gojo as he warps behind the target!
  drawBlueOverheadCharge(c, x + facing * 8, y - 108, 0.92, reduced);
  c.restore();
}

export function drawBlueHoverCharge(c: Canvas, amount: number, reduced: boolean): void {
  const charge = easeOut(unit(amount * 1.2));
  if (charge <= 0) return;
  c.save();
  c.translate(8, -6);
  drawGlowingSphere3D(c, {
    x: 0,
    y: 0,
    radius: 10 + charge * 11,
    phase: amount * -10,
    palette: SPHERE_3D_BLUE,
    reduced,
    rings: 2,
    sparks: 8,
    intensity: (reduced ? 0.72 : 0.96) * (0.55 + 0.45 * charge),
  });
  if (!reduced) c.globalCompositeOperation = 'lighter';
  drawShockRing3D(c, 0, 0, 18 + charge * 12, 7 + charge * 5, -0.35, '#2474ff', '#dafaff', 2, 0.85);
  gatheringLights(c, amount * 0.3, 14 + 10 * charge, charge * 0.8, reduced);
  c.restore();
}

export function drawLapseBlue(c: Canvas, fx: Effect, reduced: boolean): void {
  const t = unit(fx.progress);
  const marker = fx.waveHead;
  if (marker !== undefined) {
    c.translate(marker.x, marker.y);
    c.scale(fx.facing, 1);
    const travel = unit(t * 9);
    if (!reduced) c.globalCompositeOperation = 'lighter';
    c.globalAlpha *= reduced ? 0.82 : 0.98;
    shard(c, -10, 0, -42 - 36 * travel, 0, 0.42, '#2d7fff');
    shard(c, -4, 0, -26 - 24 * travel, 0, 0.18, '#ffffff');
    c.globalCompositeOperation = 'source-over';
    drawGlowingSphere3D(c, {
      x: 0,
      y: 0,
      radius: 14 + travel * 9,
      phase: travel * -12,
      palette: SPHERE_3D_BLUE,
      reduced,
      rings: 3,
      sparks: 10,
    });
    return;
  }

  // Vortex suction phase (0.10 -> 0.74) followed by explosive gravitational collapse launch (0.74 -> 1.00)!
  const age = unit((t - 0.1) / 0.9);
  const collapseStart = 0.72;
  const cx = fx.x + fx.w * 0.5;
  const cy = fx.y + fx.h * 0.5;

  c.translate(cx, cy);

  if (age >= collapseStart) {
    // Explosive gravitational collapse & knock-up launch burst (击飞爆发)!
    const burst = unit((age - collapseStart) / (1 - collapseStart));
    const expand = easeOut(burst * 1.35);
    const fade = decay(burst, 0.08, 0.92) ** 1.4;
    if (fade <= 0.01) return;

    c.save();
    if (!reduced) c.globalCompositeOperation = 'lighter';
    const maxR = reduced ? 96 : 168;
    const ringR = 26 + expand * maxR;
    c.globalAlpha = fade * (reduced ? 0.72 : 0.98);
    drawShockRing3D(c, 0, 0, ringR, ringR * 0.88, 0, '#2a84ff', '#ffffff', 7.5 * (1 - burst) + 1.2, 1);
    if (!reduced) {
      drawShockRing3D(c, 0, 0, ringR * 1.22, ringR * 0.42, -0.35, '#195cff', '#aef2ff', 4.5 * (1 - burst) + 0.8, 0.88);
      drawShockRing3D(c, 0, 0, ringR * 1.16, ringR * 0.42, 0.35, '#68d6ff', '#ffffff', 3.5 * (1 - burst) + 0.6, 0.8);
    }
    drawCrossStarburst(c, 0, 0, maxR * 1.1 * (1 - burst * 0.45), maxR * 0.72 * (1 - burst * 0.45), 14, '#1e6eff', '#b6f4ff', burst * 0.3, fade, reduced);

    const shardCount = reduced ? 8 : 22;
    for (let i = 0; i < shardCount; i++) {
      const s = fx.id * 17 + i * 29.7;
      const a = (i / shardCount) * TAU + seed01(s) * 0.3;
      const dist = 18 + expand * maxR * (0.65 + seed01(s + 3) * 0.65);
      const vx = Math.cos(a);
      const vy = Math.sin(a) * 0.86;
      const len = (18 + seed01(s + 5) * 34) * (1 - burst * 0.55);
      c.globalAlpha = fade * (0.6 + seed01(s + 7) * 0.4);
      shard(c, vx * dist, vy * dist, vx * len, vy * len, 0.44, i % 2 === 0 ? '#ffffff' : '#58c0ff');
    }
    c.restore();
    return;
  }

  // Active gravitational suction vortex (吸扯漩涡).
  const holdPhase = unit(age / collapseStart);
  const gather = easeOut(holdPhase * 3.2);
  const crunch = holdPhase > 0.86 ? 1 - ((holdPhase - 0.86) / 0.14) * 0.42 : 1;
  const radius = (18 + 30 * gather) * crunch;
  const spin = reduced ? -0.58 : -age * 18.5;
  const flame = blueTexture();
  const outer = radius * (1.02 + gather * 0.58);

  c.globalAlpha = reduced ? 0.8 : 0.99;

  // Wide inward-sucking gravitational pull arcs dragging enemies & debris toward the center!
  if (!reduced) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 10; i++) {
      const cycle = (age * 3.4 + i / 10) % 1;
      const a = i * (TAU / 10) + age * 4.2;
      const rOut = radius * (4.1 - cycle * 3.1);
      const px = Math.cos(a) * rOut;
      const py = Math.sin(a) * rOut * 0.68;
      c.globalAlpha = Math.sin(cycle * Math.PI) * 0.72;
      shard(c, px, py, -Math.cos(a) * (22 + cycle * 18), -Math.sin(a) * (16 + cycle * 12), 0.22, i % 2 === 0 ? ICE : COBALT);
    }
    c.restore();
  }

  c.save();
  c.scale(fx.facing, 1);
  if (flame === undefined) {
    for (let i = 0; i < (reduced ? 3 : 5); i++) flareTongue(c, outer, spin, i);
  } else {
    const size = outer * 3.35;
    const wing = 1 + Math.sin(age * 38) * 0.06;
    const blend = reduced ? 0 : (1 - Math.cos(age * 34)) * 0.5;
    c.rotate(spin * 0.96);
    c.scale(wing, 1 / wing);
    blueCell(c, flame, 0, 0, -size / 2, -size / 2, size, size, blend);
  }
  c.restore();

  // Dark indigo gravitational singularity horizon + rotating 3D Blue sphere core!
  const deep = c.createRadialGradient(0, 0, 0, 0, 0, radius * 0.88);
  deep.addColorStop(0, '#020828');
  deep.addColorStop(0.64, INDIGO);
  deep.addColorStop(1, '#0a1b8100');
  disc(c, 0, 0, radius * 0.88, radius * 0.85, deep);

  drawGlowingSphere3D(c, {
    x: 0,
    y: 0,
    radius: radius * 0.86,
    phase: spin * 0.55,
    palette: SPHERE_3D_BLUE,
    reduced,
    rings: 4,
    sparks: 14,
  });

  if (!reduced) c.globalCompositeOperation = 'lighter';
  glare(c, radius * 0.72, 0.55);
  drawShockRing3D(c, 0, 0, radius * 1.82, radius * 0.62, spin * 0.16, '#1f6eff', '#c4f4ff', 2.8, 0.86);
  if (!reduced) drawShockRing3D(c, 0, 0, radius * 1.48, radius * 0.46, -spin * 0.2 + 0.7, '#58c0ff', '#ffffff', 1.9, 0.72);
  gatheringLights(c, age * 1.4, radius * 1.15, (age * 2.5) % 1, reduced);
}
