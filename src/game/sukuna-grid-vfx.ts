import type { AttackShape } from './enemy-effect-shapes';
import { drawCrossStarburst } from './limitless-sakuga';
import { decay, disc, easeOut, seed01, shard, unit, type Canvas } from './technique-brush';
import type { Facing } from './types';

function drawGridLine(
  c: Canvas,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  shadowColor: string,
  edgeColor: string,
  coreColor: string,
): void {
  c.lineCap = 'round';
  c.strokeStyle = shadowColor;
  c.lineWidth = width * 2.15;
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();

  c.strokeStyle = edgeColor;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();

  c.strokeStyle = coreColor;
  c.lineWidth = Math.max(1.2, width * 0.34);
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
}

/**
 * Towering 3D-perspective crimson-white lattice warning for Sukuna's Giant Grid Dismantle (巨型网格 · 解).
 */
export function drawSukunaGridWarning(c: Canvas, w: number, h: number, progress: number, facing: Facing, seed: number, reduced: boolean): void {
  const p = unit(progress);
  const scanX = facing === 1 ? w * p : w * (1 - p);
  const startX = facing === 1 ? 0 : w;
  const endX = facing === 1 ? w : 0;

  c.save();
  // Dark crimson atmospheric threat veil towering to full slash wall height.
  const veil = c.createLinearGradient(0, -h, 0, 0);
  veil.addColorStop(0, '#2a020a00');
  veil.addColorStop(0.45, '#52061655');
  veil.addColorStop(1, '#1a020898');
  c.globalAlpha = 0.38 + p * 0.5;
  c.fillStyle = veil;
  c.fillRect(0, -h, w, h);

  // Horizontal perspective laser rails converging slightly outward from Sukuna's stance.
  const rows = reduced ? 4 : 7;
  const cols = reduced ? 5 : 9;
  for (let r = 0; r < rows; r++) {
    const frac = (r + 0.35) / rows;
    const yStart = -h * frac;
    const yEnd = -h * (frac * 1.04 - 0.02);
    c.globalAlpha = (0.35 + p * 0.62) * (r % 2 === 0 ? 1 : 0.78);
    drawGridLine(c, startX, yStart, endX, yEnd, 1.4 + p * 1.4, '#18020799', '#ff2d4f', '#ffe8ee');
  }

  // Slanted cross-grid warning verticals forming the giant waffle net silhouette.
  for (let col = 0; col < cols; col++) {
    const frac = (col + 0.5) / cols;
    const baseX = facing === 1 ? w * frac : w * (1 - frac);
    const lean = facing * (14 + frac * 18);
    const lit = frac <= p + 0.14;
    c.globalAlpha = (lit ? 0.45 + p * 0.52 : 0.16) * (reduced ? 0.75 : 1);
    drawGridLine(c, baseX, 0, baseX + lean, -h, lit ? 1.6 + p : 1.1, '#18020780', '#ff3658', '#ffffff');
  }

  // Sweeping scan front & white cross-glints at grid intersections.
  if (!reduced) {
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 0.55 + 0.4 * p;
    drawGridLine(c, scanX, 2, scanX + facing * 16, -h, 2.4, '#24040a66', '#ff4d6d', '#ffffff');
    for (let i = 0; i < 6; i++) {
      const s = seed + i * 23.7;
      const gx = scanX + facing * (seed01(s) - 0.5) * 44;
      const gy = -h * (0.15 + seed01(s + 2) * 0.78);
      if (gx >= 0 && gx <= w) {
        drawCrossStarburst(c, gx, gy, 18 * p, 12 * p, 2.5, '#ff1c42', '#ffffff', 0.25, 0.9, false);
      }
    }
  }
  c.restore();
}

/**
 * Advancing colossal 3D-tilted waffle/grid dimensional slash wall (巨型网格斩) for Sukuna.
 */
export function drawSukunaGridActive(c: Canvas, art: AttackShape, afterglow: boolean): void {
  const { width, height, progress, seed, reduced } = art;
  const p = unit(progress);
  const fade = afterglow ? (1 - p) ** 1.4 * 0.6 : decay(p, 0.25, 0.75) ** 1.15;
  if (fade <= 0.01) return;

  const advance = afterglow ? 1 : easeOut(unit(p * 1.48));
  const leadX = Math.max(48, width * advance);
  const tailX = Math.max(0, leadX - width * (afterglow ? 1 : 0.78));
  const latticeSpan = Math.max(64, leadX - tailX);
  const rows = reduced ? 5 : 8;
  const cols = reduced ? 4 : 7;

  c.save();

  // 1. Towering dark-crimson & obsidian atmosphere curtain swept behind the grid wall.
  const wallBg = c.createLinearGradient(tailX, 0, leadX + 36, 0);
  wallBg.addColorStop(0, '#14020600');
  wallBg.addColorStop(0.55, '#3b05128c');
  wallBg.addColorStop(0.9, '#ff183cb8');
  wallBg.addColorStop(1, '#ffffff00');
  c.globalAlpha = fade * (reduced ? 0.58 : 0.88);
  c.fillStyle = wallBg;
  c.fillRect(tailX, -height, latticeSpan + 36, height);

  // 2. Longitudinal razor-sharp dimensional slash ribbons spanning full depth.
  const barThickness = (reduced ? 2.6 : 4.2) * (afterglow ? 0.55 : 0.72 + 0.45 * (1 - p * 0.45));
  for (let r = 0; r < rows; r++) {
    const rowFrac = (r + 0.45) / rows;
    const y0 = -height * rowFrac;
    const yLead = -height * (rowFrac + (rowFrac - 0.5) * 0.16);
    const segStart = Math.max(0, tailX - (r % 2) * 32);
    c.globalAlpha = fade * (0.76 + (r % 3) * 0.08);
    drawGridLine(c, segStart, y0, leadX + (r % 2 === 0 ? 22 : 10), yLead, barThickness, '#0a0104e8', '#ff183c', '#ffffff');
  }

  // 3. Advancing 3D-tilted transverse waffle planes forming the massive square/diamond net!
  for (let col = 0; col < cols; col++) {
    const cf = (col + 0.35) / cols;
    // Pack columns tighter near leadX for striking 3D foreshortened wall depth.
    const xBase = tailX + latticeSpan * cf ** 0.72;
    const skew = 22 + cf * 26;
    const wBoost = 0.78 + cf * 0.65;
    c.globalAlpha = fade * (0.55 + cf * 0.45);
    drawGridLine(c, xBase, 4, xBase + skew, -height - 6, barThickness * wBoost, '#090104f0', '#ff2448', '#ffffff');

    // Counter-slanted reinforcing diagonal slashes creating triple-grid intersections near the front wall.
    if (!reduced && col >= cols - 3) {
      drawGridLine(c, xBase + 16, 4, xBase - skew * 0.45, -height * 0.94, barThickness * 0.72, '#090104d0', '#ff4d6d', '#fff2f4');
    }
  }

  // 4. Incandescent grid-node intersection flares across the advancing colossal waffle face.
  if (!reduced) {
    c.globalCompositeOperation = 'lighter';
    for (let col = cols - 3; col < cols; col++) {
      if (col < 0) continue;
      const cf = (col + 0.35) / cols;
      const xBase = tailX + latticeSpan * cf ** 0.72;
      const skew = 22 + cf * 26;
      for (let r = 1; r < rows; r += 2) {
        const rowFrac = (r + 0.45) / rows;
        const iy = -height * rowFrac;
        const ix = xBase + skew * rowFrac;
        c.globalAlpha = fade * 0.92;
        drawCrossStarburst(c, ix, iy, 28 * (0.6 + cf * 0.5), 18 * (0.6 + cf * 0.5), 4, '#ff1c42', '#ffffff', 0.14, 0.92, false);
      }
    }
  }

  // 5. Blazing leading air-shatter needles & scorched sliced earth rubble along y = 0.
  c.globalCompositeOperation = 'source-over';
  const speckCount = reduced ? 4 : 12;
  for (let i = 0; i < speckCount; i++) {
    const s = seed + i * 31.3;
    const sx = tailX + seed01(s) * latticeSpan;
    const sy = -height * (0.04 + seed01(s + 2) * 0.9);
    const len = 26 + seed01(s + 4) * 52;
    c.globalAlpha = fade * (0.55 + seed01(s + 6) * 0.45);
    shard(c, sx, sy, len, (seed01(s + 8) - 0.5) * 14, 0.24, i % 2 === 0 ? '#ffffff' : '#ff3254');

    if (!reduced && i % 2 === 0) {
      const loft = 8 + seed01(s + 10) * 34 * advance;
      const sz = 4 + seed01(s + 12) * 6;
      c.fillStyle = '#120309';
      c.fillRect(sx, -loft, sz, sz * 0.75);
      disc(c, sx, 0, 5, 2.2, '#ff4d6d');
    }
  }

  c.restore();
}
