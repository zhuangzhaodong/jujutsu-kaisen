import { drawCrossStarburst, drawShockRing3D } from './limitless-sakuga';
import { disc, seed01, shard, type Canvas } from './technique-brush';
import type { Facing, HeroId } from './types';

function drawCrescentRibbon(
  c: Canvas,
  radius: number,
  from: number,
  to: number,
  thickness: number,
  inkColor: string,
  midColor: string,
  rimColor: string,
): void {
  const steps = 16;
  const span = to - from;
  if (Math.abs(span) < 0.05) return;

  c.save();
  c.beginPath();
  for (let i = 0; i <= steps; i++) {
    const a = from + (i / steps) * span;
    const rOuter = radius + thickness * Math.sin((i / steps) * Math.PI);
    const px = Math.cos(a) * rOuter;
    const py = Math.sin(a) * rOuter;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  for (let i = steps; i >= 0; i--) {
    const a = from + (i / steps) * span;
    const taper = Math.sin((i / steps) * Math.PI) * 0.55;
    const rInner = Math.max(4, radius - thickness * taper);
    c.lineTo(Math.cos(a) * rInner, Math.sin(a) * rInner);
  }
  c.closePath();
  c.fillStyle = inkColor;
  c.fill();

  c.strokeStyle = midColor;
  c.lineWidth = Math.max(2, thickness * 0.42);
  c.lineCap = 'round';
  c.beginPath();
  c.arc(0, 0, radius + thickness * 0.35, from + 0.06, to - 0.06);
  c.stroke();

  c.strokeStyle = rimColor;
  c.lineWidth = Math.max(1.4, thickness * 0.18);
  c.beginPath();
  c.arc(0, 0, radius + thickness * 0.58, from + 0.08, to - 0.04);
  c.stroke();
  c.restore();
}

function drawYutaNormal(c: Canvas, stage: number, swing: number, fade: number, reduced: boolean): void {
  const radius = 84 + stage * 18;
  const tilt = stage === 1 ? -0.46 : stage === 2 ? 0.38 : -0.1;
  const sweep = 0.36 + 0.64 * Math.min(1, swing * 1.9);
  const from = -1.25;
  const to = from + 2.45 * sweep;

  c.save();
  c.rotate(tilt);
  c.globalAlpha = fade * (reduced ? 0.65 : 0.96);
  c.lineCap = 'round';

  // Razor-sharp charcoal ink bevel behind cold silver & pure-white iaido blade edge.
  c.strokeStyle = '#090c14d8';
  c.lineWidth = reduced ? 5 : 10 + stage * 2.5;
  c.beginPath();
  c.arc(0, 0, radius, from, to);
  c.stroke();

  c.strokeStyle = '#d4e0ef82';
  c.lineWidth = reduced ? 3.2 : 6.4;
  c.beginPath();
  c.arc(0, 0, radius + 2, from + 0.04, to);
  c.stroke();

  c.strokeStyle = '#ffffff';
  c.lineWidth = stage === 3 ? 3.2 : 2.3;
  c.beginPath();
  c.arc(0, 0, radius + 3.5, from + 0.06, to);
  c.stroke();

  // Secondary parallel steel trail & piercing speed needles.
  if (!reduced) {
    c.strokeStyle = '#f2f7ffcc';
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(-8, 4, radius * 0.84, from + 0.22, to - 0.06);
    c.stroke();

    const tipX = Math.cos(to) * radius;
    const tipY = Math.sin(to) * radius;
    shard(c, tipX - 18, tipY, 54 + stage * 14, -10, 0.24, '#ffffff');
    shard(c, 16, -8 + stage * 5, 68 + stage * 16, -6, 0.16, '#dbe6f5');
  }

  if (stage === 3) {
    // Finisher: huge reverse X-slash + gleaming pure-white tip starburst!
    drawCrescentRibbon(c, radius * 0.96, -1.1, -1.1 + 2.25 * sweep, 14, '#090c1488', '#cfdceb', '#ffffff');
    const tipX = Math.cos(to) * radius;
    const tipY = Math.sin(to) * radius;
    drawCrossStarburst(c, tipX, tipY, 64 * fade, 40 * fade, 4.5, '#cbd8ec', '#ffffff', 0.2, fade, reduced);
  }
  c.restore();
}

function drawGojoNormal(c: Canvas, stage: number, swing: number, fade: number, reduced: boolean): void {
  const spread = Math.min(1, swing * 1.9);
  c.save();
  c.globalAlpha = fade * (reduced ? 0.65 : 0.96);

  if (stage === 1 || stage === 3) {
    const reach = (stage === 3 ? 132 : 96) * (0.45 + 0.55 * spread);
    const halfH = stage === 3 ? 42 : 24;
    // Explosive high-contrast midnight-indigo & ice-white kinetic shock cone!
    const grad = c.createLinearGradient(-10, 0, reach, 0);
    grad.addColorStop(0, '#070c1c00');
    grad.addColorStop(0.35, '#0c1638d8');
    grad.addColorStop(0.75, '#8bb6ffdf');
    grad.addColorStop(1, '#ffffff');
    c.fillStyle = grad;
    c.beginPath();
    c.moveTo(-12, -halfH * 0.24);
    c.quadraticCurveTo(reach * 0.45, -halfH, reach, 0);
    c.quadraticCurveTo(reach * 0.45, halfH, -12, halfH * 0.24);
    c.closePath();
    c.fill();

    shard(c, 4, 0, reach * 1.06, 0, 0.34, '#ffffff');
    if (!reduced) {
      shard(c, 8, -14, reach * 0.84, -18, 0.22, '#070b1a');
      shard(c, 8, 14, reach * 0.84, 18, 0.22, '#070b1a');
    }
    drawShockRing3D(c, reach * 0.58, 0, 14 + spread * 14, 34 + spread * (stage === 3 ? 38 : 18), 0, '#5a8fff', '#ffffff', stage === 3 ? 4.4 : 3.0, fade);
    if (stage === 3 && !reduced) {
      drawShockRing3D(c, reach * 0.88, 0, 18 + spread * 18, 48 + spread * 46, 0, '#96d8ff', '#ffffff', 3.4, fade * 0.9);
      drawCrossStarburst(c, reach * 0.84, 0, 74 * fade, 46 * fade, 5.5, '#3b78ff', '#ffffff', 0, fade, false);
    }
  } else {
    // Stage 2: Giant wide roundhouse midnight-ink + ice-white crescent sweep!
    const from = -1.35;
    const to = from + 2.6 * spread;
    c.rotate(0.24);
    drawCrescentRibbon(c, 92, from, to, 26, '#060a18e2', '#4c7cff', '#eef8ff');
    if (!reduced) {
      shard(c, 24, -20, 78, -28, 0.26, '#ffffff');
      shard(c, 28, 18, 70, 22, 0.22, '#86bfff');
    }
  }
  c.restore();
}

function drawMegumiNormal(c: Canvas, stage: number, swing: number, fade: number, reduced: boolean): void {
  const spread = Math.min(1, swing * 1.9);
  const radius = 84 + stage * 18;
  const tilt = stage === 1 ? -0.34 : stage === 2 ? 0.36 : -0.14;
  const from = -1.3;
  const to = from + 2.55 * spread;

  c.save();
  c.rotate(tilt);
  c.globalAlpha = fade * (reduced ? 0.68 : 0.96);

  // Heavy liquid sumi-black shadow smear with crisp cold-silver cutting edge!
  drawCrescentRibbon(c, radius, from, to, 24 + stage * 4, '#05070ce8', '#222b3a', '#e8eef8');

  if (!reduced) {
    if (stage === 3) {
      drawCrescentRibbon(c, radius * 0.9, -from - 2.3 * spread, -from, 20, '#07090ee0', '#8c1428', '#ffffff');
      drawCrossStarburst(c, radius * 0.72, 0, 62 * fade, 38 * fade, 4.5, '#9eaec4', '#ffffff', 0.22, fade, false);
    }
    const drops = stage === 3 ? 10 : 6;
    for (let i = 0; i < drops; i++) {
      const s = stage * 47 + i * 19.3;
      const a = from + (to - from) * (0.2 + seed01(s) * 0.9);
      const r = radius + (seed01(s + 2) - 0.35) * 44;
      const dx = Math.cos(a) * r;
      const dy = Math.sin(a) * r;
      const inkTone = i % 4 === 0 ? '#a81830' : i % 3 === 0 ? '#e6edf6' : '#080a10';
      disc(c, dx, dy, 2.2 + seed01(s + 4) * 3.8, 2.2 + seed01(s + 4) * 3.8, inkTone);
      shard(c, dx, dy, Math.cos(a) * 28, Math.sin(a) * 24, 0.22, inkTone);
    }
  }
  c.restore();
}

function drawGetoNormal(c: Canvas, stage: number, swing: number, fade: number, reduced: boolean): void {
  const spread = Math.min(1, swing * 1.9);
  const radius = 84 + stage * 18;
  const tilt = stage === 1 ? -0.28 : stage === 2 ? 0.42 : 0.04;
  const from = -1.25;
  const to = from + 2.45 * spread;

  c.save();
  c.rotate(tilt);
  c.globalAlpha = fade * (reduced ? 0.66 : 0.96);

  // Obsidian-black & deep smoked-plum martial arc with pale ash-white edge!
  drawCrescentRibbon(c, radius, from, to, 26 + stage * 4, '#080510ea', '#442e5c', '#f0ecf8');

  if (stage === 3) {
    drawShockRing3D(c, radius * 0.46, 0, 18 + spread * 22, 46 + spread * 46, 0, '#5a3c7c', '#f4f0fa', 4.6, fade);
    if (!reduced) {
      drawShockRing3D(c, radius * 0.72, 0, 22 + spread * 24, 58 + spread * 54, 0, '#2a1c3c', '#ffffff', 3.4, fade * 0.85);
      drawCrossStarburst(c, radius * 0.68, 0, 68 * fade, 44 * fade, 5, '#684a8c', '#ffffff', 0.1, fade, false);
    }
  }
  if (!reduced) {
    for (let i = 0; i < 6; i++) {
      const s = stage * 31 + i * 29.1;
      const a = from + (to - from) * (0.25 + seed01(s) * 0.8);
      const r = radius + seed01(s + 2) * 30;
      shard(c, Math.cos(a) * r, Math.sin(a) * r, Math.cos(a) * 34, Math.sin(a) * 26, 0.24, i % 2 === 0 ? '#ebe6f5' : '#1b1328');
    }
  }
  c.restore();
}

/**
 * Exaggerated dark high-contrast anime normal-attack VFX for all 4 sorcerers across all 3 combo stages.
 */
export function drawNormalAttackVfx(c: Canvas, heroId: HeroId, x: number, y: number, facing: Facing, stage: number, swing: number, reduced: boolean): void {
  const fade = (1 - Math.min(1, Math.max(0, swing))) ** 1.38;
  if (fade <= 0.02) return;

  c.save();
  c.translate(x + facing * (22 + stage * 6), y - 58);
  c.scale(facing, 1);

  switch (heroId) {
    case 'yuta':
      drawYutaNormal(c, stage, swing, fade, reduced);
      break;
    case 'gojo':
      drawGojoNormal(c, stage, swing, fade, reduced);
      break;
    case 'megumi':
      drawMegumiNormal(c, stage, swing, fade, reduced);
      break;
    case 'geto':
      drawGetoNormal(c, stage, swing, fade, reduced);
      break;
  }

  c.restore();
}

/**
 * Backwards-compatible helper forwarding Yuta's exaggerated razor-white katana trace.
 */
export function drawKatanaTrace(c: Canvas, x: number, y: number, facing: number, stage: number, swing: number, reduced: boolean): void {
  drawNormalAttackVfx(c, 'yuta', x, y, facing === -1 ? -1 : 1, stage, swing, reduced);
}
