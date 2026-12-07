import { skillTexture } from './skill-textures';
import { decay, disc, seed01, shard, TAU, unit, type Canvas } from './technique-brush';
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

function plasmaRibbon(c: Canvas, length: number, y: number, width: number, drift: number, light: boolean): void {
  const ink = c.createLinearGradient(-length, 0, 10, 0);
  ink.addColorStop(0, '#122c8700');
  ink.addColorStop(0.38, light ? '#1539d6bb' : '#101d9c76');
  ink.addColorStop(0.77, light ? '#3478ffef' : '#1e43f5de');
  ink.addColorStop(1, light ? '#8cdbffd8' : '#264cffaa');
  c.fillStyle = ink;
  c.beginPath();
  c.moveTo(14, y + width * 0.1);
  c.quadraticCurveTo(-length * 0.21, y - width * 0.85, -length * 0.42, y - width * 0.26 + drift);
  c.bezierCurveTo(-length * 0.74, y + drift - width * 0.26, -length * 0.78, y - width * 0.56, -length, y + drift * 0.06);
  c.quadraticCurveTo(-length * 0.73, y + width * 0.38, -length * 0.65, y + width * 0.91 + drift * 0.68);
  c.quadraticCurveTo(-length * 0.45, y + width * 0.34 + drift, -length * 0.36, y + width * 0.65);
  c.quadraticCurveTo(-length * 0.19, y + width * 0.85, 14, y + width * 0.1);
  c.fill();
}

export function drawBlueFlameTrail(c: Canvas, x: number, y: number, facing: Facing, speed: number, frame: number): void {
  const velocity = unit(speed / 950);
  const length = 56 + velocity * 115;
  const flame = blueTexture();
  const seconds = frame / 60;
  c.save();
  c.translate(x - facing * 9, y - 45);
  c.scale(facing, 1);
  c.globalAlpha *= 0.45 + 0.51 * velocity;
  if (flame === undefined) {
    // Asymmetric fat ribbons give the darker colored trail a silhouette even without its bitmap.
    for (let i = 0; i < 7; i++) {
      const wave = Math.sin(seconds * 24 + i * 2.25);
      const lane = (i - 3) * 7.3;
      plasmaRibbon(c, length * (0.63 + 0.42 * seed01(i + 37)), lane, 7 + 6 * seed01(i + 142), wave * (9 + i * 1.2), i === 2 || i === 4);
    }
  } else {
    const flit = seconds * 10.8;
    const phase = Math.floor(flit);
    const stretch = 54 + Math.sin(seconds * 17) * 6;
    blueCell(c, flame, 1, phase % 2, -length, -stretch / 2, length + 15, stretch, flit - phase);
  }

  for (let i = 0; i < 6; i++) {
    const travel = (seconds * (1 + i * 0.11) + seed01(i + 49)) % 1;
    const spread = 8 + travel * 17;
    const x = -11 - travel * length * 0.9;
    const y = (seed01(i + 523) * 2 - 1) * spread;
    c.save();
    c.globalAlpha *= (1 - travel) * 0.87;
    shard(c, x, y, -8 - 13 * travel, y * 0.16, 0.21, i < 2 ? ICE : COBALT);
    c.restore();
  }
  c.restore();
}

function glare(c: Canvas, radius: number, brightness: number): void {
  const aura = c.createRadialGradient(0, 0, radius * 0.28, 0, 0, radius * 1.85);
  aura.addColorStop(0, '#183dff');
  aura.addColorStop(0.46, '#0927e5aa');
  aura.addColorStop(0.73, '#07196f50');
  aura.addColorStop(1, '#07057800');
  disc(c, 0, 0, radius * 1.85, radius * 1.78, aura);
  if (brightness <= 0) return;

  c.save();
  c.globalAlpha *= brightness;
  const white = c.createRadialGradient(-radius * 0.07, -radius * 0.14, radius * 0.17, 0, 0, radius);
  white.addColorStop(0, '#fcffff');
  white.addColorStop(0.43, '#e7fcff');
  white.addColorStop(0.6, '#b9efff');
  white.addColorStop(0.82, '#3589ff');
  white.addColorStop(1, '#1846f000');
  disc(c, 0, 0, radius, radius * 0.98, white);
  c.restore();
}

function flareTongue(c: Canvas, radius: number, spin: number, index: number): void {
  const random = seed01(index + 211);
  const breath = 0.92 + 0.12 * Math.sin(spin * 2 + index);
  const r = radius * (0.84 + random * 0.62) * breath;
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
  c.strokeStyle = index === 1 ? '#367dffaf' : '#255aff91';
  c.lineWidth = 0.6 + r * 0.038;
  c.beginPath();
  c.moveTo(-r * 0.57, -r * 0.85);
  c.bezierCurveTo(-r * 0.08, -r * 0.77, r * 0.59, -r * 0.86, r * 0.54, -r * 0.28);
  c.stroke();
  c.restore();
}

function gatheringLights(c: Canvas, age: number, radius: number, merge: number, reduced: boolean): void {
  const count = reduced ? 5 : 8;
  const rotation = reduced ? -0.45 : age * -13;
  for (let i = 0; i < count; i++) {
    const offset = seed01(i + 193);
    const phase = unit((merge - offset * 0.24) / 0.76);
    const a = rotation + ((i + offset * 0.33) / count) * TAU - phase * 1.1;
    const reach = radius * (1.18 + 0.38 * offset - 1.21 * phase);
    const x = Math.cos(a) * reach;
    const y = Math.sin(a) * reach * 0.82;
    const size = (1.7 + offset * 1.9) * (1 - phase * 0.52);
    c.save();
    c.globalAlpha *= (1 - phase) ** 0.63;
    disc(c, x, y, size * 2.6, size * 2.45, '#204dffa8');
    disc(c, x, y, size * 1.5, size * 1.36, '#49adffdc');
    disc(c, x, y, size, size * 0.92, i % 3 === 0 ? '#f2ffff' : ICE);
    if (!reduced) shard(c, x, y, -Math.sin(a) * (11 + offset * 21), Math.cos(a) * (8 + offset * 12), 0.08, '#276affba');
    c.restore();
  }
}

export function drawBlueHoverCharge(c: Canvas, amount: number, reduced: boolean): void {
  const charge = unit((amount - 0.14) / 0.86);
  if (charge <= 0) return;
  c.save();
  c.translate(4, -3);
  // Keep the gathering light small enough for both raised fingers and the face to read.
  c.globalAlpha *= charge ** 0.66 * (reduced ? 0.67 : 0.91);
  glare(c, 3 + charge * 5, unit((charge - 0.39) / 0.61));
  gatheringLights(c, amount * 0.18, 9 + 6 * charge, charge * 0.7, reduced);
  c.restore();
}

export function drawLapseBlue(c: Canvas, fx: Effect, reduced: boolean): void {
  const t = unit(fx.progress);
  const marker = fx.waveHead;
  if (marker !== undefined) {
    c.translate(marker.x, marker.y);
    c.scale(fx.facing, 1);
    const travel = unit(t * 7.5);
    c.globalAlpha *= reduced ? 0.79 : 0.94;
    if (!reduced) {
      plasmaRibbon(c, 24 + 28 * travel, -3, 9, -7, false);
      plasmaRibbon(c, 18 + 20 * travel, 3, 6, 4, true);
    }
    glare(c, 6 + travel * 5, 0.86);
    return;
  }

  // Match the visual seam exactly to the last position of the traveling seed and fade every layer together.
  const age = unit((t - 16 / 120) / (1 - 16 / 120));
  const gather = unit(age / 0.25);
  const disperse = decay(t, 0.72, 0.28);
  if (disperse <= 0) return;
  const radius = (10 + 27 * (1 - (1 - gather) ** 1.55)) * (0.32 + 0.68 * disperse);
  c.translate(fx.x + fx.w * 0.5, fx.y + fx.h * 0.5);
  // The engine publishes a stable hold. Only the last 28% is a visual release.
  c.globalAlpha = (reduced ? 0.78 : 0.99) * disperse ** 0.78;
  const spin = reduced ? -0.58 : -age * 15.1;
  const flame = blueTexture();
  const outer = radius * (0.8 + gather * 0.55);
  c.save();
  c.scale(fx.facing, 1);
  if (flame === undefined) {
    for (let i = 0; i < (reduced ? 3 : 4); i++) flareTongue(c, outer, spin, i);
  } else {
    const size = outer * 3.26;
    const wing = 1 + Math.sin(age * 35) * 0.057;
    const blend = reduced ? 0 : (1 - Math.cos(age * 31)) * 0.5;
    c.rotate(spin * 0.94);
    c.scale(wing, 1 / wing);
    blueCell(c, flame, 0, 0, -size / 2, -size / 2, size, size, blend);
  }
  c.restore();

  const coreOpacity = unit((age - 0.055) / 0.13);
  c.save();
  const deep = c.createRadialGradient(0, 0, 0, 0, 0, radius * 0.83);
  deep.addColorStop(0, '#030a31');
  deep.addColorStop(0.64, INDIGO);
  deep.addColorStop(1, '#0a1b8100');
  disc(c, 0, 0, radius * 0.83, radius * 0.81, deep);
  c.restore();
  glare(c, radius * (0.79 + 0.25 * coreOpacity), coreOpacity);
  if (gather < 0.98) gatheringLights(c, age, radius, unit((gather - 0.11) / 0.89), reduced);
}
