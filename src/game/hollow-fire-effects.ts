import { BLUE_PALETTE, drawEnergySphere, drawFusionFlash, drawOrbitalBridge, drawPurpleExplosion, RED_PALETTE, VIOLET_PALETTE } from './hollow-purple-burst';
import { drawSphereCrackle, purpleOrbScale, PURPLE_START_SCALE } from './hollow-purple-crackle';
import { drawPurpleGroundPlow } from './hollow-purple-plow';
import { GOJO_PURPLE_BURST_FRAME, GOJO_PURPLE_CONTACT_FRAMES, GOJO_PURPLE_STARTUP, hollowPurpleChargeFrames } from './hollow-purple-timing';
import { drawPurpleFlares, drawPurpleFractures, drawPurpleScatter, type PurplePalette } from './hollow-purple-particles';
import { drawCrossStarburst } from './limitless-sakuga';
import { decay, disc, easeOut, seed01, shard, TAU, unit, type Canvas } from './technique-brush';
import type { Effect, Facing } from './types';

function fireTail(c: Canvas, x: number, y: number, radius: number, direction: number, tint: PurplePalette, phase: number, reduced: boolean): void {
  c.save();
  c.translate(x, y);
  c.scale(direction, 1);
  if (!reduced) c.globalCompositeOperation = 'lighter';
  const tail = c.createLinearGradient(-radius * 5.8, 0, radius * 0.6, 0);
  tail.addColorStop(0, tint.haze);
  tail.addColorStop(0.28, tint.dark + '88');
  tail.addColorStop(0.62, tint.body + 'd4');
  tail.addColorStop(0.88, tint.lit + 'f0');
  tail.addColorStop(1, '#ffffff');
  c.fillStyle = tail;
  const tongues = reduced ? 3 : 6;
  for (let i = 0; i < tongues; i++) {
    const turn = i - (tongues - 1) * 0.5;
    const ripple = Math.sin(phase + i * 2.05) * radius * 0.42;
    const reach = radius * (3.5 + seed01(i * 18 + 9) * 2.2);
    const bend = turn * radius * 0.48;
    c.beginPath();
    c.moveTo(radius * 0.52, bend * 0.36);
    c.bezierCurveTo(-reach * 0.28, bend * 1.32, -reach * 0.58, bend - ripple, -reach, bend + ripple);
    c.quadraticCurveTo(-reach * 0.74, bend + radius * 0.28 + ripple, -reach * 0.48, bend + radius * 0.14);
    c.bezierCurveTo(-reach * 0.28, bend + radius * 0.52, -radius, bend * 0.6, radius * 0.52, bend * 0.36);
    c.fill();
  }
  c.restore();
}

/**
 * Draws a roaring vertical/swirling anime elemental flame plume (左蓝焰 / 右红焰) flanking Gojo during Hollow Purple charge.
 */
function drawRoaringFlame(c: Canvas, x: number, y: number, radius: number, age: number, tint: PurplePalette, seed: number, reduced: boolean): void {
  const height = radius * (reduced ? 2.6 : 3.8);
  const tongues = reduced ? 3 : 6;
  c.save();
  c.translate(x, y);
  if (!reduced) c.globalCompositeOperation = 'lighter';

  const grad = c.createLinearGradient(0, radius * 1.15, 0, -height * 1.15);
  grad.addColorStop(0, tint.haze);
  grad.addColorStop(0.16, tint.body + 'b8');
  grad.addColorStop(0.32, '#ffffff');
  grad.addColorStop(0.52, tint.lit + 'eb');
  grad.addColorStop(0.76, tint.body + 'c4');
  grad.addColorStop(1, tint.haze);
  c.fillStyle = grad;

  for (let i = 0; i < tongues; i++) {
    const s = seed + i * 29.7;
    const offset = (i - (tongues - 1) * 0.5) * radius * 0.36;
    const sway = Math.sin(age * 0.34 + i * 1.9 + seed01(s) * 4) * radius * (0.45 + seed01(s + 2) * 0.42);
    const tipH = height * (0.72 + seed01(s + 4) * 0.56) * (0.9 + 0.12 * Math.sin(age * 0.46 + i));
    const width = radius * (0.44 + seed01(s + 6) * 0.28);
    const baseY = radius * (0.28 + seed01(s + 8) * 0.32);
    c.beginPath();
    c.moveTo(offset - width, baseY);
    c.bezierCurveTo(offset - width * 1.18, -tipH * 0.34, offset + sway * 0.4 - width * 0.45, -tipH * 0.72, offset + sway, -tipH);
    c.bezierCurveTo(offset + sway * 0.65 + width * 0.45, -tipH * 0.62, offset + width * 1.08, -tipH * 0.24, offset + width, baseY);
    c.quadraticCurveTo(offset, baseY + radius * 0.72, offset - width, baseY);
    c.closePath();
    c.fill();
  }

  // Rising incandescent flame embers lifting off the roaring blue/red flame!
  if (!reduced) {
    for (let i = 0; i < 6; i++) {
      const s = seed + 101 + i * 17.3;
      const cycle = (age * 0.045 + seed01(s)) % 1;
      const ex = (seed01(s + 2) - 0.5) * radius * 2.1 + Math.sin(cycle * 7 + i) * 8;
      const ey = -cycle * height * 1.25;
      c.globalAlpha = (1 - cycle) * 0.92;
      disc(c, ex, ey, 1.8 + seed01(s + 4) * 2.4, 1.8 + seed01(s + 4) * 2.4, i % 2 === 0 ? '#ffffff' : tint.lit);
    }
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
    const rx = radius * (0.26 + cycle * 0.24);
    const ry = radius * (0.94 + cycle * 0.72);
    const ox = -cycle * radius * 3.8;
    c.globalAlpha = (1 - cycle) ** 1.3 * 0.64;
    c.strokeStyle = i % 2 === 0 ? '#f6b8ff' : '#9c4dff';
    c.lineWidth = 3.6 * (1 - cycle) + 0.9;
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
  flare.addColorStop(0.24, '#fff5ffea');
  flare.addColorStop(0.48, '#e69effb0');
  flare.addColorStop(1, '#b786ff00');
  disc(c, x, y, radius, radius * 0.64, flare);
  shard(c, x, y, radius * 0.98, -radius * 0.04, 0.22, '#fff5fed8');
  shard(c, x, y, -radius * 0.78, radius * 0.12, 0.22, '#fff5fe96');
  c.restore();
}

function violetOrb(c: Canvas, x: number, y: number, radius: number, time: number, reduced: boolean, tick = time, crackle = 1): void {
  const phase = reduced ? 0.15 : time * 0.21;
  drawEnergySphere(c, x, y, radius, VIOLET_PALETTE, phase, reduced, true);
  drawPurpleFractures(c, { x, y, radius: radius * 1.06, age: time, power: 0.62, tint: VIOLET_PALETTE, seed: 13, reduced });
  drawSphereCrackle(c, { x, y, radius: radius * 1.02, tick, seed: 29, power: crackle, reduced });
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

function chargingFlameOrb(c: Canvas, { x, y, age, energy, fade, direction, tint, reduced }: ChargingOrb): void {
  if (age < 0 || fade <= 0) return;
  const radius = 14 + energy * 16;
  const ignition = unit(age / 16);
  const seed = direction === 1 ? 23 : 249;
  c.save();
  c.globalAlpha *= fade;
  drawPurpleFlares(c, { x, y, radius: radius * 1.18, age: ignition, power: 0.95, tint, seed, reduced });
  drawPurpleScatter(c, { x, y, radius, age: ignition, power: 0.96, tint, seed, reduced, flow: 'burst' });
  drawPurpleScatter(c, {
    x,
    y,
    radius: radius * 1.12,
    age,
    power: energy * 0.92,
    tint,
    seed: seed + 42,
    reduced,
    flow: 'gather',
    direction,
  });
  drawPurpleFractures(c, {
    x,
    y,
    radius: radius * 1.08,
    age,
    power: (0.3 + energy * 0.62) * decay(ignition, 0.16, 0.84) + energy * 0.3,
    tint,
    seed,
    reduced,
  });
  c.globalAlpha *= energy;
  drawRoaringFlame(c, x, y, radius, age, tint, seed + 71, reduced);
  drawEnergySphere(c, x, y, radius, tint, age * 0.26 * direction, reduced, false);
  c.restore();
}

/**
 * Hollow Purple (虚式「茈」) 3-stage charge choreography:
 * 1. 白蓝十字星芒闪光蓄力 (frames 2..32)
 * 2. 左蓝焰 + 右红焰 (screen-left Blue Flame + screen-right Red Flame, frames 24..104)
 * 3. 融合紫白强闪 -> Giant Purple Singularity swell (frames 96..148)
 */
export function drawHollowFireCharge(c: Canvas, amount: number, facing: Facing, reduced: boolean): void {
  const age = amount * GOJO_PURPLE_STARTUP;
  const { star: starAt, blue: blueAt, red: redAt, fuse, flash: flashAt, violet: violetAt } = hollowPurpleChargeFrames;

  // STAGE 1: 白蓝十字星芒闪光蓄力 (White-Blue Cross Starburst Flash Charge)
  if (age >= starAt && age <= 34) {
    const p = unit((age - starAt) / (34 - starAt));
    const glint = Math.sin(p * Math.PI) ** 0.7;
    const spanX = (reduced ? 76 : 142) * (0.32 + glint * 0.88);
    const spanY = (reduced ? 50 : 94) * (0.32 + glint * 0.88);
    drawCrossStarburst(c, 8, -6, spanX, spanY, 8 + 7 * glint, '#1d74ff', '#aef0ff', -0.05 + p * 0.1, glint, reduced);
  }

  if (age < blueAt) return;
  const blueEnergy = easeOut((age - blueAt) / 14);
  const redEnergy = easeOut((age - redAt) / 14);
  const converge = easeOut((age - fuse) / (flashAt + 8 - fuse));
  const bloom = easeOut((age - violetAt) / (GOJO_PURPLE_STARTUP - violetAt));
  const purpleEnergy = easeOut((age - flashAt) / 14);

  const originX = 14 + bloom * 22;
  const originY = -6 + bloom * 6;

  // Screen-space LEFT Blue Flame + Screen-space RIGHT Red Flame!
  // (drawLimitlessPalm has c.scale(facing, 1), so multiplying offset by `facing` guarantees
  // Blue is strictly on screen-LEFT and Red is strictly on screen-RIGHT regardless of Gojo's facing!)
  const orbitSpan = (1 - converge) * (reduced ? 72 : 96);
  const spiralAngle = reduced ? 0 : converge * Math.PI * 1.45;
  const leftScreenDir = -facing;
  const rightScreenDir = facing;

  const blueX = originX + leftScreenDir * Math.cos(spiralAngle) * orbitSpan;
  const blueY = originY + 2 - Math.sin(spiralAngle) * orbitSpan * 0.42;
  const redX = originX + rightScreenDir * Math.cos(spiralAngle) * orbitSpan;
  const redY = originY - 2 + Math.sin(spiralAngle) * orbitSpan * 0.42;

  // Dual-color lightning bridge ripping violently between Left Blue Flame and Right Red Flame!
  if (age >= redAt + 6 && purpleEnergy < 0.9) {
    const bridgePower = (0.4 + 0.6 * converge) * (1 - purpleEnergy * 0.85);
    drawOrbitalBridge(c, blueX, blueY, redX, redY, bridgePower, age, reduced);
  }

  // STAGE 2: 左蓝焰 + 右红焰
  chargingFlameOrb(c, { x: blueX, y: blueY, age: age - blueAt, energy: blueEnergy, fade: 1 - purpleEnergy, direction: 1, tint: BLUE_PALETTE, reduced });
  chargingFlameOrb(c, { x: redX, y: redY, age: age - redAt, energy: redEnergy, fade: 1 - purpleEnergy, direction: -1, tint: RED_PALETTE, reduced });

  // STAGE 3: 融合紫白强闪 + Giant Violet Singularity Swell!
  if (age >= fuse && age < violetAt + 14) {
    const spill = unit((age - fuse) / (violetAt + 14 - fuse));
    drawPurpleScatter(c, { x: originX - 12, y: originY, radius: 34, age: spill, seed: 92, power: 1, tint: BLUE_PALETTE, reduced, flow: 'burst' });
    drawPurpleScatter(c, { x: originX + 12, y: originY, radius: 34, age: spill, seed: 132, power: 1, tint: RED_PALETTE, reduced, flow: 'burst' });
    drawPurpleFlares(c, { x: originX, y: originY, radius: 48, age: spill, power: 0.96, tint: VIOLET_PALETTE, seed: 101, reduced });
  }

  if (purpleEnergy <= 0) return;
  c.save();
  c.globalAlpha *= purpleEnergy;
  // The fused core stays compact in the palm; it only swells into the full sphere after release.
  const radius = 78 * PURPLE_START_SCALE * (0.45 + 0.4 * purpleEnergy + 0.15 * bloom);
  drawFusionFlash(c, originX, originY, (age - flashAt) / 26, reduced);
  const starFade = decay(unit((age - flashAt) / 26), 0.1, 0.9);
  if (starFade > 0.02) {
    drawCrossStarburst(
      c,
      originX,
      originY,
      (reduced ? 105 : 220) * starFade,
      (reduced ? 66 : 138) * starFade,
      18 * starFade,
      '#c842ff',
      '#f8c8ff',
      0,
      starFade,
      reduced,
    );
  }
  drawPurpleScatter(c, {
    x: originX,
    y: originY,
    radius: radius * 1.18,
    age: (age - flashAt) / 28,
    power: 1,
    tint: VIOLET_PALETTE,
    seed: 136,
    reduced,
    flow: 'burst',
  });
  violetOrb(c, originX, originY, radius, age, reduced);
  whiteGap(c, originX, originY, 155, Math.sin(purpleEnergy * Math.PI) * (reduced ? 0.42 : 0.92));
  c.restore();
}

const burstAt = GOJO_PURPLE_BURST_FRAME / GOJO_PURPLE_CONTACT_FRAMES;

export function drawHollowFireBackdrop(c: Canvas, fx: Effect, reduced: boolean): void {
  if (fx.waveGround !== undefined) {
    drawPurpleGroundPlow(c, fx, fx.waveGround, fx.waveHead?.x ?? fx.waveContact?.x, reduced);
  }
  const contact = fx.waveContact;
  if (contact === undefined || contact.progress < burstAt) return;
  const t = unit((contact.progress - burstAt) / (1 - burstAt));
  const extent = 104 + (reduced ? 168 : 370) * easeOut(t * 1.45);
  c.save();
  if (!reduced) c.globalCompositeOperation = 'lighter';
  c.globalAlpha *= (reduced ? 0.52 : 0.92) * decay(t, 0.06, 0.94) ** 1.5;
  const cloud = c.createRadialGradient(contact.x, contact.y, extent * 0.14, contact.x, contact.y, extent);
  cloud.addColorStop(0, '#ffffff');
  cloud.addColorStop(0.24, '#fab8ffea');
  cloud.addColorStop(0.48, '#c742ffd4');
  cloud.addColorStop(0.76, '#5c18ba80');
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
    c.globalAlpha *= decay(clear, 0, 0.24);
    // Hollow Purple leaves the palm compact and keeps swelling while it plows forward.
    const grow = purpleOrbScale(distance);
    const size = (reduced ? 62 : fx.enhanced === true ? 84 : 78) * grow * (1 - 0.34 * clear);
    const headX = head.x + fx.facing * 18 * decay(distance / 45, 0, 1);
    const wake = { x: headX, y: head.y, radius: size, power: 1, tint: VIOLET_PALETTE, seed: fx.id, reduced };
    slipstreamRings(c, headX, head.y, size, fx.facing, distance, reduced);
    drawPurpleScatter(c, { ...wake, age: distance * 0.22, flow: 'wake', direction: fx.facing });
    drawPurpleScatter(c, { ...wake, age: distance / 145, flow: 'burst' });
    if (!reduced) {
      drawPurpleScatter(c, { ...wake, tint: BLUE_PALETTE, seed: fx.id + 31, age: distance * 0.18, power: 0.48, flow: 'wake', direction: fx.facing });
      drawPurpleScatter(c, { ...wake, tint: RED_PALETTE, seed: fx.id + 67, age: distance * 0.21, power: 0.48, flow: 'wake', direction: fx.facing });
    }
    drawPurpleFlares(c, { ...wake, age: distance / 108 });
    fireTail(c, headX, head.y, size * 0.72, fx.facing, VIOLET_PALETTE, distance * 0.048, reduced);
    violetOrb(c, headX, head.y, size, distance * 0.44, reduced, distance / 17, 0.75 + 0.25 * grow);
    c.restore();
  }

  const contact = fx.waveContact;
  if (contact === undefined) return;
  const { x, y, progress } = contact;
  const time = progress * GOJO_PURPLE_CONTACT_FRAMES;
  if (progress < burstAt) {
    const buildup = unit(progress / burstAt);
    const shiver = reduced ? 0 : Math.sin(time * 1.15) * (3.5 + buildup * 4.5);
    const reached = purpleOrbScale(Math.abs(x - (fx.castOrigin?.x ?? x)));
    const swell = reached + (1 - reached) * easeOut(buildup * 1.2);
    const size = ((reduced ? 64 : 82) + 20 * easeOut(buildup * 1.3)) * swell + shiver;
    c.save();
    c.translate(x - fx.facing * 12, y);

    if (!reduced) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      const pullCycle = (time % 11) / 11;
      const pullR = size * (2.35 - pullCycle * 1.55);
      c.globalAlpha = pullCycle * 0.78;
      c.strokeStyle = buildup > 0.65 ? '#ffffff' : '#e780ff';
      c.lineWidth = 4.2 * pullCycle + 0.9;
      c.beginPath();
      c.arc(0, 0, pullR, 0, TAU);
      c.stroke();
      c.restore();
    }

    drawPurpleScatter(c, {
      x: 0,
      y: 0,
      radius: size * 1.05,
      age: time,
      power: 0.6 + buildup * 0.4,
      tint: Math.floor(time / 5) % 2 === 0 ? BLUE_PALETTE : RED_PALETTE,
      seed: fx.id + 41,
      reduced,
      flow: 'gather',
    });

    violetOrb(c, 0, 0, size, time * 2.8, reduced, time, 1);
    whiteGap(c, fx.facing * size * 0.4, -6, size * (reduced ? 1.35 : 2.1), Math.max(0.35, buildup));
    c.restore();
    return;
  }

  // EPIC MULTI-LAYER PARTICLE EXPLOSION ON DETONATION!
  const t = (progress - burstAt) / (1 - burstAt);
  const size = 78 + (reduced ? 128 : 240) * easeOut(t * 1.32);
  const fade = decay(t, 0.04, 0.96) ** 1.38;
  c.save();
  drawPurpleExplosion(c, x, y, t, fx.id + 203, reduced);
  c.globalAlpha *= fade;
  drawPurpleScatter(c, { x, y, radius: 82, age: t, power: 1, tint: VIOLET_PALETTE, seed: fx.id + 109, reduced, flow: 'burst' });
  if (!reduced) {
    drawPurpleScatter(c, { x, y, radius: 68, age: t * 0.92, power: 0.78, tint: BLUE_PALETTE, seed: fx.id + 151, reduced, flow: 'burst' });
    drawPurpleScatter(c, { x, y, radius: 68, age: t * 0.96, power: 0.78, tint: RED_PALETTE, seed: fx.id + 181, reduced, flow: 'burst' });
  }
  drawPurpleFlares(c, { x, y, radius: size * 0.78, age: t, power: 0.96, tint: VIOLET_PALETTE, seed: fx.id + 15, reduced });
  drawPurpleFractures(c, { x, y, radius: size * 0.98, age: time * 2.6, power: 0.94, tint: VIOLET_PALETTE, seed: fx.id, reduced });
  whiteGap(c, x, y, size * 1.3, Math.max(0.05, 1 - t * 1.75));
  c.restore();
}
