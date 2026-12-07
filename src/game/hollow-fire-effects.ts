import { GOJO_PURPLE_BURST_FRAME, GOJO_PURPLE_CONTACT_FRAMES, GOJO_PURPLE_STARTUP, hollowPurpleChargeFrames } from './hollow-purple-timing';
import { drawPurpleFlares, drawPurpleFractures, drawPurpleScatter, type PurplePalette } from './hollow-purple-particles';
import { decay, disc, easeOut, seed01, shard, TAU, unit, type Canvas } from './technique-brush';
import type { Effect } from './types';

const violet = {
  center: '#fffaff',
  lit: '#fecbff',
  body: '#e743fb',
  dark: '#7022cd',
  haze: '#490e9900',
};
const blue = { center: '#effdff', lit: '#77d8ff', body: '#2473ff', dark: '#173daa', haze: '#16267800' };
const red = { center: '#fff4db', lit: '#ffb86b', body: '#ff412b', dark: '#d82c16', haze: '#77152100' };

function glow(c: Canvas, x: number, y: number, radius: number, tint: PurplePalette, phase: number): void {
  const paint = c.createRadialGradient(x, y, radius * 0.4, x, y, radius * 1.98);
  paint.addColorStop(0, tint.lit);
  paint.addColorStop(0.27, tint.body + 'ed');
  paint.addColorStop(0.49, tint.dark + '98');
  paint.addColorStop(1, tint.haze);
  disc(c, x, y, radius * 1.98, radius * 1.98, paint);

  const pulp = c.createRadialGradient(x - radius * 0.27, y - radius * 0.24, 1, x, y, radius);
  pulp.addColorStop(0, '#ffffff');
  pulp.addColorStop(0.61, tint.center);
  pulp.addColorStop(0.84, tint.lit);
  pulp.addColorStop(1, tint.body);
  c.fillStyle = pulp;
  c.beginPath();
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * TAU;
    const wobble = 0.91 + 0.071 * Math.sin(angle * 4 + phase) + 0.065 * Math.sin(angle * 7 - phase * 1.4) + (i % 3 === 0 ? 0.079 : 0);
    const px = x + Math.cos(angle) * radius * wobble;
    const py = y + Math.sin(angle) * radius * wobble;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
  c.fill();
}

function fireTail(c: Canvas, x: number, y: number, radius: number, direction: number, tint: PurplePalette, phase: number): void {
  c.save();
  c.translate(x, y);
  c.scale(direction, 1);
  const tail = c.createLinearGradient(-radius * 5.4, 0, radius * 0.52, 0);
  tail.addColorStop(0, tint.haze);
  tail.addColorStop(0.34, tint.dark + '75');
  tail.addColorStop(0.64, tint.body + 'ba');
  tail.addColorStop(0.9, tint.body);
  tail.addColorStop(1, tint.lit);
  c.fillStyle = tail;
  for (let i = 0; i < 5; i++) {
    const turn = i - 2;
    const ripple = Math.sin(phase + i * 2.16) * radius * 0.5;
    const reach = radius * (3.5 + seed01(i * 18 + 9) * 2.0);
    const bend = turn * radius * 0.68;
    c.beginPath();
    c.moveTo(radius * 0.58, bend * 0.42);
    c.bezierCurveTo(-reach * 0.28, bend * 1.4, -reach * 0.57, bend - ripple, -reach, bend + ripple);
    c.quadraticCurveTo(-reach * 0.75, bend + radius * 0.31 + ripple, -reach * 0.5, bend + radius * 0.14);
    c.bezierCurveTo(-reach * 0.29, bend + radius * 0.6, -radius, bend * 0.64, radius * 0.58, bend * 0.42);
    c.fill();
  }
  c.restore();
}

function whiteGap(c: Canvas, x: number, y: number, radius: number, power: number): void {
  c.save();
  c.globalAlpha *= power;
  const flare = c.createRadialGradient(x, y, 1, x, y, radius);
  flare.addColorStop(0, '#ffffff');
  flare.addColorStop(0.19, '#fffaffda');
  flare.addColorStop(0.41, '#dfb0fd96');
  flare.addColorStop(1, '#b786ff00');
  disc(c, x, y, radius, radius * 0.58, flare);
  shard(c, x, y, radius * 0.9, -radius * 0.04, 0.23, '#fff2fecb');
  shard(c, x, y, -radius * 0.66, radius * 0.13, 0.23, '#fff2fe87');
  c.restore();
}

function violetOrb(c: Canvas, x: number, y: number, radius: number, time: number, reduced: boolean): void {
  const phase = reduced ? 0.1 : time * 0.18;
  for (let i = 0; i < 3; i++) {
    const angle = phase + (i * TAU) / 3;
    const sx = x + Math.cos(angle) * radius * 0.27;
    const sy = y + Math.sin(angle) * radius * 0.24;
    const plasma = c.createRadialGradient(sx, sy, radius * 0.39, sx, sy, radius * (1.29 + i * 0.14));
    plasma.addColorStop(0, '#ffa7ffcc');
    plasma.addColorStop(0.45, i === 1 ? '#d65cffdb' : '#ed31fcda');
    plasma.addColorStop(1, '#8f18e800');
    disc(c, sx, sy, radius * 1.65, radius * 1.65, plasma);
  }
  glow(c, x, y, radius, violet, phase);
  drawPurpleFractures(c, { x, y, radius, age: time, power: 0.94, tint: violet, seed: 13, reduced });
}

interface ChargingOrb {
  x: number;
  y: number;
  age: number;
  energy: number;
  fade: number;
  direction: 1 | -1;
  tint: PurplePalette;
  reduced: boolean;
}

function chargingOrb(c: Canvas, { x, y, age, energy, fade, direction, tint, reduced }: ChargingOrb): void {
  if (age < 0 || fade <= 0) return;
  const radius = 11 + energy * 11;
  const ignition = unit(age / 18);
  const seed = direction === 1 ? 23 : 249;
  c.save();
  c.globalAlpha *= fade;
  drawPurpleFlares(c, { x, y, radius: radius * 1.12, age: ignition, power: 0.92, tint, seed, reduced });
  drawPurpleScatter(c, { x, y, radius, age: ignition, power: 0.96, tint, seed, reduced, flow: 'burst' });
  drawPurpleScatter(c, { x, y, radius, age, power: energy * 0.84, tint, seed: seed + 42, reduced, flow: direction === 1 ? 'gather' : 'wake', direction });
  drawPurpleFractures(c, { x, y, radius, age, power: (0.24 + energy * 0.54) * decay(ignition, 0.16, 0.84) + energy * 0.23, tint, seed, reduced });
  c.globalAlpha *= energy;
  fireTail(c, x, y, 16 + energy * 3, direction, tint, age * 0.2);
  glow(c, x, y, radius, tint, age * 0.24);
  c.restore();
}

export function drawHollowFireCharge(c: Canvas, amount: number, reduced: boolean): void {
  const age = amount * GOJO_PURPLE_STARTUP;
  const { blue: blueAt, red: redAt, fuse, violet: violetAt } = hollowPurpleChargeFrames;
  if (age < blueAt) return;
  const blueEnergy = easeOut((age - blueAt) / 15);
  const redEnergy = easeOut((age - redAt) / 14);
  const converge = easeOut((age - fuse) / (violetAt - fuse));
  const bloom = easeOut((age - violetAt) / (GOJO_PURPLE_STARTUP - violetAt));
  const purpleEnergy = easeOut((age - (violetAt - 8)) / 9);
  const vibration = reduced ? 0 : Math.sin(age * 0.31) * 3.5;
  const origin = 14 + bloom * 12;
  const blueX = origin - (1 - converge) * 67;
  const redX = origin + (1 - converge) * 47;

  chargingOrb(c, { x: blueX, y: 9 + vibration, age: age - blueAt, energy: blueEnergy, fade: 1 - purpleEnergy, direction: 1, tint: blue, reduced });
  chargingOrb(c, { x: redX, y: -5 - vibration, age: age - redAt, energy: redEnergy, fade: 1 - purpleEnergy, direction: -1, tint: red, reduced });
  if (age >= fuse && age < violetAt + 7) {
    const spill = unit((age - fuse) / (violetAt + 7 - fuse));
    drawPurpleScatter(c, { x: origin - 12, y: -5, radius: 23, age: spill, seed: 92, power: 0.97, tint: blue, reduced, flow: 'burst' });
    drawPurpleScatter(c, { x: origin + 16, y: 1, radius: 26, age: spill, seed: 132, power: 0.97, tint: red, reduced, flow: 'burst' });
    drawPurpleFlares(c, { x: origin, y: -3, radius: 33, age: spill, power: 0.88, tint: violet, seed: 101, reduced });
  }
  if (purpleEnergy <= 0) return;
  c.save();
  c.globalAlpha *= purpleEnergy;
  const radius = 18 + 11 * purpleEnergy + bloom * (reduced ? 16 : 23);
  drawPurpleScatter(c, { x: origin, y: -3, radius, age: (age - violetAt + 8) / 28, power: 0.95, tint: violet, seed: 136, reduced, flow: 'burst' });
  violetOrb(c, origin, -3, radius, age, reduced);
  whiteGap(c, origin, -3, 105, Math.sin(purpleEnergy * Math.PI) * (reduced ? 0.31 : 0.69));
  c.restore();
}

function groundScar(c: Canvas, fx: Effect, ground: NonNullable<Effect['waveGround']>, reduced: boolean): void {
  const span = Math.abs(ground.endX - ground.startX);
  const width = 20;
  const count = Math.ceil(span / width);
  const phase = fx.progress * 125;
  c.save();
  c.translate(ground.startX, ground.y);
  c.scale(fx.facing, 1);

  for (let i = Math.max(0, Math.floor(ground.clear * count) - 1); i < count; i++) {
    const deposit = seed01(fx.id * 11 + i * 47);
    const x = i * width;
    const fringe = unit((x - span * ground.clear + width) / (width * 2.2));
    const near = 1 - unit((span - x) / 109);
    const crack = 14 + deposit * 15 + near * 24;
    const shaken = !reduced && ground.clear === 0;
    const drift = shaken ? (phase * (8 + deposit * 9) + deposit * 49) % 60 : 0;
    c.save();
    c.globalAlpha *= fringe;
    c.fillStyle = '#614b52c9';
    c.beginPath();
    c.moveTo(x - 12, -2);
    c.lineTo(x - 8, -crack * 0.32);
    c.lineTo(x + 15, -crack * 0.57);
    c.lineTo(x + 26, 2);
    c.lineTo(x + 20, 8 + deposit * 10);
    c.lineTo(x - 4, 5);
    c.fill();
    c.fillStyle = i % 3 === 0 ? '#927268bd' : '#73596abd';
    c.beginPath();
    c.moveTo(x - 10, 0);
    c.lineTo(x + deposit * 7, -crack * (0.52 + near * 0.25));
    c.lineTo(x + 12, -crack * 0.3);
    c.lineTo(x + 21, 0);
    c.lineTo(x + 4, 4);
    c.fill();
    c.strokeStyle = '#261d30ec';
    c.lineWidth = 1.9 + near * 1.14;
    c.beginPath();
    c.moveTo(x - 3, 3);
    c.lineTo(x + 6, -3);
    c.lineTo(x + 11, 1);
    c.lineTo(x + 22, -1);
    c.moveTo(x + 6, -3);
    c.lineTo(x + 3, -8 - deposit * 6);
    c.stroke();

    const travel = span - x;
    const loft = shaken ? near * (7 + deposit * 18) * (drift / 23) : near * 4.4;
    shard(c, x + 5, -2 - loft, 4 + deposit * 11, -3 + deposit * 7, 1 + near * 0.8, i % 3 === 0 ? '#a17f77d9' : '#735065d4');
    if (shaken && travel < 86) {
      c.globalAlpha *= decay(drift / 60, 0.19, 0.81);
      disc(c, x - drift * 0.4, -3 - loft - drift * 0.37, 12 + deposit * 17, 4 + deposit * 9, '#a0809670');
      shard(c, x + 11 + drift * 0.5, -12 - loft - drift * 0.4, 4 + deposit * 9, -3, 0.83, '#ad849ad9');
    }
    c.restore();
  }
  c.restore();
}

const burstAt = GOJO_PURPLE_BURST_FRAME / GOJO_PURPLE_CONTACT_FRAMES;

export function drawHollowFireBackdrop(c: Canvas, fx: Effect, reduced: boolean): void {
  if (fx.waveGround !== undefined) groundScar(c, fx, fx.waveGround, reduced);
  const contact = fx.waveContact;
  if (contact === undefined || contact.progress < burstAt) return;
  const t = unit((contact.progress - burstAt) / (1 - burstAt));
  const extent = 71 + (reduced ? 142 : 288) * easeOut(t * 1.5);
  c.save();
  c.globalAlpha *= (reduced ? 0.44 : 0.8) * decay(t, 0.08, 0.92) ** 1.7;
  const cloud = c.createRadialGradient(contact.x, contact.y, extent * 0.19, contact.x, contact.y, extent);
  cloud.addColorStop(0, '#fff8ff');
  cloud.addColorStop(0.34, '#f7b2ffd9');
  cloud.addColorStop(0.57, '#a34dfbbc');
  cloud.addColorStop(0.84, '#672cc762');
  cloud.addColorStop(1, '#3c1e9100');
  disc(c, contact.x, contact.y, extent, extent, cloud);
  c.restore();
}

export function drawHollowFire(c: Canvas, fx: Effect, reduced: boolean): void {
  const head = fx.waveHead;
  if (head !== undefined) {
    const origin = fx.castOrigin ?? head;
    const distance = Math.abs(head.x - origin.x);
    const clear = fx.waveGround?.clear ?? 0;
    c.save();
    c.globalAlpha *= decay(clear, 0, 0.22);
    const size = (reduced ? 40 : 51) * (1 - 0.38 * clear);
    const headX = head.x + fx.facing * 17 * decay(distance / 45, 0, 1);
    const wake = { x: headX, y: head.y, radius: size, power: 0.95, tint: violet, seed: fx.id, reduced };
    drawPurpleScatter(c, { ...wake, age: distance * 0.19, flow: 'wake', direction: fx.facing });
    drawPurpleScatter(c, { ...wake, age: distance / 149, flow: 'burst' });
    drawPurpleFlares(c, { ...wake, age: distance / 110 });
    fireTail(c, headX, head.y, size * 0.68, fx.facing, violet, distance * 0.044);
    violetOrb(c, headX, head.y, size, distance * 0.42, reduced);
    c.restore();
  }

  const contact = fx.waveContact;
  if (contact === undefined) return;
  const { x, y, progress } = contact;
  const time = progress * GOJO_PURPLE_CONTACT_FRAMES;
  if (progress < burstAt) {
    const shiver = reduced ? 0 : Math.sin(time * 0.75) * 2.5;
    const size = (reduced ? 43 : 53) + shiver + 12 * easeOut(progress * 1.4);
    c.save();
    c.translate(x - fx.facing * 13, y);
    violetOrb(c, 0, 0, size, time * 2.5, reduced);
    drawPurpleScatter(c, {
      x: fx.facing * size * 0.54,
      y: -7,
      radius: size * 0.82,
      age: (time % 14) / 14,
      power: 0.91,
      tint: violet,
      seed: fx.id + Math.floor(time / 14) * 17,
      reduced,
      flow: 'burst',
    });
    const pulse = decay((time % 14) / 14, 0.03, 0.68);
    drawPurpleFlares(c, { x: fx.facing * size * 0.66, y: -7, radius: size * 0.72, age: 1 - pulse, power: 0.8, tint: violet, seed: fx.id + 55, reduced });
    whiteGap(c, fx.facing * size * 0.56, -7, size * (reduced ? 1.1 : 1.6), pulse);
    c.restore();
    return;
  }

  const t = (progress - burstAt) / (1 - burstAt);
  const size = 54 + (reduced ? 103 : 175) * easeOut(t * 1.36);
  const fade = decay(t, 0.04, 0.96) ** 1.5;
  c.save();
  c.globalAlpha *= fade;
  drawPurpleScatter(c, { x, y, radius: 56, age: t, power: 1, tint: violet, seed: fx.id + 109, reduced, flow: 'burst' });
  drawPurpleFlares(c, { x, y, radius: size * 0.69, age: t, power: 0.94, tint: violet, seed: fx.id + 15, reduced });
  drawPurpleFractures(c, { x, y, radius: size, age: time * 2.4, power: 0.78, tint: violet, seed: fx.id, reduced });
  whiteGap(c, x, y, size * 1.13, Math.max(0.05, 1 - t * 1.95));
  c.restore();
}
