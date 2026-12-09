import { decay, disc, easeOut, seed01, shard, TAU, unit, type Canvas } from './technique-brush';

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

export function drawInkSplatter(c: Canvas, x: number, y: number, radius: number, seed: number, count: number, ink: string, rim: string): void {
  c.save();
  c.translate(x, y);
  for (let i = 0; i < count; i++) {
    const s = seed + i * 19.7;
    const a = seed01(s) * TAU;
    const dist = radius * (0.28 + seed01(s + 3) * 0.85);
    const len = 8 + seed01(s + 5) * (radius * 0.36);
    const r = 1.6 + seed01(s + 7) * 3.8;
    const px = Math.cos(a) * dist;
    const py = Math.sin(a) * dist * 0.72;
    shard(c, px, py, Math.cos(a) * len, Math.sin(a) * len * 0.85, 0.24, i % 4 === 0 ? rim : ink);
    disc(c, px + Math.cos(a) * len * 1.15, py + Math.sin(a) * len * 0.9, r, r * 0.85, i % 5 === 0 ? rim : ink);
  }
  c.restore();
}

export function drawCelLightning(c: Canvas, x: number, y: number, dx: number, dy: number, seed: number, width: number, reduced: boolean): void {
  const segs = reduced ? 6 : 11;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  const pts: Array<[number, number]> = [[x, y]];
  for (let i = 1; i < segs; i++) {
    const f = i / segs;
    const jag = (seed01(seed + i * 13.7) - 0.5) * Math.min(44, len * 0.24) * (i % 2 === 0 ? 1 : -1);
    pts.push([x + dx * f + nx * jag, y + dy * f + ny * jag]);
  }
  pts.push([x + dx, y + dy]);

  const trace = (list: readonly [number, number][]): void => {
    c.beginPath();
    list.forEach(([px, py], idx) => {
      if (idx === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    });
    c.stroke();
  };

  c.save();
  c.lineJoin = 'miter';
  c.lineCap = 'butt';
  // Heavy black anime ink outline around lightning (MAPPA cel style, NOT soft neon glow!)
  c.strokeStyle = '#07080d';
  c.lineWidth = width + 5.5;
  trace(pts);
  c.strokeStyle = '#ff9818';
  c.lineWidth = width + 1.4;
  trace(pts);
  c.strokeStyle = '#fff6d4';
  c.lineWidth = Math.max(1.6, width * 0.48);
  trace(pts);

  if (!reduced) {
    // Sharp jagged secondary branches
    for (let b = 2; b < pts.length - 2; b += 3) {
      const origin = pts[b];
      if (origin === undefined) continue;
      const side = b % 2 === 0 ? 1 : -1;
      const bLen = len * (0.2 + seed01(seed + b * 29) * 0.16);
      const midX = origin[0] + (dx / len) * bLen * 0.45 + nx * side * bLen * 0.48;
      const midY = origin[1] + (dy / len) * bLen * 0.45 + ny * side * bLen * 0.48;
      const tipX = origin[0] + (dx / len) * bLen * 0.95 + nx * side * bLen * 0.72;
      const tipY = origin[1] + (dy / len) * bLen * 0.95 + ny * side * bLen * 0.72;
      const branch: [number, number][] = [origin, [midX, midY], [tipX, tipY]];
      c.strokeStyle = '#07080d';
      c.lineWidth = Math.max(3, width * 0.62 + 2.8);
      trace(branch);
      c.strokeStyle = '#ffb530';
      c.lineWidth = Math.max(1.8, width * 0.44);
      trace(branch);
      c.strokeStyle = '#fff9df';
      c.lineWidth = 1.2;
      trace(branch);
    }
  }
  c.restore();
}

export function drawWolfPuppetSilhouette(c: Canvas, x: number, y: number, facing: number, amount: number, reduced: boolean): void {
  const rise = easeOut(unit(amount * 1.4));
  const alpha = rise * (reduced ? 0.65 : 0.92);
  c.save();
  c.translate(x - facing * 14, y - 48 - rise * 18);
  c.scale(facing * (0.58 + rise * 0.46), 0.58 + rise * 0.46);
  c.globalAlpha *= alpha;

  // Cold moonlight sumi-e ink halo behind the wolf shadow-puppet
  c.fillStyle = '#d8e0de24';
  c.beginPath();
  c.arc(2, -4, 58, 0, TAU);
  c.fill();

  // Jagged snarling wolf-head shadow-puppet silhouette in pitch-black ink
  c.fillStyle = '#040507';
  c.strokeStyle = '#e4e8e6';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-48, 34);
  c.lineTo(-34, -10);
  c.lineTo(-42, -26);
  c.lineTo(-18, -22);
  c.lineTo(-24, -52); // rear ear
  c.lineTo(-2, -30);
  c.lineTo(14, -54); // front ear
  c.lineTo(22, -24);
  c.lineTo(54, -8); // upper snout
  c.lineTo(36, 4);
  c.lineTo(20, 0);
  c.lineTo(44, 22); // open lower jaw
  c.lineTo(14, 24);
  c.lineTo(-8, 38);
  c.closePath();
  c.fill();
  c.stroke();

  // Blazing feral amber wolf eye + crimson 6-dot Totality forehead mark (visible right from cast start!)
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
  c.globalAlpha *= spread * (reduced ? 0.6 : 0.9);

  // Sweeping owl-wing shadow-puppet silhouette (影絵)
  c.fillStyle = '#050609';
  c.strokeStyle = '#e89d2c';
  c.lineWidth = 2;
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
  c.stroke();

  // Bone-white Nue skull-mask glint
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

export function drawChimeraSpineSilhouette(c: Canvas, cx: number, baseY: number, height: number, alpha: number, sway: number): void {
  if (alpha <= 0.02) return;
  c.save();
  c.translate(cx, baseY);
  c.globalAlpha *= alpha;
  // Canonical Chimera Shadow Garden gnarled spinal vertebrae / rib-tree rising in the mist
  c.fillStyle = '#040508eb';
  c.strokeStyle = '#cfd8dc7a';
  c.lineWidth = 1.6;
  const segs = 6;
  for (let i = 0; i < segs; i++) {
    const f = i / (segs - 1);
    const y = -f * height;
    const x = Math.sin(f * 2.2 + sway) * 18;
    const ribSpan = (38 + (1 - f * 0.45) * 76) * (0.7 + Math.sin(f * Math.PI) * 0.45);
    disc(c, x, y, 16 - f * 4, 14 - f * 2, '#040508f0');
    for (const side of [-1, 1] as const) {
      c.beginPath();
      c.moveTo(x, y - 4);
      c.quadraticCurveTo(x + side * ribSpan * 0.58, y - 34, x + side * ribSpan, y - 10 + i * 3);
      c.quadraticCurveTo(x + side * ribSpan * 0.55, y - 16, x, y + 6);
      c.closePath();
      c.fill();
      c.stroke();
    }
  }
  c.restore();
}

export function drawFourClawRends(c: Canvas, reach: number, progress: number, reduced: boolean): void {
  const stretch = 0.65 + easeOut(progress * 4.5) * 0.45;
  const fade = decay(progress, 0.28, 0.72);
  c.save();
  c.rotate(-0.46);
  const claws = reduced ? 3 : 4;
  for (let i = 0; i < claws; i++) {
    const offY = (i - (claws - 1) * 0.5) * 16;
    const len = reach * (1.36 - Math.abs(i - 1.5) * 0.16) * stretch;
    const curve = 22 + i * 5;
    const thick = (11.5 - Math.abs(i - 1.5) * 1.4) * fade;
    const drawArc = (w: number, color: string, dy: number): void => {
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(-len * 0.52, offY + dy + 6);
      c.quadraticCurveTo(0, offY + dy - curve - w, len * 0.56, offY + dy - 4);
      c.quadraticCurveTo(0, offY + dy - curve + w * 0.75, -len * 0.52, offY + dy + 6);
      c.closePath();
      c.fill();
    };
    drawArc(thick * 1.55, '#050609', 2);
    drawArc(thick * 0.92, '#df1e36', 0.5);
    drawArc(thick * 0.44, '#f4f7f6', -0.5);
  }
  c.restore();
}
