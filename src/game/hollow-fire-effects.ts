import { BLUE_PALETTE, drawEnergySphere, drawFusionFlash, drawOrbitalBridge, drawPurpleExplosion, RED_PALETTE, VIOLET_PALETTE } from './hollow-purple-burst';
import { GOJO_PURPLE_BURST_FRAME, GOJO_PURPLE_CONTACT_FRAMES, GOJO_PURPLE_STARTUP, hollowPurpleChargeFrames } from './hollow-purple-timing';
import { drawPurpleFlares, drawPurpleFractures, drawPurpleScatter, type PurplePalette } from './hollow-purple-particles';
import { decay, disc, easeOut, seed01, shard, TAU, unit, type Canvas } from './technique-brush';
import type { Effect } from './types';

function fireTail(c: Canvas, x: number, y: number, radius: number, direction: number, tint: PurplePalette, phase: number, reduced: boolean): void {
  c.save();
  c.translate(x, y);
  c.scale(direction, 1);
  if (!reduced) c.globalCompositeOperation = 'lighter';
  const tail = c.createLinearGradient(-radius * 6.2, 0, radius * 0.6, 0);
  tail.addColorStop(0, tint.haze);
  tail.addColorStop(0.28, tint.dark + '82');
  tail.addColorStop(0.62, tint.body + 'cc');
  tail.addColorStop(0.88, tint.lit + 'ee');
  tail.addColorStop(1, '#ffffff');
  c.fillStyle = tail;
  const tongues = reduced ? 3 : 6;
  for (let i = 0; i < tongues; i++) {
    const turn = i - (tongues - 1) * 0.5;
    const ripple = Math.sin(phase + i * 2.05) * radius * 0.46;
    const reach = radius * (3.8 + seed01(i * 18 + 9) * 2.4);
    const bend = turn * radius * 0.54;
    c.beginPath();
    c.moveTo(radius * 0.52, bend * 0.36);
    c.bezierCurveTo(-reach * 0.28, bend * 1.38, -reach * 0.58, bend - ripple, -reach, bend + ripple);
    c.quadraticCurveTo(-reach * 0.74, bend + radius * 0.3 + ripple, -reach * 0.48, bend + radius * 0.14);
    c.bezierCurveTo(-reach * 0.28, bend + radius * 0.56, -radius, bend * 0.62, radius * 0.52, bend * 0.36);
    c.fill();
  }
  c.restore();
}

function slipstreamRings(c: Canvas, x: number, y: number, radius: number, direction: number, distance: number, reduced: boolean): void {
  if (reduced) return;
  c.save();
  c.translate(x, y);
  c.scale(direction, 1);
  c.globalCompositeOperation = 'lighter';
  const count = 4;
  for (let i = 0; i < count; i++) {
    const cycle = (distance / 115 + i / count) % 1;
    const rx = radius * (0.28 + cycle * 0.24);
    const ry = radius * (0.95 + cycle * 0.75);
    const ox = -cycle * radius * 4.4;
    c.globalAlpha = (1 - cycle) ** 1.3 * 0.62;
    c.strokeStyle = i % 2 === 0 ? '#f6b8ff' : '#9c4dff';
    c.lineWidth = 3.2 * (1 - cycle) + 0.8;
    c.beginPath();
    c.ellipse(ox, 0, rx, ry, 0, 0, TAU);
    c.stroke();
  }
  c.restore();
}

function whiteGap(c: Canvas, x: number, y: number, radius: number, power: number): void {
  if (power <= 0.01) return;
  c.save();
  c.globalAlpha *= power;
  const flare = c.createRadialGradient(x, y, 1, x, y, radius);
  flare.addColorStop(0, '#ffffff');
  flare.addColorStop(0.22, '#fff5ffea');
  flare.addColorStop(0.46, '#e69effa8');
  flare.addColorStop(1, '#b786ff00');
  disc(c, x, y, radius, radius * 0.62, flare);
  shard(c, x, y, radius * 0.96, -radius * 0.04, 0.22, '#fff5fed8');
  shard(c, x, y, -radius * 0.74, radius * 0.12, 0.22, '#fff5fe96');
  c.restore();
}

function violetOrb(c: Canvas, x: number, y: number, radius: number, time: number, reduced: boolean): void {
  const phase = reduced ? 0.15 : time * 0.21;
  drawEnergySphere(c, x, y, radius, VIOLET_PALETTE, phase, reduced, true);
  drawPurpleFractures(c, { x, y, radius: radius * 1.04, age: time, power: 0.98, tint: VIOLET_PALETTE, seed: 13, reduced });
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
  const radius = 12 + energy * 14;
  const ignition = unit(age / 18);
  const seed = direction === 1 ? 23 : 249;
  c.save();
  c.globalAlpha *= fade;
  drawPurpleFlares(c, { x, y, radius: radius * 1.18, age: ignition, power: 0.95, tint, seed, reduced });
  drawPurpleScatter(c, { x, y, radius, age: ignition, power: 0.96, tint, seed, reduced, flow: 'burst' });
  drawPurpleScatter(c, {
    x,
    y,
    radius: radius * 1.08,
    age,
    power: energy * 0.9,
    tint,
    seed: seed + 42,
    reduced,
    flow: direction === 1 ? 'gather' : 'wake',
    direction,
  });
  drawPurpleFractures(c, {
    x,
    y,
    radius: radius * 1.06,
    age,
    power: (0.28 + energy * 0.62) * decay(ignition, 0.16, 0.84) + energy * 0.28,
    tint,
    seed,
    reduced,
  });
  c.globalAlpha *= energy;
  fireTail(c, x, y, 15 + energy * 5, direction, tint, age * 0.24, reduced);
  drawEnergySphere(c, x, y, radius, tint, age * 0.26 * direction, reduced, false);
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
  const purpleEnergy = easeOut((age - (violetAt - 7)) / 9);
  const originX = 16 + bloom * 14;
  const originY = -4;

  // Helical orbital convergence: Blue & Red spiral rapidly into each other as they fuse!
  const orbitSpan = (1 - converge) * 62;
  const orbitAngle = reduced ? 0 : converge * Math.PI * 2.15 + Math.sin(age * 0.14) * 0.22;
  const blueX = originX - Math.cos(orbitAngle) * orbitSpan * 1.08;
  const blueY = originY + 8 - Math.sin(orbitAngle) * orbitSpan * 0.44;
  const redX = originX + Math.cos(orbitAngle) * orbitSpan * 0.88;
  const redY = originY - 6 + Math.sin(orbitAngle) * orbitSpan * 0.44;

  // Dual-color lightning bridge snapping violently between approaching Blue & Red orbs.
  if (age >= redAt + 10 && purpleEnergy < 0.92) {
    const bridgePower = (0.34 + 0.66 * converge) * (1 - purpleEnergy * 0.85);
    drawOrbitalBridge(c, blueX, blueY, redX, redY, bridgePower, age, reduced);
  }

  chargingOrb(c, { x: blueX, y: blueY, age: age - blueAt, energy: blueEnergy, fade: 1 - purpleEnergy, direction: 1, tint: BLUE_PALETTE, reduced });
  chargingOrb(c, { x: redX, y: redY, age: age - redAt, energy: redEnergy, fade: 1 - purpleEnergy, direction: -1, tint: RED_PALETTE, reduced });

  if (age >= fuse && age < violetAt + 10) {
    const spill = unit((age - fuse) / (violetAt + 10 - fuse));
    drawPurpleScatter(c, { x: originX - 10, y: originY, radius: 28, age: spill, seed: 92, power: 1, tint: BLUE_PALETTE, reduced, flow: 'burst' });
    drawPurpleScatter(c, { x: originX + 12, y: originY, radius: 28, age: spill, seed: 132, power: 1, tint: RED_PALETTE, reduced, flow: 'burst' });
    drawPurpleFlares(c, { x: originX, y: originY, radius: 38, age: spill, power: 0.94, tint: VIOLET_PALETTE, seed: 101, reduced });
  }

  if (purpleEnergy <= 0) return;
  c.save();
  c.globalAlpha *= purpleEnergy;
  const radius = 20 + 13 * purpleEnergy + bloom * (reduced ? 16 : 26);
  drawFusionFlash(c, originX, originY, (age - (violetAt - 7)) / 24, reduced);
  drawPurpleScatter(c, {
    x: originX,
    y: originY,
    radius: radius * 1.15,
    age: (age - violetAt + 7) / 26,
    power: 1,
    tint: VIOLET_PALETTE,
    seed: 136,
    reduced,
    flow: 'burst',
  });
  violetOrb(c, originX, originY, radius, age, reduced);
  whiteGap(c, originX, originY, 125, Math.sin(purpleEnergy * Math.PI) * (reduced ? 0.35 : 0.78));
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
    const near = 1 - unit((span - x) / 120);
    const crack = 15 + deposit * 16 + near * 28;
    const shaken = !reduced && ground.clear === 0;
    const drift = shaken ? (phase * (8 + deposit * 9) + deposit * 49) % 60 : 0;
    c.save();
    c.globalAlpha *= fringe;
    c.fillStyle = '#4e3358d0';
    c.beginPath();
    c.moveTo(x - 12, -2);
    c.lineTo(x - 8, -crack * 0.34);
    c.lineTo(x + 15, -crack * 0.6);
    c.lineTo(x + 26, 2);
    c.lineTo(x + 20, 8 + deposit * 10);
    c.lineTo(x - 4, 5);
    c.fill();
    c.fillStyle = i % 3 === 0 ? '#8757a2bd' : '#653e85bd';
    c.beginPath();
    c.moveTo(x - 10, 0);
    c.lineTo(x + deposit * 7, -crack * (0.54 + near * 0.28));
    c.lineTo(x + 12, -crack * 0.32);
    c.lineTo(x + 21, 0);
    c.lineTo(x + 4, 4);
    c.fill();
    // Glowing violet fissure crack seared into the earth.
    c.strokeStyle = near > 0.25 ? '#df72ffec' : '#311a4eec';
    c.lineWidth = 2 + near * 1.4;
    c.beginPath();
    c.moveTo(x - 3, 3);
    c.lineTo(x + 6, -3);
    c.lineTo(x + 11, 1);
    c.lineTo(x + 22, -1);
    c.moveTo(x + 6, -3);
    c.lineTo(x + 3, -9 - deposit * 7);
    c.stroke();

    const travel = span - x;
    const loft = shaken ? near * (8 + deposit * 20) * (drift / 22) : near * 4.4;
    shard(c, x + 5, -2 - loft, 4 + deposit * 12, -4 + deposit * 8, 1 + near * 0.85, i % 3 === 0 ? '#e592ffd9' : '#7b4899d4');
    if (shaken && travel < 110) {
      c.globalAlpha *= decay(drift / 60, 0.19, 0.81);
      disc(c, x - drift * 0.4, -4 - loft - drift * 0.4, 13 + deposit * 18, 5 + deposit * 9, '#b56ce678');
      disc(c, x + 9 + drift * 0.45, -14 - loft - drift * 0.55, 2.5 + deposit * 3, 2.5 + deposit * 3, '#ffd2ff');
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
  const extent = 86 + (reduced ? 156 : 330) * easeOut(t * 1.45);
  c.save();
  if (!reduced) c.globalCompositeOperation = 'lighter';
  c.globalAlpha *= (reduced ? 0.48 : 0.88) * decay(t, 0.06, 0.94) ** 1.55;
  const cloud = c.createRadialGradient(contact.x, contact.y, extent * 0.14, contact.x, contact.y, extent);
  cloud.addColorStop(0, '#ffffff');
  cloud.addColorStop(0.24, '#fab8ffe8');
  cloud.addColorStop(0.48, '#c742ffcc');
  cloud.addColorStop(0.76, '#5c18ba78');
  cloud.addColorStop(1, '#2d0b7300');
  disc(c, contact.x, contact.y, extent, extent * 0.94, cloud);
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
    const size = (reduced ? 44 : 56) * (1 - 0.36 * clear);
    const headX = head.x + fx.facing * 18 * decay(distance / 45, 0, 1);
    const wake = { x: headX, y: head.y, radius: size, power: 1, tint: VIOLET_PALETTE, seed: fx.id, reduced };
    slipstreamRings(c, headX, head.y, size, fx.facing, distance, reduced);
    drawPurpleScatter(c, { ...wake, age: distance * 0.22, flow: 'wake', direction: fx.facing });
    drawPurpleScatter(c, { ...wake, age: distance / 145, flow: 'burst' });
    if (!reduced) {
      drawPurpleScatter(c, { ...wake, tint: BLUE_PALETTE, seed: fx.id + 31, age: distance * 0.18, power: 0.45, flow: 'wake', direction: fx.facing });
      drawPurpleScatter(c, { ...wake, tint: RED_PALETTE, seed: fx.id + 67, age: distance * 0.21, power: 0.45, flow: 'wake', direction: fx.facing });
    }
    drawPurpleFlares(c, { ...wake, age: distance / 108 });
    fireTail(c, headX, head.y, size * 0.72, fx.facing, VIOLET_PALETTE, distance * 0.048, reduced);
    violetOrb(c, headX, head.y, size, distance * 0.44, reduced);
    c.restore();
  }

  const contact = fx.waveContact;
  if (contact === undefined) return;
  const { x, y, progress } = contact;
  const time = progress * GOJO_PURPLE_CONTACT_FRAMES;
  if (progress < burstAt) {
    const buildup = unit(progress / burstAt);
    const shiver = reduced ? 0 : Math.sin(time * 0.92) * (2.5 + buildup * 3.5);
    const size = (reduced ? 46 : 58) + shiver + 18 * easeOut(buildup * 1.3);
    c.save();
    c.translate(x - fx.facing * 12, y);

    // Imploding instability pressure rings pulling energy inward right before detonation.
    if (!reduced) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      const pullCycle = (time % 14) / 14;
      const pullR = size * (2.35 - pullCycle * 1.55);
      c.globalAlpha = pullCycle * 0.72;
      c.strokeStyle = buildup > 0.7 ? '#ffffff' : '#e780ff';
      c.lineWidth = 3.5 * pullCycle + 0.8;
      c.beginPath();
      c.arc(0, 0, pullR, 0, TAU);
      c.stroke();
      c.restore();
    }

    // Alternating Blue/Red instability sparks escaping the crushed sphere before explosion.
    drawPurpleScatter(c, {
      x: 0,
      y: 0,
      radius: size * 1.05,
      age: time,
      power: 0.55 + buildup * 0.45,
      tint: Math.floor(time / 6) % 2 === 0 ? BLUE_PALETTE : RED_PALETTE,
      seed: fx.id + 41,
      reduced,
      flow: 'gather',
    });

    violetOrb(c, 0, 0, size, time * 2.8, reduced);
    drawPurpleScatter(c, {
      x: fx.facing * size * 0.48,
      y: -6,
      radius: size * 0.88,
      age: (time % 12) / 12,
      power: 0.96,
      tint: VIOLET_PALETTE,
      seed: fx.id + Math.floor(time / 12) * 19,
      reduced,
      flow: 'burst',
    });
    const pulse = decay((time % 12) / 12, 0.03, 0.72);
    drawPurpleFlares(c, {
      x: fx.facing * size * 0.58,
      y: -6,
      radius: size * 0.85,
      age: 1 - pulse,
      power: 0.9,
      tint: VIOLET_PALETTE,
      seed: fx.id + 55,
      reduced,
    });
    whiteGap(c, fx.facing * size * 0.46, -6, size * (reduced ? 1.25 : 1.95), Math.max(pulse, buildup > 0.84 ? (buildup - 0.84) / 0.16 : 0));
    c.restore();
    return;
  }

  // EPIC MULTI-LAYER PARTICLE EXPLOSION ON DETONATION!
  const t = (progress - burstAt) / (1 - burstAt);
  const size = 62 + (reduced ? 112 : 206) * easeOut(t * 1.32);
  const fade = decay(t, 0.04, 0.96) ** 1.4;
  c.save();
  drawPurpleExplosion(c, x, y, t, fx.id + 203, reduced);
  c.globalAlpha *= fade;
  drawPurpleScatter(c, { x, y, radius: 68, age: t, power: 1, tint: VIOLET_PALETTE, seed: fx.id + 109, reduced, flow: 'burst' });
  if (!reduced) {
    drawPurpleScatter(c, { x, y, radius: 58, age: t * 0.92, power: 0.74, tint: BLUE_PALETTE, seed: fx.id + 151, reduced, flow: 'burst' });
    drawPurpleScatter(c, { x, y, radius: 58, age: t * 0.96, power: 0.74, tint: RED_PALETTE, seed: fx.id + 181, reduced, flow: 'burst' });
  }
  drawPurpleFlares(c, { x, y, radius: size * 0.76, age: t, power: 0.96, tint: VIOLET_PALETTE, seed: fx.id + 15, reduced });
  drawPurpleFractures(c, { x, y, radius: size * 0.96, age: time * 2.6, power: 0.92, tint: VIOLET_PALETTE, seed: fx.id, reduced });
  whiteGap(c, x, y, size * 1.22, Math.max(0.05, 1 - t * 1.8));
  c.restore();
}
