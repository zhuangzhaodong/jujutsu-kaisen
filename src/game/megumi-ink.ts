import { disc, easeOut, seed01, shard, TAU, unit, type Canvas } from './technique-brush';

export function drawTotalityForeheadMark(c: Canvas, x: number, y: number, s: number, alpha: number): void {
  if (alpha <= 0.02) return;
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.globalAlpha *= alpha;
  c.strokeStyle = '#07060a';
  c.lineWidth = 2.6;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(0, -13);
  c.lineTo(0, 13);
  c.moveTo(-9, -4.5);
  c.lineTo(9, -4.5);
  c.moveTo(-9, 4.5);
  c.lineTo(9, 4.5);
  c.stroke();
  for (const [dx, dy] of [
    [0, -13],
    [-9, -4.5],
    [9, -4.5],
    [-9, 4.5],
    [9, 4.5],
    [0, 13],
  ] as const) {
    disc(c, dx, dy, 3.6, 3.6, '#07060a');
    disc(c, dx, dy, 2.5, 2.5, '#e62238');
    disc(c, dx - 0.6, dy - 0.6, 0.9, 0.9, '#ff9aa4');
  }
  c.restore();
}

/** Soft volumetric painterly sumi-e ink cloud / mist billow (zero crisp outline lines!). */
export function drawInkBillowCloud(c: Canvas, x: number, y: number, rx: number, ry: number, alpha: number, innerHex: string, outerHex: string): void {
  if (alpha <= 0.01 || rx <= 1 || ry <= 1) return;
  c.save();
  c.translate(x, y);
  c.scale(1, ry / rx);
  c.globalAlpha *= alpha;
  const g = c.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx);
  g.addColorStop(0, innerHex);
  g.addColorStop(0.58, outerHex);
  g.addColorStop(1, 'transparent');
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, rx, 0, TAU);
  c.fill();
  c.restore();
}

export function drawInkSplatter(c: Canvas, x: number, y: number, radius: number, seed: number, count: number, ink: string, accent: string): void {
  c.save();
  c.translate(x, y);
  for (let i = 0; i < count; i++) {
    const s = seed + i * 19.7;
    const a = seed01(s) * TAU;
    const dist = radius * (0.24 + seed01(s + 3) * 0.85);
    const len = 9 + seed01(s + 5) * (radius * 0.34);
    const r = 1.8 + seed01(s + 7) * 4.4;
    const px = Math.cos(a) * dist;
    const py = Math.sin(a) * dist * 0.72;
    shard(c, px, py, Math.cos(a) * len, Math.sin(a) * len * 0.85, 0.28, i % 4 === 0 ? accent : ink);
    disc(c, px + Math.cos(a) * len * 1.15, py + Math.sin(a) * len * 0.9, r, r * 0.82, i % 5 === 0 ? accent : ink);
  }
  c.restore();
}

/** Wide, painterly brushed sumi-e slash smear (filled organic mass, zero wireframe lines!). */
export function drawPainterlySlash(
  c: Canvas,
  len: number,
  thick: number,
  curve: number,
  angle: number,
  inkColor: string,
  accentColor: string,
  coreColor: string,
  alpha: number,
): void {
  if (alpha <= 0.02) return;
  c.save();
  c.rotate(angle);
  c.globalAlpha *= alpha;

  const paintArc = (w: number, color: string, dy: number, aMul: number): void => {
    c.save();
    c.globalAlpha *= aMul;
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(-len * 0.56, dy + 8);
    c.bezierCurveTo(-len * 0.18, dy - curve - w * 1.15, len * 0.24, dy - curve - w * 0.92, len * 0.58, dy - 6);
    c.bezierCurveTo(len * 0.22, dy - curve + w * 0.72, -len * 0.2, dy - curve + w * 0.58, -len * 0.56, dy + 8);
    c.closePath();
    c.fill();
    c.restore();
  };

  // Soft outer misty ink wash bleed -> rich dark brush mass -> vibrant accent tear -> crisp pale core
  paintArc(thick * 1.85, inkColor, 3, 0.42);
  paintArc(thick * 1.28, inkColor, 1, 0.94);
  paintArc(thick * 0.76, accentColor, 0, 0.92);
  paintArc(thick * 0.34, coreColor, -1, 0.96);
  c.restore();
}

/** Painterly volumetric storm thunderbolt with soft atmospheric flash & billowing ground crater smoke (zero stick lines!). */
export function drawVolumetricStormBolt(c: Canvas, x: number, y: number, dx: number, dy: number, seed: number, thickness: number, reduced: boolean): void {
  const segs = reduced ? 5 : 9;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  const pts: Array<[number, number]> = [[x, y]];
  for (let i = 1; i < segs; i++) {
    const f = i / segs;
    const jag = (seed01(seed + i * 17.3) - 0.5) * Math.min(34, len * 0.2) * (i % 2 === 0 ? 1 : -1);
    pts.push([x + dx * f + nx * jag, y + dy * f + ny * jag]);
  }
  pts.push([x + dx, y + dy]);

  // Overhead atmospheric storm-cloud amber flash + impact smoke bloom
  drawInkBillowCloud(c, x, y + 18, 56, 30, 0.52, '#ffae2a66', '#1c120844');
  drawInkBillowCloud(c, x + dx, y + dy - 4, 62, 26, 0.75, '#070609dd', '#ff9d1c44');

  // Filled tapered jagged ribbon (thick at top & impact, painterly irregular silhouette instead of uniform thin stroke!)
  const drawRibbon = (halfW: number, fill: string, alpha: number): void => {
    c.save();
    c.globalAlpha *= alpha;
    c.fillStyle = fill;
    c.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (p === undefined) continue;
      const taper = 0.65 + 0.55 * Math.sin((i / (pts.length - 1)) * Math.PI);
      const w = halfW * taper;
      if (i === 0) c.moveTo(p[0] + nx * w, p[1] + ny * w);
      else c.lineTo(p[0] + nx * w, p[1] + ny * w);
    }
    for (let i = pts.length - 1; i >= 0; i--) {
      const p = pts[i];
      if (p === undefined) continue;
      const taper = 0.65 + 0.55 * Math.sin((i / (pts.length - 1)) * Math.PI);
      const w = halfW * taper;
      c.lineTo(p[0] - nx * w, p[1] - ny * w);
    }
    c.closePath();
    c.fill();
    c.restore();
  };

  drawRibbon(thickness * 3.1, '#ff9818', 0.24);
  drawRibbon(thickness * 1.65, '#120c08', 0.72);
  drawRibbon(thickness * 1.15, '#ffb02a', 0.94);
  drawRibbon(thickness * 0.52, '#fff9e2', 0.98);
}

export function drawWolfPuppetSilhouette(c: Canvas, x: number, y: number, facing: number, amount: number, reduced: boolean): void {
  const rise = easeOut(unit(amount * 1.4));
  const alpha = rise * (reduced ? 0.6 : 0.9);
  c.save();
  c.translate(x - facing * 14, y - 48 - rise * 18);
  c.scale(facing * (0.58 + rise * 0.46), 0.58 + rise * 0.46);
  c.globalAlpha *= alpha;

  // Soft diffused ink-wash cloud behind wolf silhouette (zero crisp outline!)
  drawInkBillowCloud(c, 4, -4, 68, 58, 0.55, '#07090ecc', '#cfd8dc28');

  c.fillStyle = '#050609ee';
  c.beginPath();
  c.moveTo(-48, 34);
  c.lineTo(-34, -10);
  c.lineTo(-42, -26);
  c.lineTo(-18, -22);
  c.lineTo(-24, -52);
  c.lineTo(-2, -30);
  c.lineTo(14, -54);
  c.lineTo(22, -24);
  c.lineTo(54, -8);
  c.lineTo(36, 4);
  c.lineTo(20, 0);
  c.lineTo(44, 22);
  c.lineTo(14, 24);
  c.lineTo(-8, 38);
  c.closePath();
  c.fill();

  if (amount > 0.06) {
    const glare = unit((amount - 0.06) / 0.32);
    c.fillStyle = '#ffe048';
    c.beginPath();
    c.moveTo(12, -16);
    c.lineTo(27, -13);
    c.lineTo(17, -6);
    c.closePath();
    c.fill();
    drawTotalityForeheadMark(c, 4, -27, 0.78, glare);
  }
  c.restore();
}

export function drawBirdPuppetSilhouette(c: Canvas, x: number, y: number, facing: number, amount: number, reduced: boolean): void {
  const spread = easeOut(unit(amount * 1.35));
  c.save();
  c.translate(x - facing * 10, y - 62 - spread * 14);
  c.scale(facing * (0.55 + spread * 0.52), 0.55 + spread * 0.52);
  c.globalAlpha *= spread * (reduced ? 0.58 : 0.88);

  drawInkBillowCloud(c, 0, -8, 86, 46, 0.45, '#e89d2c44', '#08090ecc');

  c.fillStyle = '#06070bee';
  c.beginPath();
  c.moveTo(0, -18);
  c.quadraticCurveTo(-36, -54, -76, -14);
  c.lineTo(-56, -4);
  c.lineTo(-68, 12);
  c.lineTo(-40, 8);
  c.lineTo(-22, 22);
  c.lineTo(0, 12);
  c.lineTo(22, 22);
  c.lineTo(42, 6);
  c.lineTo(72, 10);
  c.lineTo(58, -6);
  c.lineTo(78, -22);
  c.quadraticCurveTo(36, -56, 0, -18);
  c.closePath();
  c.fill();

  c.fillStyle = '#f2ede4';
  c.beginPath();
  c.moveTo(-11, -12);
  c.lineTo(0, -20);
  c.lineTo(11, -12);
  c.lineTo(7, 2);
  c.lineTo(0, 6);
  c.lineTo(-7, 2);
  c.closePath();
  c.fill();
  disc(c, -4, -9, 2.4, 2, '#06070b');
  disc(c, 4, -9, 2.4, 2, '#06070b');
  c.restore();
}

/** Billowing volumetric black-ink eruption plume (soft layered clouds & surf spray, ZERO wireframe strokes!). */
export function drawInkGeyserPlume(c: Canvas, x: number, baseY: number, width: number, height: number, tint: string, seed: number): void {
  const puffs = 5;
  for (let i = 0; i < puffs; i++) {
    const f = i / (puffs - 1);
    const sway = Math.sin(seed + i * 2.1) * width * 0.22;
    const py = baseY - f * height;
    const rx = width * (1.18 - f * 0.54);
    const ry = Math.max(12, height * 0.28 * (1.08 - f * 0.35));
    drawInkBillowCloud(c, x + sway, py, rx * 1.15, ry * 1.15, 0.88 - f * 0.25, '#040508f2', '#0e151fcc');
    if (i >= 2) drawInkBillowCloud(c, x + sway + rx * 0.22, py - ry * 0.28, rx * 0.55, ry * 0.42, 0.45, tint, 'transparent');
  }
}
