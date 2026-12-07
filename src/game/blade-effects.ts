import { crescent, decay, easeOut, line, ring, seed01, shard, unit, type Canvas } from './technique-brush';
import type { Effect } from './types';

function turningCut(c: Canvas, fx: Effect, t: number, reduced: boolean): void {
  const arc = Math.min(fx.w * 0.96, 225);
  const drive = reduced ? 1 : 0.46 + 0.54 * easeOut(t * 9.3);
  const tilt = reduced ? 0 : 0.13 - easeOut(t * 4) * 0.32;
  c.translate(fx.x + fx.w / 2, fx.y + fx.h * 0.54);
  c.scale(fx.facing, 1);
  c.rotate(tilt);
  c.globalAlpha *= decay(t, 0.18, 0.57);
  const front = 29 + drive * 11;
  crescent(c, arc * drive, front, '#142f50', 0.73);
  crescent(c, arc * drive, front, '#61a9ee', 0.42);
  crescent(c, arc * drive * 0.98, front, '#f1fbff', 0.16);
  const returning = reduced ? 0.87 : 0.43 + 0.57 * easeOut((t - 0.04) * 7.5);
  c.rotate(Math.PI);
  c.translate(7 * (1 - returning), -4);
  c.globalAlpha *= returning * 0.86;
  crescent(c, arc * returning * 0.87, 22 + returning * 11, '#568ec4', 0.42);
  crescent(c, arc * returning * 0.86, 22 + returning * 11, '#e8f3ff', 0.14);
}

function dashCut(c: Canvas, fx: Effect, t: number, reduced: boolean): void {
  const launch = easeOut(t * 7);
  const center = fx.w * (reduced ? 0.52 : 0.21 + launch * 0.37);
  const span = fx.w * (0.62 + launch * 0.33);
  c.translate(fx.facing === 1 ? fx.x : fx.x + fx.w, fx.y + fx.h / 2 + 18);
  c.scale(fx.facing, 1);
  c.globalAlpha *= decay(t, 0.16, 0.39);
  c.translate(center, 0);
  c.rotate(-0.16 - launch * 0.16);
  crescent(c, span, 29 + launch * 8, '#3d1b34', 0.67);
  crescent(c, span, 27 + launch * 8, '#f9a0b2', 0.36);
  crescent(c, span * 0.99, 27 + launch * 8, '#fff9ed', 0.15);
  for (let i = 0; i < (reduced ? 2 : 6); i++) {
    const z = seed01(i * 11 + fx.id);
    shard(c, (z - 0.5) * span * 0.86, -37 * z - 8, 32 + 29 * z, -6 * z, 0.1, i % 2 === 0 ? '#ffe0e3' : '#bd527e');
  }
}

function voiceRings(c: Canvas, fx: Effect, t: number, reduced: boolean): void {
  c.translate(fx.x + fx.w / 2 + fx.facing * 18, fx.y + fx.h * 0.45);
  c.globalAlpha *= decay(t, 0.24, 0.69);
  for (const side of [-1, 1] as const) {
    c.save();
    c.scale(side, 1);
    for (let i = 0; i < (reduced ? 2 : 3); i++) {
      const pulse = reduced ? 0.62 - i * 0.19 : easeOut(Math.max(0, t - i * 0.08) * 2.9);
      const size = 16 + 38 * pulse;
      const x = 19 + fx.w * ((side === fx.facing ? 0.37 : 0.32) * pulse + i * 0.041);
      ring(c, x, 0, 9 + 12 * pulse, size, -1.32, 1.33, '#7d3e73', 7 - i * 0.8);
      ring(c, x + 2, 0, 8 + 12 * pulse, size, -1.2, 1.2, i === 0 ? '#fff4ec' : '#eda8d5', 3 - i * 0.5);
      const interruption = size * 0.76;
      line(c, x + 3, -interruption, x + 19 + pulse * 6, -interruption, '#efb8e2', 1.9);
      line(c, x + 3, interruption, x + 19 + pulse * 6, interruption, '#efb8e2', 1.9);
    }
    c.restore();
  }
}

function embeddedSwords(c: Canvas, fx: Effect, t: number, reduced: boolean): void {
  const range = fx.w * 0.47;
  const mid = fx.x + fx.w / 2;
  const foot = fx.y + fx.h - 17;
  const canvasAlpha = c.globalAlpha;
  const count = reduced ? 4 : 9;
  for (let i = 0; i < count; i++) {
    const z = seed01(i * 7 + fx.id);
    const launch = reduced ? 1 : 0.29 + 0.71 * easeOut((t - z * 0.13) * 10);
    const height = (27 + 52 * z) * launch;
    const x = mid + (i / (count - 1) - 0.5) * range * 1.94;
    const y = foot - 3 - z * 13;
    c.save();
    c.globalAlpha = canvasAlpha * (0.68 + 0.26 * z) * decay(t, 0.73, 0.27);
    c.translate(x, y);
    c.rotate((z - 0.43) * 0.64);
    line(c, 0, 2, 0, -height, '#242942', 7.8);
    shard(c, 0, 0, 0.7, -height * 0.8, 0.12, '#d8e7f2');
    line(c, 0, 0, 1, -height * 0.76, '#b8d9f2', 2.2);
    line(c, -8, -height * 0.79, 8, -height * 0.79, '#bbb3d0', 3.2);
    line(c, 0, -height * 0.81, 0, -height, '#ccc3d7', 3.3);
    c.restore();
  }
  const flash = decay(t, 0.11, 0.33);
  if (flash <= 0) return;
  for (const side of [-1, 1] as const) {
    c.save();
    c.globalAlpha = canvasAlpha * flash * (reduced ? 0.32 : 0.69);
    c.translate(mid + side * range * 0.12, foot - 42 - side * 14);
    c.rotate(side * (0.19 + 0.1 * flash));
    crescent(c, range * 1.57, 38, '#7b99cb', 0.46);
    crescent(c, range * 1.52, 38, '#eff8ff', 0.17);
    c.restore();
  }
}

export function drawBladeAccent(c: Canvas, fx: Effect, reduced: boolean): void {
  if (fx.skillId === undefined) return;
  const t = unit(fx.progress);
  switch (fx.skillId) {
    case 'yuta-sweep':
      turningCut(c, fx, t, reduced);
      break;
    case 'yuta-dash':
      dashCut(c, fx, t, reduced);
      break;
    case 'yuta-speech':
      voiceRings(c, fx, t, reduced);
      break;
    case 'yuta-domain':
      embeddedSwords(c, fx, t, reduced);
      break;
  }
}
