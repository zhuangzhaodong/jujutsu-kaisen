import { seed01, shard, TAU, type Canvas } from './technique-brush';

export interface PurplePalette {
  center: string;
  lit: string;
  body: string;
  dark: string;
  haze: string;
}

interface Scatter {
  x: number;
  y: number;
  radius: number;
  age: number;
  power: number;
  tint: PurplePalette;
  seed: number;
  reduced: boolean;
  flow: 'gather' | 'burst' | 'wake';
  direction?: number;
}

export function drawPurpleScatter(c: Canvas, { x, y, radius, age, power, tint, seed, reduced, flow, direction = 1 }: Scatter): void {
  if (power < 0.02 || age < 0 || (flow === 'burst' && age >= 1)) return;
  const normalCount = flow === 'burst' ? 38 : 27;
  const count = reduced ? 7 : normalCount;
  const opacity = c.globalAlpha * power * (reduced ? 0.7 : 1);
  c.save();
  for (let i = 0; i < count; i++) {
    const serial = seed + i * 23.728;
    const speed = seed01(serial + 3);
    const grain = seed01(serial + 10);
    const heavy = i % 4 === 0;
    const offset = reduced ? 0 : seed01(serial);
    const life = flow === 'burst' ? age : (age * (0.033 + speed * 0.037) + offset) % 1;
    const phase = (i / count + offset * 0.31) * TAU + (reduced ? 0 : life * 0.82);
    const vx = Math.cos(phase);
    const vy = Math.sin(phase);
    const spread = 0.87 + (heavy ? 2.7 : 3.45 + speed * 1.36);
    const distance = radius * (0.8 + spread * (flow === 'gather' ? 1 - life : life));
    const px = flow === 'wake' ? x - direction * distance * (0.73 + grain * 0.46) : x + vx * distance;
    const py = flow === 'wake' ? y + vy * radius * (0.54 + life * 1.04) : y + vy * distance * 0.79;
    const lift = flow === 'burst' ? (1 - age) ** 1.68 : 1 - Math.abs(life * 2 - 0.87) ** 1.6;
    c.globalAlpha = opacity * Math.max(0, lift) * (heavy ? 0.99 : 0.56 + grain * 0.43);
    const length = (heavy ? 11 + speed * 17 : 4 + speed * 9) * (0.65 + radius / 80);
    const chase = flow === 'wake' ? -direction : flow === 'gather' ? -vx : vx;
    const color = i % 4 === 0 ? tint.lit : i % 3 === 0 ? tint.center : tint.body;
    if (heavy && !reduced) {
      // Layer the loose outer shell and its small bright filament.
      shard(c, px, py, chase * length * 1.24, vy * length * 0.83, 0.73, tint.body);
      shard(c, px, py, chase * length, vy * length * 0.65, 0.29, color);
    } else if (i % 3 === 0) {
      c.fillStyle = color;
      const size = 1.2 + seed01(serial + 2) * 3.35;
      c.fillRect(px - size * 0.5, py - size * 0.5, size, size);
    } else {
      shard(c, px, py, chase * length, vy * length * 0.54, 0.28, color);
    }
  }
  c.restore();
}

export function drawPurpleFlares(c: Canvas, { x, y, radius, age, power, tint, seed, reduced }: Fracture): void {
  if (age < 0 || age >= 1 || power < 0.02) return;
  const count = reduced ? 3 : 8;
  c.save();
  c.globalAlpha *= power * (1 - age) ** 1.24 * (reduced ? 0.61 : 1);
  for (let i = 0; i < count; i++) {
    const serial = seed + i * 42.31;
    const angle = ((i + 0.63 * seed01(serial)) * TAU) / count;
    const reach = radius * (0.66 + age * 1.39);
    const vx = Math.cos(angle);
    const vy = Math.sin(angle) * 0.83;
    const sx = x + vx * reach;
    const sy = y + vy * reach;
    const length = (0.44 + seed01(serial + 3) * 1.14) * radius * (0.77 + 0.52 * age);
    shard(c, sx, sy, vx * length, vy * length, 0.74, tint.body);
    shard(c, sx, sy, vx * length * 0.73, vy * length * 0.73, 0.24, i % 3 === 0 ? tint.center : tint.lit);
  }
  c.restore();
}

interface Fracture {
  x: number;
  y: number;
  radius: number;
  age: number;
  power: number;
  tint: PurplePalette;
  seed: number;
  reduced: boolean;
}

export function drawPurpleFractures(c: Canvas, { x, y, radius, age, power, tint, seed, reduced }: Fracture): void {
  if (power < 0.02) return;
  const count = reduced ? 1 : 5;
  const cycle = reduced ? 0 : Math.floor(age * 0.31);
  c.save();
  c.globalAlpha *= power * (reduced ? 0.67 : 1);
  c.lineJoin = 'bevel';
  for (let i = 0; i < count; i++) {
    const serial = seed + i * 39.85 + cycle * 41.9;
    const phase = (i * TAU) / count + seed01(serial) * (TAU / count) + age * 0.021;
    const sx = Math.cos(phase);
    const sy = Math.sin(phase) * 0.82;
    const reach = radius * (1.15 + seed01(serial + 2) * 1.58);
    const elbowX = x + sx * reach * 0.6 - sy * radius * 0.33;
    const elbowY = y + sy * reach * 0.6 + sx * radius * 0.33;
    const fork = (i % 2 === 0 ? 1 : -1) * (0.2 + seed01(serial + 4) * 0.49) * radius;
    c.beginPath();
    c.moveTo(x + sx * radius * 0.72, y + sy * radius * 0.74);
    c.lineTo(x + sx * reach * 0.43 + sy * fork, y + sy * reach * 0.43 - sx * fork);
    c.lineTo(elbowX, elbowY);
    c.lineTo(x + sx * reach * 0.83 + sy * fork * 0.12, y + sy * reach * 0.83 - sx * fork * 0.12);
    c.lineTo(x + sx * reach, y + sy * reach);
    if (!reduced) {
      c.moveTo(elbowX, elbowY);
      c.lineTo(elbowX - sy * fork * 0.59 + sx * radius * 0.27, elbowY + sx * fork * 0.59 + sy * radius * 0.27);
      c.lineTo(elbowX - sy * fork * 1.42 + sx * radius * 0.36, elbowY + sx * fork * 1.42 + sy * radius * 0.36);
    }
    c.lineWidth = 3.6 + seed01(serial + 8) * Math.min(radius * 0.072, 4.7);
    c.strokeStyle = tint.dark + 'bb';
    c.stroke();
    c.lineWidth = (reduced ? 1.15 : 1.5) + seed01(serial + 9) * 0.58;
    c.strokeStyle = i % 3 === 0 ? tint.center : tint.lit;
    c.stroke();
  }
  c.restore();
}
