import { bolt, coil, crescent, decay, disc, easeOut, ring, seed01, shard, TAU, unit, type Canvas } from './technique-brush';
import type { Effect } from './types';

export function drawSummonEntrance(c: Canvas, fx: Effect, x: number, base: number, reduced: boolean): void {
  const firstFrames = decay(fx.progress, 0.045, 0.24);
  if (firstFrames <= 0) return;
  if (fx.summon !== 'dogs' && fx.summon !== 'dogs-white' && fx.summon !== 'nue' && fx.summon !== 'spirit') return;
  const reveal = reduced ? 1 : 0.68 + 0.32 * easeOut(fx.progress * 22);
  const spirit = fx.summon === 'spirit';
  const bird = fx.summon === 'nue';
  const whiteDog = fx.summon === 'dogs-white';
  const width = (spirit ? 38 : 62) * reveal;
  const y = base + (bird ? -32 : 3);
  c.save();
  c.globalAlpha *= firstFrames * 0.91;
  c.translate(x, y);
  c.scale(fx.facing, 1);
  if (bird) {
    shadowLick(c, width * 1.1, 22 * reveal, '#050609cc');
    if (!reduced) {
      for (let i = 0; i < 6; i++) {
        const z = seed01(fx.id + i * 11);
        shard(c, (z - 0.5) * width * 1.4, -22 + z * 28, 18 * (z - 0.3), -12 - z * 18, 0.25, i % 2 === 0 ? '#c45222' : '#06070a');
      }
    }
  } else if (spirit) {
    const tilt = reduced ? -0.7 : -0.7 + fx.progress * 14;
    disc(c, 0, -17, width * 0.69, width * 0.71, '#15101f');
    coil(c, width * 1.18, width * 0.26, tilt - 1.6, 3.48, 0.66, '#583368', 6.2);
    coil(c, width * 1.22, width * 0.27, tilt - 1.4, 3.5, 0.66, '#d59af0', 2.15);
    ring(c, -5, -3, width, 13, 0.18, 2.92, '#a164c6', 2.2);
    if (!reduced) {
      for (let i = 0; i < 5; i++) {
        const theta = (i * TAU) / 5 + tilt;
        disc(c, Math.cos(theta) * width, Math.sin(theta) * width * 0.65 - 8, 2 + i * 0.39, 1.7, i % 2 === 0 ? '#da9be7' : '#2d203e');
      }
    }
  } else {
    // Black Dog / White Dog erupting from splashing liquid shadow ink (no crisp wireframe ring!)
    shadowLick(c, width * 1.35, 24 * reveal, whiteDog ? '#1d2530cc' : '#040508ee');
    for (let i = 0; i < (reduced ? 4 : 9); i++) {
      const z = seed01(fx.id + i * 6);
      const px = (z - 0.5) * width * 1.85;
      const color = whiteDog ? (i % 4 === 0 ? '#df2036' : i % 2 === 0 ? '#eef4fa' : '#1c2430') : i % 4 === 0 ? '#df2036' : i % 3 === 0 ? '#eaefed' : '#050609';
      shard(c, px, -3 - i * 2.2, (z - 0.5) * 32, -26 - 24 * z, 0.3, color);
    }
  }
  c.restore();
}

function shadowLick(c: Canvas, width: number, height: number, color: string): void {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(-width, 2);
  c.bezierCurveTo(-0.43 * width, -height * 0.55, -0.64 * width, -height * 1.36, -0.46 * width, -height * 1.17);
  c.bezierCurveTo(-0.18 * width, -0.97 * height, -0.14 * width, -height * 0.34, 0.32 * width, -height * 0.74);
  c.bezierCurveTo(0.62 * width, -height * 1.92, 0.87 * width, -height * 1.42, width, -height * 0.16);
  c.bezierCurveTo(0.74 * width, height * 0.13, 0.45 * width, height * 0.57, -width, 2);
  c.fill();
}

function shadowTide(c: Canvas, fx: Effect, t: number, reduced: boolean): void {
  const x = fx.x + fx.w / 2;
  const y = fx.y + fx.h - 17;
  const chain = fx.skillId === 'megumi-combination';
  const reach = fx.w * (reduced ? 0.46 : 0.31 + 0.18 * easeOut(t * 8));
  c.globalAlpha *= decay(t, 0.79, 0.21) * (reduced ? 0.61 : 0.84);
  c.save();
  c.translate(x, y + 4);
  shadowLick(c, reach, chain ? 26 : 17, '#0a0617');
  ring(c, 0, 0, reach * 0.95, 8 + (chain ? 5 : 0), 0.14, 2.87, '#7353b9', 1.8);
  c.restore();
  for (let i = 0; i < (reduced ? 3 : 10); i++) {
    const z = seed01(fx.id + i * 32);
    const eruption = reduced ? 0.22 : Math.sin(((t * (chain ? 3.4 : 2.5) + z * 1.35) % 1) * Math.PI) ** 3;
    const push = (z - 0.5) * reach * 1.92 + (reduced ? 0 : Math.sin(t * TAU * 1.5 + z * 7) * 12);
    const rise = (12 + z * (chain ? 56 : 32)) * eruption;
    if (rise < 1) continue;
    c.save();
    c.translate(x + push, y - rise * 0.35);
    c.rotate((z - 0.5) * (chain ? 0.47 : 0.24));
    shadowLick(c, 19 + z * 20, rise, '#10091f');
    crescent(c, 32 + z * 20, rise, chain ? '#9e78e9' : '#6f4cc2', 0.13);
    if (!reduced && eruption > 0.6) shard(c, 14, -rise, 15, -rise * 0.53, 0.3, '#352252');
    c.restore();
  }
  if (chain) {
    const link = decay(t, 0.09, 0.22);
    c.globalAlpha *= link;
    for (const side of [-1, 1] as const) {
      const px = x + side * reach * 0.54;
      ring(c, px, y - 1, 25 + 28 * link, 7 + 3 * link, 0.02, TAU, '#8261bd', 3.4);
      if (!reduced) bolt(c, px - side * 12, y - 32, side * 49, 28, fx.id + side * 4, '#6238ad', '#d1beff');
    }
  }
}

function curseRelease(c: Canvas, fx: Effect, t: number, reduced: boolean): void {
  const surge = reduced ? 0.78 : easeOut(t * 4.3);
  const x = (0.21 + surge * 0.7) * fx.w;
  const height = (12 + surge * 20) * decay(t, 0.38, 0.62);
  c.globalAlpha *= decay(t, 0.24, 0.55);
  c.fillStyle = '#23132d';
  c.beginPath();
  c.moveTo(Math.max(5, x - fx.w * (0.14 + 0.43 * surge)), -3);
  c.quadraticCurveTo(x * 0.87, -height * 1.26, x + 12, -height * 0.25);
  c.quadraticCurveTo(x * 0.99, height, Math.max(5, x - fx.w * (0.14 + 0.43 * surge)), 3);
  c.fill();
  ring(c, x, 1, 8 + surge * 8, height, -1.25, 1.28, '#5d286a', 9.1);
  ring(c, x + 1, 1, 8 + surge * 8, height, -1.14, 1.19, '#e992e6', 3.4);
  ring(c, x * 0.77, 1, 6 + surge * 6, height * 0.66, -1.18, 1.21, '#a758b391', 2.5);
  shard(c, x * 0.95, 4, 29, -4, 0.5, '#f4ceff');
  for (let i = 0; i < (reduced ? 2 : 6); i++) {
    const z = seed01(fx.id + i * 26);
    const dy = (z - 0.5) * height * 2;
    shard(c, x * (0.51 + z * 0.48), dy, -36 - 26 * z, dy * 0.4, 0.2, i % 4 === 0 ? '#f5bce3' : '#241129');
  }
}

function curseSpiral(c: Canvas, fx: Effect, t: number, reduced: boolean): void {
  const launch = 1 - (1 - unit(t * 3.4)) ** 2;
  const x = 32 + Math.max(1, fx.w - 32) * (0.12 + 0.73 * launch);
  const r = 48 + launch * 19;
  c.globalAlpha *= decay(t, 0.31, 0.64);
  disc(c, x, -10, r * 0.29, r * 0.25, '#130d18');
  const tilt = reduced ? 0.5 : 0.5 + t * 8.9;
  c.save();
  c.translate(x, -10);
  coil(c, r, r * 0.21, tilt, 4.86, 0.85, '#180e18', 7.6);
  coil(c, r, r * 0.23, tilt - 0.06, 4.9, 0.83, '#e7a66f', 2.8);
  coil(c, r * 0.92, r * 0.34, tilt + 2.57, 3.13, 0.89, '#9d6870', 3.3);
  c.restore();
  for (let i = 0; i < (reduced ? 3 : 9); i++) {
    const z = seed01(fx.id + i * 22);
    const a = z * TAU + tilt;
    const dr = r * (1 + z * 0.43);
    shard(c, x + Math.cos(a) * dr, -10 + Math.sin(a) * dr, 16 * Math.sin(a), -16 * Math.cos(a), 0.34, i % 2 === 0 ? '#f4b676' : '#34232d');
  }
}

export function drawInkAccent(c: Canvas, fx: Effect, reduced: boolean): void {
  const { skillId, w, h, facing } = fx;
  const t = unit(fx.progress);
  if (skillId === 'megumi-domain' || skillId === 'megumi-combination') {
    shadowTide(c, fx, t, reduced);
    return;
  }
  if (skillId === 'geto-absorb') {
    const influx = reduced ? 0.67 : easeOut(t * 1.82);
    const r = 14 + 23 * (1 - influx);
    const x = fx.x + w * 0.5 + facing * 14;
    const y = fx.y + h * 0.5 - 13;
    c.globalAlpha *= decay(t, 0.39, 0.53);
    c.translate(x, y);
    const core = 5 + 5 * influx;
    disc(c, 0, 0, core, core * 0.84, '#1e1423');
    ring(c, 0, 0, core * 1.15, core * 0.95, -0.24, 2.77, '#bcf0b7', 2.2);
    for (let i = 0; i < (reduced ? 2 : 4); i++) {
      coil(c, r + 12, core + 2, i * 1.57 + influx * 2.5, 1.74, 1.12, i % 2 === 0 ? '#abeabb' : '#655366', 2.3);
    }
    const particleCount = reduced ? 3 : 8;
    for (let i = 0; i < particleCount; i++) {
      const a = (i * TAU) / particleCount - (reduced ? 0 : t * 2.8);
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      shard(c, dx * (r + 14), dy * (r + 14), -dx * r, -dy * r, 0.31, i % 3 === 0 ? '#dafac3' : '#7bcf9a');
    }
    return;
  }
  if (skillId !== 'geto-charge' && skillId !== 'geto-uzumaki') return;
  c.translate(facing === 1 ? fx.x : fx.x + w, fx.y + h / 2);
  c.scale(facing, 1);
  if (skillId === 'geto-charge') curseRelease(c, fx, t, reduced);
  else curseSpiral(c, fx, t, reduced);
}
