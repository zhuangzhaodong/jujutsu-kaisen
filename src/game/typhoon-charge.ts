import { drawCrossStarburst, drawShockRing3D } from './limitless-sakuga';
import { decay, disc, easeOut, seed01, shard, TAU, unit, type Canvas } from './technique-brush';

export const TYPHOON_FLASH_PROGRESS = 0.36;

/**
 * Reversal Red (术式反转「赫」) 3-stage charge choreography:
 * 1. 0.04..0.42 — 白蓝十字星芒闪光蓄力 (White-Blue 4-point cross starburst glint)
 * 2. 0.34..0.66 — 气浪扩散 (Expanding shockwave air-pressure rings)
 * 3. 0.52..1.00 — 指尖红光汇聚 (Intense crimson-white repulsion singularity gathering at Gojo's fingertip)
 */
export function drawMistCharge(c: Canvas, amount: number, reduced: boolean): void {
  const t = unit(amount);
  if (t < 0.04) return;

  c.save();
  if (!reduced) c.globalCompositeOperation = 'lighter';

  // STAGE 1: 白蓝十字星芒闪光蓄力 (White-Blue Cross Starburst Flash Charge)
  if (t <= 0.46) {
    const p = unit((t - 0.04) / 0.42);
    const flash = Math.sin(p * Math.PI) ** 0.72;
    const spanX = (reduced ? 66 : 122) * (0.35 + flash * 0.85);
    const spanY = (reduced ? 44 : 82) * (0.35 + flash * 0.85);

    // Inward-snapping ice-blue focus filaments pulling into the star point.
    if (!reduced) {
      const rays = 10;
      for (let i = 0; i < rays; i++) {
        const a = (i / rays) * TAU + seed01(i * 19 + 5) * 0.25;
        const reach = (54 + seed01(i * 23) * 32) * (1 - p * 0.75);
        c.globalAlpha = flash * 0.65;
        shard(c, Math.cos(a) * reach, Math.sin(a) * reach * 0.82, -Math.cos(a) * 20, -Math.sin(a) * 16, 0.16, i % 2 === 0 ? '#ffffff' : '#64c2ff');
      }
    }

    drawCrossStarburst(c, 0, 0, spanX, spanY, 7 + 6 * flash, '#1e78ff', '#a8eeff', -0.06 + p * 0.12, flash, reduced);
  }

  // STAGE 2: 气浪扩散 (Violent Expanding Shockwave Air-Pressure Rings)
  if (t >= 0.32 && t <= 0.72) {
    const p = unit((t - 0.32) / 0.4);
    const expand = easeOut(p * 1.22);
    const fade = decay(p, 0.14, 0.86) ** 1.3;
    const maxR = reduced ? 84 : 148;
    const r = 14 + expand * maxR;

    // Primary compressed white-cyan pressure ring transitioning into crimson-tinted reversal rim.
    drawShockRing3D(c, -10, 4, r, r * 0.72, -0.1, '#70caff', '#ffffff', 5.2 * (1 - p) + 1.1, fade * 0.92);
    if (!reduced) {
      drawShockRing3D(c, -10, 4, r * 0.76, r * 0.44, 0.22, '#ff3b56', '#ffe4ea', 3.4 * (1 - p) + 0.7, fade * 0.78);
      drawShockRing3D(c, -10, 4, r * 1.14, r * 0.28, 0, '#9ce4ff', '#ffffff', 2.4 * (1 - p) + 0.5, fade * 0.65);

      // Sharp radial air-shear shards tearing outward with the shockwave.
      for (let i = 0; i < 12; i++) {
        const s = i * 31.7 + 9;
        const a = (i / 12) * TAU + seed01(s) * 0.24;
        const dist = 16 + expand * maxR * (0.65 + seed01(s + 2) * 0.5);
        const vx = Math.cos(a);
        const vy = Math.sin(a) * 0.75;
        c.globalAlpha = fade * 0.72;
        shard(c, -10 + vx * dist, 4 + vy * dist, vx * (18 + seed01(s + 4) * 20), vy * 16, 0.22, i % 3 === 0 ? '#ff6278' : '#d6f5ff');
      }
    }
  }

  // STAGE 3: 指尖红光汇聚 (Fingertip Intense Crimson-White Repulsion Singularity Convergence)
  if (t >= 0.48) {
    const p = unit((t - 0.48) / 0.52);
    const build = easeOut(p * 1.15);
    const shiver = reduced ? 0 : Math.sin(p * 56) * (1.2 + p * 2.2);
    const coreR = (6 + build * (reduced ? 11 : 15)) * (p > 0.88 ? 1 - ((p - 0.88) / 0.12) * 0.25 : 1);

    // Intense inward-converging crimson & white energy filaments snapping onto Gojo's fingertip!
    const rayCount = reduced ? 8 : 22;
    for (let i = 0; i < rayCount; i++) {
      const s = i * 27.3 + 41;
      const cycle = (p * 2.6 + seed01(s)) % 1;
      const a = (i / rayCount) * TAU + seed01(s + 2) * 0.32 + (reduced ? 0 : p * 1.9);
      const outer = (26 + seed01(s + 5) * (reduced ? 34 : 68)) * (1 - cycle * 0.85);
      const px = Math.cos(a) * outer;
      const py = Math.sin(a) * outer * 0.86;
      c.globalAlpha = Math.sin(cycle * Math.PI) * (0.55 + build * 0.45);
      shard(c, px, py, -Math.cos(a) * (14 + cycle * 22), -Math.sin(a) * (12 + cycle * 18), 0.2, i % 3 === 0 ? '#ffffff' : '#ff243c');
    }

    // Contracting crimson compression rings locking onto the fingertip bead.
    const pullCycle = (p * 3.2) % 1;
    drawShockRing3D(
      c,
      0,
      0,
      coreR * (3.4 - pullCycle * 2.4),
      coreR * (2.6 - pullCycle * 1.8),
      p * 1.6,
      '#ff1830',
      '#ffd0d8',
      2.8 * pullCycle + 0.7,
      build * 0.86,
    );

    // Outer blistering scarlet aura halo.
    const haloR = coreR * 3.1 + shiver;
    const halo = c.createRadialGradient(0, 0, coreR * 0.2, 0, 0, haloR);
    halo.addColorStop(0, '#ffffff');
    halo.addColorStop(0.26, '#ff5c72ee');
    halo.addColorStop(0.55, '#e80e2899');
    halo.addColorStop(1, '#6e001200');
    c.globalAlpha = 0.85 + build * 0.15;
    disc(c, 0, 0, haloR, haloR, halo);

    // Dark arterial crimson contrast rim + incandescent white-hot fingertip pearl!
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 0.96;
    disc(c, 0, 0, coreR * 1.16, coreR * 1.16, '#5c0010');
    disc(c, 0, 0, coreR, coreR, '#ff1a32');
    disc(c, 0, 0, coreR * 0.66, coreR * 0.66, '#ff9aa8');
    disc(c, 0, 0, coreR * 0.44, coreR * 0.44, '#ffffff');

    // Sharp crimson-white cross glint pulsing right before firing!
    if (!reduced) c.globalCompositeOperation = 'lighter';
    const starSpan = (28 + build * 66) * (0.85 + 0.15 * Math.sin(p * 42));
    drawCrossStarburst(c, 0, 0, starSpan, starSpan * 0.68, coreR * 0.55, '#ff1730', '#ff98a8', p * 0.25, 0.7 + build * 0.3, reduced);
  }

  c.restore();
}
