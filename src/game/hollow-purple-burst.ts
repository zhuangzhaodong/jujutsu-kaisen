import type { PurplePalette } from './hollow-purple-particles';
import { decay, disc, easeOut, seed01, shard, TAU, unit, type Canvas } from './technique-brush';

export const VIOLET_PALETTE: PurplePalette = {
  center: '#fff8ff',
  lit: '#f9b8ff',
  body: '#d838ff',
  dark: '#5b13b8',
  haze: '#38098200',
};

export const BLUE_PALETTE: PurplePalette = {
  center: '#f2feff',
  lit: '#7ce4ff',
  body: '#1e7bff',
  dark: '#0e32a8',
  haze: '#0a1c6b00',
};

export const RED_PALETTE: PurplePalette = {
  center: '#fff6e4',
  lit: '#ffad70',
  body: '#ff2c3c',
  dark: '#b80e24',
  haze: '#6b071800',
};

function drawStarGlint(c: Canvas, x: number, y: number, span: number, tilt: number, color: string): void {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  const w = Math.max(1.8, span * 0.12);
  c.fillStyle = color;
  for (let i = 0; i < 2; i++) {
    c.rotate(Math.PI * 0.5);
    c.beginPath();
    c.moveTo(-span, 0);
    c.quadraticCurveTo(-w, -w * 0.32, 0, -w);
    c.quadraticCurveTo(w, -w * 0.32, span, 0);
    c.quadraticCurveTo(w, w * 0.32, 0, w);
    c.quadraticCurveTo(-w, w * 0.32, -span, 0);
    c.closePath();
    c.fill();
  }
  c.restore();
}

export function drawEnergySphere(
  c: Canvas,
  x: number,
  y: number,
  radius: number,
  tint: PurplePalette,
  phase: number,
  reduced: boolean,
  singularity = false,
): void {
  c.save();
  const baseAlpha = c.globalAlpha;

  // 1. Deep volumetric bloom halo.
  if (!reduced) c.globalCompositeOperation = 'lighter';
  const bloomR = radius * (singularity ? 2.55 : 2.25);
  const aura = c.createRadialGradient(x, y, radius * 0.25, x, y, bloomR);
  aura.addColorStop(0, tint.lit + 'dd');
  aura.addColorStop(0.28, tint.body + 'cc');
  aura.addColorStop(0.56, tint.dark + '76');
  aura.addColorStop(1, tint.haze);
  disc(c, x, y, bloomR, bloomR, aura);

  // 2. Swirling turbulent outer plasma lobes.
  if (!reduced) {
    const lobeCount = singularity ? 4 : 3;
    for (let i = 0; i < lobeCount; i++) {
      const a = phase * (i % 2 === 0 ? 1.15 : -0.9) + (i * TAU) / lobeCount;
      const sx = x + Math.cos(a) * radius * 0.3;
      const sy = y + Math.sin(a) * radius * 0.26;
      const lr = radius * (1.28 + 0.16 * Math.sin(phase * 1.4 + i));
      const plasma = c.createRadialGradient(sx, sy, radius * 0.24, sx, sy, lr);
      plasma.addColorStop(0, tint.lit + 'b8');
      plasma.addColorStop(0.45, tint.body + '99');
      plasma.addColorStop(1, tint.haze);
      disc(c, sx, sy, lr * 1.12, lr * 0.96, plasma);
    }
  }

  // 3. Back gyroscopic orbital energy rings.
  const rings = reduced ? 1 : singularity ? 3 : 2;
  for (let i = 0; i < rings; i++) {
    const tilt = (i === 0 ? 0.36 : i === 1 ? -0.58 : 1.05) + (reduced ? 0 : Math.sin(phase * 0.4 + i) * 0.16);
    const rx = radius * (1.28 + i * 0.28);
    const ry = radius * (0.34 + i * 0.08);
    const spin = phase * (i % 2 === 0 ? 1.7 : -1.35) + i * 2.1;
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    c.globalAlpha = baseAlpha * (0.74 - i * 0.16);
    c.strokeStyle = i === 0 ? tint.lit : tint.body;
    c.lineWidth = (singularity ? 3.2 : 2.3) - i * 0.45;
    c.beginPath();
    c.ellipse(0, 0, rx, ry, 0, spin, spin + TAU * 0.78);
    c.stroke();
    // Bright orbital energy spark riding the ring.
    const nx = Math.cos(spin + TAU * 0.78) * rx;
    const ny = Math.sin(spin + TAU * 0.78) * ry;
    disc(c, nx, ny, 3.6, 3.6, '#ffffff');
    c.restore();
  }

  // 4. Dark singularity event-horizon silhouette (signature JJK Hollow Purple high-contrast look).
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = baseAlpha;
  if (singularity) {
    const horizon = c.createRadialGradient(x, y, radius * 0.56, x, y, radius * 1.18);
    horizon.addColorStop(0, '#18043000');
    horizon.addColorStop(0.68, '#16032fe6');
    horizon.addColorStop(0.86, tint.body + 'ee');
    horizon.addColorStop(1, tint.haze);
    disc(c, x, y, radius * 1.18, radius * 1.18, horizon);
  }

  // 5. Incandescent 3D-shaded core sphere with energetic wobbly contour.
  const core = c.createRadialGradient(x - radius * 0.26, y - radius * 0.26, 1, x, y, radius * 1.02);
  core.addColorStop(0, '#ffffff');
  core.addColorStop(0.42, tint.center);
  core.addColorStop(0.74, tint.lit);
  core.addColorStop(0.94, tint.body);
  core.addColorStop(1, tint.dark);
  c.fillStyle = core;
  c.beginPath();
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * TAU;
    const wobble = reduced ? 1 : 0.94 + 0.055 * Math.sin(a * 4 + phase * 1.5) + 0.042 * Math.sin(a * 7 - phase * 1.9) + (i % 4 === 0 ? 0.045 : 0);
    const px = x + Math.cos(a) * radius * wobble;
    const py = y + Math.sin(a) * radius * wobble;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
  c.fill();

  // 6. Crisp inner specular rim + chromatic lens star glint.
  if (!reduced) c.globalCompositeOperation = 'lighter';
  c.strokeStyle = '#ffffffcc';
  c.lineWidth = Math.max(1.4, radius * 0.065);
  c.beginPath();
  c.arc(x, y, radius * 0.88, -Math.PI * 0.82, -Math.PI * 0.12);
  c.stroke();

  c.globalAlpha = baseAlpha * (reduced ? 0.55 : 0.9);
  drawStarGlint(c, x, y, radius * (singularity ? 2.15 : 1.75), phase * 0.25, '#ffffffde');
  if (!reduced) drawStarGlint(c, x, y, radius * 1.32, -phase * 0.35 + Math.PI * 0.25, tint.lit + 'b5');
  c.restore();
}

export function drawOrbitalBridge(c: Canvas, ax: number, ay: number, bx: number, by: number, intensity: number, age: number, reduced: boolean): void {
  if (intensity <= 0.02) return;
  const dx = bx - ax;
  const dy = by - ay;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) return;
  const nx = -dy / dist;
  const ny = dx / dist;
  const arcs = reduced ? 1 : 3;

  c.save();
  if (!reduced) c.globalCompositeOperation = 'lighter';
  c.globalAlpha *= intensity;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (let a = 0; a < arcs; a++) {
    const step = Math.floor(age * 0.65) + a * 17;
    const grad = c.createLinearGradient(ax, ay, bx, by);
    grad.addColorStop(0, '#5cd6ff');
    grad.addColorStop(0.5, '#f294ff');
    grad.addColorStop(1, '#ff4558');
    c.beginPath();
    c.moveTo(ax, ay);
    const segments = 6;
    for (let s = 1; s < segments; s++) {
      const t = s / segments;
      const jitter = (seed01(step * 13.7 + s * 29.1 + a * 7.3) - 0.5) * dist * 0.36;
      c.lineTo(ax + dx * t + nx * jitter, ay + dy * t + ny * jitter);
    }
    c.lineTo(bx, by);
    c.strokeStyle = grad;
    c.lineWidth = a === 0 ? 5.2 : 3.2;
    c.stroke();
    c.strokeStyle = '#ffffff';
    c.lineWidth = a === 0 ? 1.8 : 1.1;
    c.stroke();
  }
  c.restore();
}

export function drawFusionFlash(c: Canvas, x: number, y: number, progress: number, reduced: boolean): void {
  const t = unit(progress);
  if (t <= 0 || t >= 1) return;
  const expand = easeOut(t);
  const fade = decay(t, 0.08, 0.92) ** 1.45;
  c.save();
  if (!reduced) c.globalCompositeOperation = 'lighter';
  c.globalAlpha *= fade * (reduced ? 0.55 : 0.96);

  // Expanding dual-tone shockwave ring.
  const r = 16 + expand * (reduced ? 66 : 112);
  c.strokeStyle = '#e98aff';
  c.lineWidth = (reduced ? 3 : 6.5) * (1 - t) + 1;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.stroke();

  if (!reduced) {
    c.strokeStyle = '#6ce0ff';
    c.lineWidth = 3.2 * (1 - t) + 0.6;
    c.beginPath();
    c.ellipse(x, y, r * 1.16, r * 0.54, 0.42, 0, TAU);
    c.stroke();
    c.strokeStyle = '#ff5068';
    c.beginPath();
    c.ellipse(x, y, r * 1.16, r * 0.54, -0.42, 0, TAU);
    c.stroke();
  }

  // Anamorphic cross flash.
  drawStarGlint(c, x, y, (reduced ? 54 : 118) * (0.4 + expand * 0.8), t * 0.4, '#ffffff');
  c.restore();
}

export function drawPurpleExplosion(c: Canvas, x: number, y: number, t: number, seed: number, reduced: boolean): void {
  const p = unit(t);
  if (p <= 0 || p >= 1) return;
  const expand = easeOut(p * 1.28);
  const fade = decay(p, 0.05, 0.95) ** 1.35;
  const maxR = reduced ? 132 : 246;
  const baseAlpha = c.globalAlpha;

  c.save();
  // 1. Dark singularity flash ring at detonation onset for dramatic anime impact contrast.
  if (!reduced && p < 0.28) {
    const darkT = p / 0.28;
    const darkR = 46 + easeOut(darkT) * 112;
    c.globalAlpha = baseAlpha * (1 - darkT) ** 1.3 * 0.72;
    c.strokeStyle = '#170430';
    c.lineWidth = 18 * (1 - darkT) + 3;
    c.beginPath();
    c.arc(x, y, darkR, 0, TAU);
    c.stroke();
  }

  if (!reduced) c.globalCompositeOperation = 'lighter';

  // 2. Multi-layer expanding shockwaves (primary blast ring + tilted 3D energy rings + ground wave).
  const ringR = 34 + expand * maxR;
  c.globalAlpha = baseAlpha * fade * (reduced ? 0.68 : 0.95);
  c.strokeStyle = '#f8c4ff';
  c.lineWidth = (reduced ? 4 : 9.5) * (1 - p) + 1.2;
  c.beginPath();
  c.arc(x, y, ringR, 0, TAU);
  c.stroke();

  c.strokeStyle = '#c83cff';
  c.lineWidth = (reduced ? 2.5 : 5.5) * (1 - p) + 1;
  c.beginPath();
  c.arc(x, y, ringR * 0.76, 0, TAU);
  c.stroke();

  if (!reduced) {
    c.globalAlpha = baseAlpha * fade * 0.78;
    c.strokeStyle = '#6fe0ff';
    c.lineWidth = 4.2 * (1 - p) + 0.8;
    c.beginPath();
    c.ellipse(x, y, ringR * 1.14, ringR * 0.34, 0.34, 0, TAU);
    c.stroke();

    c.strokeStyle = '#ff4d6a';
    c.beginPath();
    c.ellipse(x, y, ringR * 1.08, ringR * 0.34, -0.34, 0, TAU);
    c.stroke();
  }

  // 3. Blinding starburst flash core during initial burst.
  if (p < 0.55) {
    const coreFade = (1 - p / 0.55) ** 1.5;
    const coreR = (reduced ? 66 : 126) * (0.45 + expand * 0.7);
    const coreGrad = c.createRadialGradient(x, y, 2, x, y, coreR);
    coreGrad.addColorStop(0, '#ffffff');
    coreGrad.addColorStop(0.28, '#ffe2ffea');
    coreGrad.addColorStop(0.62, '#dc4cff88');
    coreGrad.addColorStop(1, '#5b13b800');
    c.globalAlpha = baseAlpha * coreFade * (reduced ? 0.62 : 0.95);
    disc(c, x, y, coreR, coreR, coreGrad);
    drawStarGlint(c, x, y, coreR * 1.65, p * 0.5, '#ffffff');
    if (!reduced) drawStarGlint(c, x, y, coreR * 1.15, -p * 0.4 + Math.PI * 0.25, '#f28cff');
  }

  // 4. High-velocity radial plasma streaks (violet, magenta, cyan, crimson, white-hot).
  const paletteMix = ['#ffffff', '#f8b4ff', '#d838ff', '#62d8ff', '#ff4460', '#c05cff'] as const;
  const streakCount = reduced ? 10 : 34;
  for (let i = 0; i < streakCount; i++) {
    const s = seed + i * 31.73;
    const angle = (i / streakCount) * TAU + (seed01(s) - 0.5) * 0.26;
    const speed = 0.65 + seed01(s + 2) * 1.15;
    const dist = (22 + expand * maxR * speed) * (0.75 + seed01(s + 5) * 0.35);
    const vx = Math.cos(angle);
    const vy = Math.sin(angle) * 0.88;
    const px = x + vx * dist;
    const py = y + vy * dist;
    const len = (24 + seed01(s + 7) * 44) * (1 - p * 0.65);
    const color = paletteMix[i % paletteMix.length] ?? '#f8b4ff';
    c.globalAlpha = baseAlpha * fade * (0.55 + seed01(s + 9) * 0.45);
    shard(c, px, py, vx * len, vy * len, 0.52, color);
    if (!reduced && i % 2 === 0) shard(c, px, py, vx * len * 0.72, vy * len * 0.72, 0.2, '#ffffff');
  }

  // 5. Dense ballistic glowing spark orbs + twinkling star motes arcing outward with gravity.
  const orbCount = reduced ? 12 : 52;
  for (let i = 0; i < orbCount; i++) {
    const s = seed + 409 + i * 19.37;
    const angle = seed01(s) * TAU;
    const speed = 0.45 + seed01(s + 3) * 1.45;
    const travel = (1 - (1 - p) ** 2.35) * maxR * 1.12 * speed;
    const gravity = p * p * (36 + seed01(s + 11) * 44);
    const px = x + Math.cos(angle) * travel;
    const py = y + Math.sin(angle) * travel * 0.86 + gravity;
    const lifeFade = Math.max(0, 1 - p * (0.85 + seed01(s + 13) * 0.45));
    const twinkle = reduced ? 1 : 0.6 + 0.4 * Math.sin(p * 28 + i * 4.3);
    const r = (1.8 + seed01(s + 6) * 4.4) * (1 - p * 0.45);
    const color = paletteMix[(i + 1) % paletteMix.length] ?? '#d838ff';
    c.globalAlpha = baseAlpha * lifeFade * twinkle;
    disc(c, px, py, r * 2.5, r * 2.5, color + '5c');
    disc(c, px, py, r, r, i % 3 === 0 ? '#ffffff' : color);
  }

  // 6. Shattered-space crystalline energy fragments spinning outward.
  if (!reduced) {
    c.globalCompositeOperation = 'source-over';
    const shardCount = 16;
    for (let i = 0; i < shardCount; i++) {
      const s = seed + 911 + i * 47.1;
      const angle = (i / shardCount) * TAU + seed01(s) * 0.4;
      const dist = 24 + expand * maxR * (0.55 + seed01(s + 2) * 0.72);
      const px = x + Math.cos(angle) * dist;
      const py = y + Math.sin(angle) * dist * 0.82 + p * p * 26;
      const spin = p * (4 + seed01(s + 4) * 7) * (i % 2 === 0 ? 1 : -1);
      const sz = (5 + seed01(s + 8) * 9) * (1 - p * 0.52);
      c.save();
      c.translate(px, py);
      c.rotate(spin);
      c.globalAlpha = baseAlpha * fade * 0.88;
      c.fillStyle = i % 3 === 0 ? '#240748' : i % 3 === 1 ? '#e25aff' : '#7ae3ff';
      c.strokeStyle = '#ffffffcc';
      c.lineWidth = 1.1;
      c.beginPath();
      c.moveTo(0, -sz);
      c.lineTo(sz * 0.72, -sz * 0.15);
      c.lineTo(sz * 0.28, sz * 0.9);
      c.lineTo(-sz * 0.65, sz * 0.3);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    }
  }

  c.restore();
}
