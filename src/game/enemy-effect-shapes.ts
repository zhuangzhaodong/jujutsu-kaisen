import { TAU, bolt, crescent, disc, easeOut, line, ring, seed01, shard, unit, type Canvas } from './technique-brush';

export interface EnemyInk {
  core: string;
  edge: string;
  shadow: string;
}

export interface AttackShape {
  width: number;
  height: number;
  progress: number;
  seed: number;
  ink: EnemyInk;
  reduced: boolean;
}

export function slashRakes(c: Canvas, art: AttackShape, count: number, lean: number): void {
  const { width, height, ink, progress, seed, reduced } = art;
  const spread = reduced ? 1 : 0.43 + 0.55 * easeOut(progress * 3.5);
  for (let index = 0; index < count; index++) {
    const row = (index + 0.5) / count;
    c.save();
    c.translate(width * (0.44 + 0.13 * row), -height * (0.2 + 0.62 * row));
    c.rotate(lean + (seed01(seed + index) - 0.5) * 0.21);
    const span = width * (0.4 + 0.37 * row) * spread;
    const rise = Math.max(6, height * (0.25 - 0.1 * row));
    crescent(c, span * 1.08, rise * 1.3, ink.shadow, 0.43);
    crescent(c, span, rise, ink.edge, 0.24);
    c.translate(0, -1.5);
    crescent(c, span * 0.88, rise * 0.86, ink.core, 0.092);
    c.restore();
  }
}

export function rushingWind(c: Canvas, art: AttackShape, slope: number): void {
  const { width, height, ink, progress, seed, reduced } = art;
  const reach = width * (reduced ? 1 : 0.6 + 0.4 * easeOut(progress * 3));
  for (let i = 0; i < (reduced ? 3 : 8); i++) {
    const y = -height * (0.18 + 0.57 * seed01(seed + i));
    const x = reach * (0.42 + 0.45 * seed01(seed * 71 + i));
    shard(c, x, y, -reach * (0.2 + 0.27 * seed01(seed * 53 + i)), slope * 4, i % 3 === 0 ? 0.5 : 0.21, i % 3 === 0 ? ink.core : ink.edge);
  }
  slashRakes(c, art, 2, slope);
}

export function stoneImpact(c: Canvas, art: AttackShape): void {
  const { width, height, progress, ink, reduced, seed } = art;
  const focus = width * 0.52;
  const leap = reduced ? 0.69 : easeOut(progress * 1.4);
  ring(c, focus, -2, Math.max(5, width * (0.16 + leap * 0.31)), 2 + leap * 5, 0, TAU, ink.edge, 2.5);
  for (let index = 0; index < (reduced ? 4 : 9); index++) {
    const offset = (seed01(seed + index * 5) - 0.5) * width * (0.3 + 0.44 * leap);
    const lift = height * (0.22 + seed01(seed + index * 11) * 0.52) * Math.sin(Math.PI * (0.25 + leap * 0.63));
    shard(c, focus + offset, -lift * 0.3, offset * 0.24, -lift, 0.6, index % 3 === 0 ? ink.core : ink.edge);
  }
}

export function branchingRoots(c: Canvas, art: AttackShape, low: boolean): void {
  const { width, height, ink, progress, seed, reduced } = art;
  const growth = reduced ? 1 : 0.25 + 0.75 * easeOut(progress * 3.5);
  const shoots = reduced ? 4 : low ? 8 : 7;
  for (let i = 0; i < shoots; i++) {
    const x = (i + 0.5) * (width / shoots);
    const flare = (seed01(seed + i) - 0.5) * width * 0.3;
    const peak = Math.min(width * 0.93, Math.max(width * 0.07, x + flare));
    const heightAtPeak = -height * (0.48 + 0.44 * seed01(seed * 13 + i)) * growth;
    c.beginPath();
    c.moveTo(x, 1);
    c.quadraticCurveTo(x - flare * 1.35, heightAtPeak * 0.48, peak, heightAtPeak);
    c.quadraticCurveTo(x - flare * 0.55, heightAtPeak * 0.33, x + (low ? 16 : 6), 1);
    c.fillStyle = ink.shadow;
    c.fill();
    c.beginPath();
    c.moveTo(x + 1, -1);
    c.quadraticCurveTo(x - flare * 0.85, heightAtPeak * 0.5, peak, heightAtPeak);
    c.strokeStyle = ink.edge;
    c.lineWidth = low ? 2.7 : 2;
    c.stroke();
    if (i % 2 === 0 || !reduced) {
      const fork = (flare < 0 ? -1 : 1) * (6 + width * 0.04);
      shard(c, peak - fork * 0.35, heightAtPeak * 0.69, -fork, heightAtPeak * 0.25, 0.65, ink.core);
      shard(c, peak - 1, heightAtPeak * 0.5, fork * 1.14, heightAtPeak * 0.1, 0.7, ink.edge);
    }
  }
}

export function verticalBloom(c: Canvas, art: AttackShape, branchAngle = 1): void {
  const { width, height, ink, progress, seed, reduced } = art;
  const surge = reduced ? 1 : 0.42 + 0.58 * easeOut(progress * 3.5);
  const center = width * 0.5;
  const plume = -height * surge;
  c.beginPath();
  c.moveTo(width * 0.06, 0);
  c.bezierCurveTo(width * 0.41, plume * 0.45, width * 0.21, plume * 0.72, center + width * 0.1 * branchAngle, plume);
  c.bezierCurveTo(width * 0.49, plume * 0.43, width * 0.67, plume * 0.75, width * 0.94, 0);
  c.quadraticCurveTo(center, -18, width * 0.06, 0);
  c.fillStyle = ink.shadow;
  c.fill();
  for (let index = 0; index < (reduced ? 3 : 6); index++) {
    const x = width * (0.14 + seed01(seed + index) * 0.7);
    const dx = (center - x) * (0.48 + branchAngle * 0.13);
    const dy = plume * (0.51 + 0.35 * seed01(seed * 43 + index));
    if (index === 2) bolt(c, x, 0, dx, dy, seed + index, ink.edge, ink.core);
    else shard(c, x, -1, dx, dy, 0.3, index % 2 === 0 ? ink.edge : ink.core);
  }
}

export function warpedTendrils(c: Canvas, art: AttackShape): void {
  const { width, height, ink, progress, seed, reduced } = art;
  const reach = reduced ? 0.9 : 0.39 + 0.58 * easeOut(progress * 3);
  const count = reduced ? 3 : 5;
  for (let index = 0; index < count; index++) {
    const x = width * ((index + 0.6) / count);
    const bend = (seed01(seed * 19 + index) - 0.5) * width * 0.51;
    const tip = Math.min(width - 2, Math.max(2, x + bend));
    const lift = -height * reach * (0.44 + 0.48 * seed01(seed + index));
    c.beginPath();
    c.moveTo(x - 11, 1);
    c.bezierCurveTo(x + bend * 1.1, lift * 0.6, x - bend, lift * 0.65, tip, lift);
    c.bezierCurveTo(x - bend * 0.38, lift * 0.71, x + bend, lift * 0.45, x + 9, -3);
    c.fillStyle = index % 3 === 0 ? ink.core : index % 3 === 1 ? ink.edge : ink.shadow;
    c.fill();
    disc(c, tip, lift + 2, 1.8, 2.2, ink.core);
  }
}

export function gravityFolds(c: Canvas, art: AttackShape): void {
  const { width, height, ink, progress, seed, reduced } = art;
  const center = width / 2;
  const convergence = reduced ? 0.48 : 1 - unit(progress * 1.8);
  for (let index = 0; index < (reduced ? 3 : 6); index++) {
    const spread = 0.2 + 0.78 * convergence - index * 0.025;
    const heightAtRing = -height * (0.13 + index * 0.103);
    c.save();
    c.translate(center, heightAtRing);
    c.rotate((seed01(seed * 25 + index) - 0.5) * 0.28);
    ring(c, 0, 0, Math.max(4, width * 0.5 * spread), height * (0.05 + index * 0.009), 0.1, TAU - 0.15, ink.shadow, 4.6);
    ring(c, 0, 0, Math.max(4, width * 0.5 * spread), height * (0.05 + index * 0.009), 0.1, TAU - 0.15, index % 2 === 0 ? ink.edge : ink.core, 1.6);
    c.restore();
  }
  const orb = 4 + 13 * Math.sin(Math.PI * (0.12 + 0.68 * progress));
  disc(c, center, -height * 0.37, orb * 1.12, orb * 1.12, ink.edge);
  disc(c, center, -height * 0.37, orb, orb, '#161021');
  ring(c, center, -height * 0.37, orb * 1.22, orb * 1.22, -1.3, 1.7, ink.core, 1.4);
}

export function carvingCuts(c: Canvas, art: AttackShape, floorLine: boolean): void {
  const { width, height, ink, progress, seed, reduced } = art;
  const count = reduced ? 3 : floorLine ? 6 : 5;
  const span = reduced ? 0.79 : 0.37 + 0.56 * easeOut(progress * 4);
  for (let i = 0; i < count; i++) {
    const d = seed01(seed * 37 + i);
    const x = width * (0.16 + 0.28 * d);
    const y = -height * (0.16 + 0.58 * ((i + 0.3) / count));
    const end = width * Math.min(0.99, span + d * 0.14);
    const delta = height * (d - 0.5) * 0.8;
    line(c, x, y, end, y + delta, ink.shadow, 6);
    shard(c, x, y, end - x, delta, 0.24, ink.edge);
    line(c, x + 2, y, end - 5, y + delta, ink.core, 1 + d);
  }
}

export function flaringArrow(c: Canvas, span: number, rise: number, ink: EnemyInk, reduced: boolean): void {
  c.beginPath();
  c.moveTo(-span * 0.95, rise * 0.41);
  c.bezierCurveTo(-span * 0.48, -rise * 0.85, -span * 0.22, rise * 0.47, span * 0.29, 0);
  c.bezierCurveTo(-span * 0.22, rise * 0.84, -span * 0.56, rise * 0.22, -span * 0.95, rise * 0.41);
  c.fillStyle = ink.shadow;
  c.fill();
  c.beginPath();
  c.moveTo(-span * 0.71, rise * 0.21);
  c.quadraticCurveTo(-span * 0.33, -rise * 0.48, span * 0.32, 0);
  c.quadraticCurveTo(-span * 0.37, rise * 0.48, -span * 0.71, rise * 0.21);
  c.fillStyle = ink.edge;
  c.fill();
  shard(c, -span * 0.43, rise * 0.04, span * 0.78, -rise * 0.04, 0.8, ink.core);
  if (!reduced) {
    line(c, -span * 0.65, -rise * 0.33, -span * 0.14, -rise * 0.29, ink.edge, 1.8);
    line(c, -span * 0.6, rise * 0.47, -span * 0.19, rise * 0.37, ink.core, 1.1);
  }
}

export function compressedWave(c: Canvas, art: AttackShape): void {
  const { width, height, progress, reduced, ink, seed } = art;
  const front = width * (reduced ? 0.93 : 0.45 + 0.52 * easeOut(progress * 3.4));
  const pin = -height * 0.55;
  const arc = height * (0.46 - progress * 0.22);
  for (const [scale, color] of [
    [1.3, ink.shadow],
    [0.86, ink.edge],
    [0.24, ink.core],
  ] as const) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(1, pin + 2);
    c.bezierCurveTo(front * 0.31, pin - arc * scale, front * 0.74, pin - arc * scale, front, pin);
    c.bezierCurveTo(front * 0.77, pin + arc * scale, front * 0.4, pin + arc * scale, 1, pin + 2);
    c.fill();
  }
  c.save();
  c.translate(front * 0.86, pin);
  ring(c, 0, 0, Math.max(4, front * 0.14), arc * 1.3, -0.78, 0.78, ink.core, 1.45);
  c.restore();
  for (let i = 0; i < (reduced ? 2 : 8); i++) {
    const fraction = 0.28 + 0.59 * seed01(seed + i);
    const distance = front * fraction;
    const rise = (i % 2 === 0 ? -1 : 1) * arc * (0.38 + seed01(seed * 17 + i) * 0.46);
    const smear = (1 - fraction) * front * 0.48;
    shard(c, distance, pin + rise, -smear, rise * 0.13, 0.24, i % 3 === 0 ? ink.core : ink.edge);
  }
}

export function blossom(c: Canvas, art: AttackShape): void {
  const { width, height, progress, reduced, ink, seed } = art;
  const growth = reduced ? 0.77 : 0.43 + 0.57 * easeOut(progress * 3.4);
  const x = width / 2;
  const y = -height * 0.43;
  const span = Math.min(width * 0.48, height * 0.83) * growth;
  const petals = reduced ? 6 : 10;
  for (let petal = 0; petal < petals; petal++) {
    c.save();
    c.translate(x, y);
    c.rotate((petal * TAU) / petals + progress * (reduced ? 0 : 0.32));
    const length = span * (0.78 + seed01(seed + petal * 3) * 0.21);
    c.beginPath();
    c.moveTo(0, -3);
    c.bezierCurveTo(length * 0.35, -length * 0.45, length * 0.71, -length * 0.35, length, 0);
    c.bezierCurveTo(length * 0.76, length * 0.27, length * 0.43, length * 0.42, 0, 3);
    c.fillStyle = petal % 3 === 0 ? ink.core : ink.edge;
    c.fill();
    line(c, 5, 0, length * 0.81, 0, ink.shadow, 1.2);
    c.restore();
  }
  disc(c, x, y, span * 0.2, span * 0.2, ink.shadow);
  disc(c, x, y, span * 0.12, span * 0.12, ink.core);
  ring(c, x, -3, width * 0.48, 6 + progress * 9, 0, TAU, ink.edge, 1.65);
}

export function spiritGate(c: Canvas, art: AttackShape, shape: 'clone' | 'spirit'): void {
  const { width, height, ink, progress, seed, reduced } = art;
  const mid = width / 2;
  const depth = shape === 'clone' ? 0.46 : 0.61;
  const spread = reduced ? 0.85 : 0.54 + 0.39 * easeOut(progress * 3.3);
  disc(c, mid, -3, width * 0.49 * spread, 11 + progress * 8, ink.shadow);
  ring(c, mid, -5, width * 0.47 * spread, 10 + progress * 8, -0.24, TAU - 0.52, ink.edge, 2.2);
  for (let i = 0; i < (reduced ? 3 : 7); i++) {
    const base = 0.13 + seed01(seed * 27 + i) * 0.73;
    const x = width * base;
    const lift = height * depth * (0.65 + 0.35 * seed01(seed + i * 7));
    c.beginPath();
    c.moveTo(x - 5, -4);
    c.bezierCurveTo(x - 19, -lift * 0.61, mid + width * (base - 0.52), -lift * 0.44, mid + width * (base - 0.48) * 0.74, -lift);
    c.strokeStyle = i % 3 === 0 ? ink.core : ink.edge;
    c.lineWidth = i % 3 === 0 ? 1.4 : 2.85;
    c.stroke();
  }
}

export function domainHands(c: Canvas, art: AttackShape): void {
  const { width, height, progress, ink, reduced } = art;
  const stride = reduced ? 0.94 : 0.62 + 0.35 * easeOut(progress * 3.1);
  for (const side of [-1, 1]) {
    c.save();
    c.translate(width / 2 + side * width * 0.36, -height * 0.55);
    c.scale(side * -1, 1);
    const reach = width * 0.29 * stride;
    const palm = height * 0.12;
    c.fillStyle = ink.shadow;
    c.beginPath();
    c.moveTo(-width * 0.12, palm * 0.4);
    c.quadraticCurveTo(width * 0.05, -palm * 1.47, reach * 0.47, -palm * 0.75);
    c.lineTo(reach * 0.63, palm * 0.39);
    c.quadraticCurveTo(width * 0.07, palm * 1.12, -width * 0.12, palm * 0.77);
    c.fill();
    for (let finger = 0; finger < 4; finger++) {
      const shift = (finger - 1.6) * palm * 0.42;
      c.beginPath();
      c.moveTo(reach * 0.14, shift * 0.67);
      c.quadraticCurveTo(reach * 0.77, shift * 1.62 - palm * 0.43, reach * (1 - finger * 0.075), shift * 1.17 + palm * 0.04);
      c.strokeStyle = finger < 2 ? ink.core : ink.edge;
      c.lineWidth = Math.max(1.7, 3.9 - finger * 0.51);
      c.stroke();
    }
    c.restore();
  }
}
