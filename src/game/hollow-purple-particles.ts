import { disc, seed01, shard, TAU, type Canvas } from './technique-brush';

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

export function drawPurpleScatter(c: Canvas, { x, y, radius, age, power, tint, seed, reduced, flow, direction = 1 }: Scatter): void {
  if (power < 0.02 || age < 0 || (flow === 'burst' && age >= 1)) return;
  const normalCount = flow === 'burst' ? 48 : 34;
  const count = reduced ? 9 : normalCount;
  const opacity = c.globalAlpha * power * (reduced ? 0.72 : 1);
  c.save();
  if (!reduced) c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < count; i++) {
    const serial = seed + i * 23.728;
    const speed = seed01(serial + 3);
    const grain = seed01(serial + 10);
    const heavy = i % 4 === 0;
    const orb = i % 5 === 1;
    const offset = reduced ? 0 : seed01(serial);
    const life = flow === 'burst' ? age : (age * (0.036 + speed * 0.042) + offset) % 1;
    const phase = (i / count + offset * 0.34) * TAU + (reduced ? 0 : life * (flow === 'gather' ? 1.45 : 0.75));
    const vx = Math.cos(phase);
    const vy = Math.sin(phase);
    const eased = flow === 'burst' ? 1 - (1 - life) ** 2.2 : life;
    const spread = 0.9 + (heavy ? 2.85 : 3.55 + speed * 1.65);
    const distance = radius * (0.72 + spread * (flow === 'gather' ? 1 - eased : eased));
    const px = flow === 'wake' ? x - direction * distance * (0.76 + grain * 0.56) : x + vx * distance;
    const py = flow === 'wake' ? y + vy * radius * (0.58 + life * 1.15) : y + vy * distance * 0.84;
    const lift = flow === 'burst' ? (1 - age) ** 1.52 : 1 - Math.abs(life * 2 - 0.87) ** 1.6;
    const twinkle = reduced ? 1 : 0.72 + 0.28 * Math.sin(age * 19 + i * 3.7);
    c.globalAlpha = opacity * Math.max(0, lift) * twinkle * (heavy ? 0.98 : 0.62 + grain * 0.38);
    const length = (heavy ? 13 + speed * 20 : 6 + speed * 11) * (0.7 + radius / 74);
    const chase = flow === 'wake' ? -direction : flow === 'gather' ? -vx : vx;
    const color = i % 4 === 0 ? tint.lit : i % 3 === 0 ? tint.center : tint.body;
    if (orb) {
      const r = (1.6 + speed * 3.2) * (0.7 + radius / 95);
      disc(c, px, py, r * 2.1, r * 2.1, tint.body + '68');
      disc(c, px, py, r, r, '#ffffff');
    } else if (heavy && !reduced) {
      shard(c, px, py, chase * length * 1.35, vy * length * 0.85, 0.76, tint.body);
      shard(c, px, py, chase * length * 0.95, vy * length * 0.62, 0.28, '#ffffff');
    } else if (i % 3 === 0) {
      const size = 1.6 + seed01(serial + 2) * 3.4;
      disc(c, px, py, size * 0.75, size * 0.75, color);
    } else {
      shard(c, px, py, chase * length, vy * length * 0.58, 0.3, color);
    }
  }
  c.restore();
}

export function drawPurpleFlares(c: Canvas, { x, y, radius, age, power, tint, seed, reduced }: Fracture): void {
  if (age < 0 || age >= 1 || power < 0.02) return;
  const count = reduced ? 4 : 11;
  c.save();
  if (!reduced) c.globalCompositeOperation = 'lighter';
  c.globalAlpha *= power * (1 - age) ** 1.2 * (reduced ? 0.64 : 1);
  for (let i = 0; i < count; i++) {
    const serial = seed + i * 42.31;
    const angle = ((i + 0.52 * seed01(serial)) * TAU) / count;
    const reach = radius * (0.58 + age * 1.55);
    const vx = Math.cos(angle);
    const vy = Math.sin(angle) * 0.86;
    const sx = x + vx * reach;
    const sy = y + vy * reach;
    const length = (0.52 + seed01(serial + 3) * 1.26) * radius * (0.8 + 0.6 * age);
    shard(c, sx, sy, vx * length, vy * length, 0.72, tint.body);
    shard(c, sx, sy, vx * length * 0.76, vy * length * 0.76, 0.24, i % 2 === 0 ? '#ffffff' : tint.lit);
  }
  c.restore();
}

export function drawPurpleFractures(c: Canvas, { x, y, radius, age, power, tint, seed, reduced }: Fracture): void {
  if (power < 0.02) return;
  const count = reduced ? 2 : 7;
  const cycle = reduced ? 0 : Math.floor(age * 0.36);
  c.save();
  if (!reduced) c.globalCompositeOperation = 'lighter';
  c.globalAlpha *= power * (reduced ? 0.68 : 1);
  c.lineJoin = 'bevel';
  c.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const serial = seed + i * 39.85 + cycle * 41.9;
    const phase = (i * TAU) / count + seed01(serial) * (TAU / count) + age * 0.026;
    const sx = Math.cos(phase);
    const sy = Math.sin(phase) * 0.85;
    const reach = radius * (1.22 + seed01(serial + 2) * 1.72);
    const elbowX = x + sx * reach * 0.58 - sy * radius * 0.34;
    const elbowY = y + sy * reach * 0.58 + sx * radius * 0.34;
    const fork = (i % 2 === 0 ? 1 : -1) * (0.22 + seed01(serial + 4) * 0.52) * radius;
    c.beginPath();
    c.moveTo(x + sx * radius * 0.64, y + sy * radius * 0.66);
    c.lineTo(x + sx * reach * 0.4 + sy * fork, y + sy * reach * 0.4 - sx * fork);
    c.lineTo(elbowX, elbowY);
    c.lineTo(x + sx * reach * 0.8 + sy * fork * 0.14, y + sy * reach * 0.8 - sx * fork * 0.14);
    c.lineTo(x + sx * reach, y + sy * reach);
    if (!reduced) {
      c.moveTo(elbowX, elbowY);
      c.lineTo(elbowX - sy * fork * 0.58 + sx * radius * 0.28, elbowY + sx * fork * 0.58 + sy * radius * 0.28);
      c.lineTo(elbowX - sy * fork * 1.4 + sx * radius * 0.42, elbowY + sx * fork * 1.4 + sy * radius * 0.42);
    }
    c.lineWidth = 5.4 + seed01(serial + 8) * Math.min(radius * 0.085, 5.2);
    c.strokeStyle = tint.body + '7a';
    c.stroke();
    c.lineWidth = 2.6 + seed01(serial + 9) * 1.4;
    c.strokeStyle = tint.lit;
    c.stroke();
    c.lineWidth = reduced ? 1.1 : 1.45;
    c.strokeStyle = '#ffffff';
    c.stroke();
  }
  c.restore();
}
