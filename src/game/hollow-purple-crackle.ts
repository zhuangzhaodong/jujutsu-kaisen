import { disc, seed01, TAU, type Canvas } from './technique-brush';

/** Hollow Purple grows from a palm-sized fused core into the full sphere as it travels. */
export const PURPLE_GROW_DISTANCE = 440;
export const PURPLE_START_SCALE = 0.3;

export function purpleOrbScale(distance: number): number {
  const t = Math.min(1, Math.max(0, distance / PURPLE_GROW_DISTANCE));
  const eased = 1 - (1 - t) ** 3;
  return PURPLE_START_SCALE + (1 - PURPLE_START_SCALE) * eased;
}

interface Crackle {
  x: number;
  y: number;
  radius: number;
  /** Frame clock; arcs re-roll every two frames so the surface flickers like struck flint. */
  tick: number;
  seed: number;
  power: number;
  reduced: boolean;
}

function surfaceArc(c: Canvas, x: number, y: number, radius: number, serial: number, bucket: number, reduced: boolean): void {
  const start = seed01(serial + bucket * 3.17) * TAU;
  const span = 0.42 + seed01(serial + bucket * 5.3 + 1) * 0.62;
  const steps = reduced ? 3 : 5;
  const points: [number, number][] = [];
  for (let s = 0; s <= steps; s++) {
    const f = s / steps;
    const edge = s === 0 || s === steps ? 0 : 1;
    const jitter = (seed01(serial + bucket * 7.9 + s * 11.3) - 0.5) * 0.26 * edge;
    const lift = 0.98 + 0.16 * Math.sin(f * Math.PI) + jitter;
    const angle = start + span * f + (seed01(serial + s * 2.1 + bucket) - 0.5) * 0.07 * edge;
    points.push([x + Math.cos(angle) * radius * lift, y + Math.sin(angle) * radius * lift * 0.94]);
  }
  const trace = () => {
    c.beginPath();
    const first = points[0];
    if (first === undefined) return;
    c.moveTo(first[0], first[1]);
    for (let p = 1; p < points.length; p++) {
      const point = points[p];
      if (point !== undefined) c.lineTo(point[0], point[1]);
    }
  };
  trace();
  c.lineWidth = reduced ? 4 : 7;
  c.strokeStyle = seed01(serial + bucket) > 0.62 ? '#78c6ff55' : '#b44dff55';
  c.stroke();
  c.lineWidth = 2.3;
  c.strokeStyle = seed01(serial + bucket) > 0.62 ? '#a8e2ffed' : '#f0b8ffee';
  c.stroke();
  c.lineWidth = 1;
  c.strokeStyle = '#ffffff';
  c.stroke();
  // A short outward spur on some arcs keeps the crackle electric without long zigzag bolts.
  if (!reduced && seed01(serial + bucket * 1.9 + 4) > 0.52) {
    const mid = points[Math.floor(points.length / 2)];
    if (mid === undefined) return;
    const dx = mid[0] - x;
    const dy = mid[1] - y;
    const rawLength = Math.hypot(dx, dy);
    const length = rawLength > 0 ? rawLength : 1;
    const reach = radius * (0.22 + seed01(serial + bucket + 9) * 0.3);
    const bend = (seed01(serial + bucket * 2.7 + 6) - 0.5) * reach * 0.8;
    c.beginPath();
    c.moveTo(mid[0], mid[1]);
    c.lineTo(mid[0] + (dx / length) * reach * 0.55 - (dy / length) * bend, mid[1] + (dy / length) * reach * 0.55 + (dx / length) * bend);
    c.lineTo(mid[0] + (dx / length) * reach, mid[1] + (dy / length) * reach);
    c.lineWidth = 1.6;
    c.strokeStyle = '#ffd9ffcc';
    c.stroke();
  }
}

/** 电光火石: flickering surface arcs, hot flint sparks and pin-point flashes hugging the purple sphere. */
export function drawSphereCrackle(c: Canvas, { x, y, radius, tick, seed, power, reduced }: Crackle): void {
  if (power < 0.03 || radius < 4) return;
  const bucket = Math.floor(tick / 2);
  c.save();
  if (!reduced) c.globalCompositeOperation = 'lighter';
  c.globalAlpha *= Math.min(1, power);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const arcs = reduced ? 2 : 6;
  for (let i = 0; i < arcs; i++) {
    const serial = seed + i * 19.37;
    if (seed01(serial + bucket * 4.41) < 0.3) continue;
    surfaceArc(c, x, y, radius, serial, bucket, reduced);
  }
  const sparks = reduced ? 5 : 18;
  for (let i = 0; i < sparks; i++) {
    const serial = seed + 300 + i * 13.91;
    const life = (tick * (0.052 + seed01(serial) * 0.055) + seed01(serial + 1)) % 1;
    const angle = seed01(serial + 2) * TAU + Math.floor(tick * 0.05 + seed01(serial + 3)) * 2.4;
    const isFlint = i % 3 === 0;
    const ox = Math.cos(angle);
    const oy = Math.sin(angle);
    // Tangential component for hot flint sparks shooting off the spinning rim.
    const tx = -oy;
    const ty = ox;
    const spin = isFlint ? 0.38 : 0.08;
    const dirX = ox + tx * spin;
    const dirY = oy + ty * spin;
    const fly = radius * (1.02 + life * (0.58 + seed01(serial + 4) * 0.72));
    const px = x + ox * fly + tx * life * radius * (isFlint ? 0.34 : 0.08);
    const py = y + oy * fly * 0.94 + ty * life * radius * (isFlint ? 0.34 : 0.08) + life * life * radius * 0.32;
    const streak = (4.5 + seed01(serial + 5) * 9.5) * (1 - life * 0.58);
    c.globalAlpha = Math.min(1, power) * (1 - life) ** 1.35;
    c.beginPath();
    c.moveTo(px - dirX * streak, py - dirY * streak);
    c.lineTo(px, py);
    c.lineWidth = isFlint ? 2.1 : 1.7;
    c.strokeStyle = isFlint ? (i % 6 === 0 ? '#fff2c2' : '#ffd27d') : i % 3 === 1 ? '#a8e2ff' : '#f0b8ff';
    c.stroke();
    disc(c, px, py, isFlint ? 1.6 : 1.3, isFlint ? 1.6 : 1.3, '#ffffff');
  }
  if (!reduced) {
    for (let i = 0; i < 3; i++) {
      const serial = seed + 600 + i * 7.7;
      if (seed01(serial + bucket * 6.2) < 0.48) continue;
      const angle = seed01(serial + bucket * 2.2) * TAU;
      const fx = x + Math.cos(angle) * radius * 0.98;
      const fy = y + Math.sin(angle) * radius * 0.92;
      c.globalAlpha = Math.min(1, power) * 0.9;
      disc(c, fx, fy, 9, 9, i === 0 ? '#ffd27d55' : '#a8e2ff55');
      disc(c, fx, fy, 3.2, 3.2, '#ffffff');
    }
  }
  c.restore();
}
