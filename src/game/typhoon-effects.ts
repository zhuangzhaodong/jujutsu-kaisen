import { skillTexture } from './skill-textures';
import { decay, easeOut, seed01, shard, unit, type Canvas } from './technique-brush';
import type { Effect } from './types';

type WindCel = 0 | 1 | 2 | 3 | 4 | 5;
const groundAnchors = [0.86, 0.86, 0.89, 0.88, 0.87, 0.89] as const;
const leadingEdges = [0.66, 0.76, 0.82, 0.81, 0.68, 0.61] as const;
const floorHeight = 448;

function fallbackCrest(c: Canvas, cel: WindCel, width: number, height: number): void {
  c.save();
  c.scale(width, height);
  const white = c.createLinearGradient(-0.66, 0, 0.23, -0.6);
  white.addColorStop(0, '#9cc3de04');
  white.addColorStop(0.56, '#dbf1ff87');
  white.addColorStop(1, '#f8fefff1');
  c.fillStyle = white;
  c.beginPath();
  c.moveTo(-0.65, -0.22);
  c.bezierCurveTo(-0.61, -0.71, -0.28, -1.03, 0.01, -0.8);
  c.bezierCurveTo(0.2, -0.72, 0.26, -0.23, 0.07, -0.12);
  c.lineTo(0.19, -0.21);
  c.bezierCurveTo(0.14, -0.04, -0.11, 0.02, -0.54, -0.1);
  c.bezierCurveTo(-0.21, -0.08, 0.02, -0.19, -0.04, -0.36);
  c.bezierCurveTo(-0.19, -0.78, -0.47, -0.74, -0.65, -0.22);
  c.closePath();
  c.fill();
  if (cel !== 0) {
    shard(c, -0.49, -0.29, 0.15, -0.31, 0.22, '#d7f1ff9c');
    shard(c, 0.1, -0.29, 0.13, -0.36, 0.17, '#7c9cc08f');
  }
  c.restore();
}

function windCel(c: Canvas, cel: WindCel, width: number, height: number, baseline: number, opacity: number): void {
  if (opacity <= 0.01) return;
  c.save();
  c.globalAlpha *= opacity;
  c.translate(0, baseline);
  const texture = skillTexture('gojo-red');
  if (texture === undefined) {
    fallbackCrest(c, cel, width, height);
    c.restore();
    return;
  }
  const tileWidth = texture.naturalWidth / 3;
  const tileHeight = texture.naturalHeight / 2;
  c.drawImage(
    texture,
    (cel % 3) * tileWidth,
    Math.floor(cel / 3) * tileHeight,
    tileWidth,
    tileHeight,
    -width * leadingEdges[cel],
    -height * groundAnchors[cel],
    width,
    height,
  );
  c.restore();
}

function lowWake(c: Canvas, width: number, baseline: number, time: number, fade: number, seed: number): void {
  if (fade <= 0.01) return;
  c.save();
  c.translate(0, baseline);
  const inherited = c.globalAlpha;
  for (let i = 0; i < 7; i++) {
    const randomness = seed01(seed + 25 * i);
    const age = (time * (0.69 + i * 0.035) + randomness) % 1;
    const along = -width * (0.05 + 0.64 * age) + randomness * 27;
    const height = 1 + (3 + i * 0.76) * Math.sin(Math.PI * age);
    c.globalAlpha = inherited * Math.sin(Math.PI * age) * fade * (0.38 + randomness * 0.44);
    shard(c, along, -height, -16 - randomness * (14 + width * 0.125), -4 - 11 * randomness * age, 0.26, '#cbe5f8');
  }
  c.restore();
}

function drawTravel(c: Canvas, fx: Effect, head: { x: number; y: number }, reduced: boolean): void {
  const distance = Math.abs(head.x - (fx.castOrigin?.x ?? head.x));
  const stretch = easeOut(distance / 227);
  const turn = unit((distance - 28) / 110);
  const rolling = 0.5 + Math.sin(distance / 28) * 0.5;
  const height = 81 + stretch * (fx.enhanced === true ? 44 : 30);
  const length = (reduced ? 114 : 127) + stretch * (reduced ? 116 : 189);
  const floor = floorHeight - head.y;
  const baseline = Math.min(floor + 2, 45 + height * 0.11);
  c.translate(head.x + fx.facing * (24 + 16 * stretch), head.y);
  c.scale(fx.facing, 1);
  c.globalAlpha *= reduced ? 0.74 : 1;

  windCel(c, 0, length * 0.75, height * 0.85, baseline, decay(turn, 0.08, 0.48));
  windCel(c, 1, length, height * (0.9 + 0.06 * rolling), baseline, Math.sin(turn * Math.PI) * 0.98);
  const sleeve = easeOut((turn - 0.36) / 0.64);
  windCel(c, 2, length, height * (1.01 + 0.09 * rolling), baseline, sleeve * (1 - rolling * 0.85));
  windCel(c, 3, length * (0.96 + rolling * 0.09), height * (1.09 - 0.09 * rolling), baseline + 2, sleeve * rolling);
  if (!reduced && floor <= height * 0.78) lowWake(c, length, floor, distance / 106, stretch * 0.86, fx.id);
}

function drawBrokenWind(c: Canvas, fx: Effect, contact: NonNullable<Effect['waveContact']>, reduced: boolean): void {
  const progress = unit(contact.progress);
  const opening = easeOut(progress / 0.25);
  const disperse = easeOut((progress - 0.12) / 0.82);
  const fade = decay(progress, 0.14, 0.86) ** 1.26;
  const shear = reduced ? 0 : Math.sin(progress * 9.7) * 9 * fade;
  const floor = floorHeight - contact.y;
  const baseline = Math.min(floor + 1, 40 + 3 * opening);
  const width = (reduced ? 143 : 181) + opening * (reduced ? 39 : 74);
  c.translate(contact.x, contact.y);
  c.scale(fx.facing, 1);
  c.translate(13 + opening * 29 + shear, 0);
  c.globalAlpha *= reduced ? 0.72 : 1;

  windCel(c, 3, width * 1.08, 102 - opening * 26, baseline, fade * decay(progress, 0, 0.28) * 0.83);
  windCel(c, 4, width, 72 - disperse * 14, baseline + 3, fade * (0.26 + opening * 0.64) * (1 - disperse * 0.31));
  windCel(c, 5, width * 1.04, 72 + disperse * 27, baseline + 4, fade * (0.23 + disperse * 0.39));
  if (!reduced && floor <= 80) lowWake(c, width, floor, progress * 5, fade * 0.74, fx.id);
}

export function drawTyphoon(c: Canvas, fx: Effect, reduced: boolean): void {
  const head = fx.waveHead;
  const contact = fx.waveContact;
  if (head === undefined && contact === undefined) return;
  c.save();
  if (head !== undefined) drawTravel(c, fx, head, reduced);
  else if (contact !== undefined) drawBrokenWind(c, fx, contact, reduced);
  c.restore();
}
