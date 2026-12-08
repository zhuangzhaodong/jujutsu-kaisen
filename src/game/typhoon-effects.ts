import { decay, disc, easeOut, seed01, TAU, unit, type Canvas } from './technique-brush';
import type { Effect } from './types';

const floorHeight = 448;

function drawAnimeGustRibbon(c: Canvas, x0: number, y0: number, length: number, waveAmp: number, thickness: number, phase: number, bright: boolean): void {
  const x1 = x0 + length * 0.32;
  const x2 = x0 + length * 0.68;
  const x3 = x0 + length;
  const w1 = Math.sin(phase) * waveAmp;
  const w2 = Math.sin(phase + 1.95) * waveAmp * 0.82;
  const w3 = Math.sin(phase + 3.4) * waveAmp * 0.35;
  const half = thickness * 0.5;

  const trace = (scaleY: number, offsetY: number): void => {
    const h = half * scaleY;
    c.beginPath();
    c.moveTo(x0, y0 + offsetY);
    c.bezierCurveTo(x1, y0 + offsetY + w1 - h * 0.8, x2, y0 + offsetY + w2 - h, x3, y0 + offsetY + w3 - h * 0.24);
    c.quadraticCurveTo(x3 + h * 0.7, y0 + offsetY + w3, x3, y0 + offsetY + w3 + h * 0.24);
    c.bezierCurveTo(x2, y0 + offsetY + w2 + h, x1, y0 + offsetY + w1 + h * 0.8, x0, y0 + offsetY);
    c.closePath();
  };

  // Anime cel-shaded cool-blue wind shadow edge + crisp luminous white interior.
  const shadowGrad = c.createLinearGradient(x0, y0, x3, y0);
  shadowGrad.addColorStop(0, '#6ba6d600');
  shadowGrad.addColorStop(0.22, '#7cb8e478');
  shadowGrad.addColorStop(0.74, '#a6d8f8b0');
  shadowGrad.addColorStop(1, '#c8ecff00');
  trace(1.18, 2.2);
  c.fillStyle = shadowGrad;
  c.fill();

  const bodyGrad = c.createLinearGradient(x0, y0, x3, y0);
  if (bright) {
    bodyGrad.addColorStop(0, '#e8f8ff00');
    bodyGrad.addColorStop(0.24, '#eefaffc2');
    bodyGrad.addColorStop(0.76, '#fffffff0');
    bodyGrad.addColorStop(1, '#ffffff00');
  } else {
    bodyGrad.addColorStop(0, '#c0e4fa00');
    bodyGrad.addColorStop(0.26, '#d6f0ffa6');
    bodyGrad.addColorStop(0.78, '#f2fbffd6');
    bodyGrad.addColorStop(1, '#daf2ff00');
  }
  trace(0.86, 0);
  c.fillStyle = bodyGrad;
  c.fill();
}

function drawAnimeLeadingFront(c: Canvas, length: number, height: number, phase: number, reduced: boolean): void {
  const baseAlpha = c.globalAlpha;
  const fronts = reduced ? 2 : 3;
  c.lineCap = 'round';
  for (let i = 0; i < fronts; i++) {
    const shift = (phase * 0.85 + i * 0.33) % 1;
    const env = Math.sin(shift * Math.PI);
    const rx = 28 + i * 14 + shift * 12;
    const ry = height * (0.42 + i * 0.045);
    const cx = length * 0.04 - i * 26 + shift * 16 - rx * 0.58;
    const span = 0.43;

    // Anime cel-shaded outer blue rim + crisp bright white wind-front crescent.
    c.globalAlpha = baseAlpha * (0.3 + 0.62 * env) * (1 - i * 0.16);
    c.strokeStyle = '#7bb9e6c4';
    c.lineWidth = reduced ? 6.5 : 10.5 - i * 1.8;
    c.beginPath();
    c.ellipse(cx - 2, 0, rx, ry, 0, -Math.PI * span, Math.PI * span);
    c.stroke();

    c.strokeStyle = i === 0 ? '#fffffff0' : '#eaf8ffd4';
    c.lineWidth = reduced ? 3.2 : 5.4 - i * 1.0;
    c.beginPath();
    c.ellipse(cx + 1, 0, rx, ry * 0.96, 0, -Math.PI * (span * 0.92), Math.PI * (span * 0.92));
    c.stroke();
  }
  c.globalAlpha = baseAlpha;
}

function drawGaleVolume(c: Canvas, length: number, height: number, phase: number, seed: number, reduced: boolean): void {
  const baseAlpha = c.globalAlpha;

  // 1. Broad, airy translucent atmospheric wind pressure sheet (constant full height, no small-to-big cone).
  const bodyGrad = c.createLinearGradient(-length * 0.96, 0, length * 0.14, 0);
  bodyGrad.addColorStop(0, '#9cccee00');
  bodyGrad.addColorStop(0.22, '#bbe2fa3c');
  bodyGrad.addColorStop(0.64, '#dff4ff6a');
  bodyGrad.addColorStop(0.88, '#f8fdff84');
  bodyGrad.addColorStop(1, '#ffffff00');
  disc(c, -length * 0.38, 0, length * 0.55, height * 0.48, bodyGrad);

  // 2. Bold anime cel-shaded sweeping horizontal gale ribbons (natural flowing air streams, not tight spirals).
  const ribbonCount = reduced ? 5 : 9;
  for (let i = 0; i < ribbonCount; i++) {
    const r = seed01(seed + i * 29.3);
    const lane = (i / Math.max(1, ribbonCount - 1) - 0.5) * height * 0.84;
    const scroll = (phase * (0.76 + r * 0.38) + r) % 1;
    const span = length * (0.48 + r * 0.36);
    const x0 = -length * 0.98 + scroll * (length * 1.02 - span * 0.62);
    const env = Math.sin(scroll * Math.PI);
    const waveAmp = (reduced ? 3 : 6.2) + r * 5.2;
    const thickness = (reduced ? 8 : 11) + r * 11;
    c.globalAlpha = baseAlpha * (0.34 + 0.64 * env);
    drawAnimeGustRibbon(c, x0, lane, span, waveAmp, thickness, phase * 2.1 + i * 1.5, i % 3 !== 2);
  }

  // 3. Crisp anime curved air-pressure leading front wall.
  drawAnimeLeadingFront(c, length, height, phase, reduced);

  // 4. Crisp high-speed anime horizontal speedlines & wind draft streaks.
  const streakCount = reduced ? 6 : 16;
  c.lineCap = 'round';
  for (let i = 0; i < streakCount; i++) {
    const r = seed01(seed + 211 + i * 41.7);
    const cycle = (phase * (1.1 + r * 0.6) + r) % 1;
    const sx = -length * 1.08 + cycle * length * 1.22;
    const sy = (i / Math.max(1, streakCount - 1) - 0.5) * height * 1.08 + (r - 0.5) * 9;
    const span = 46 + r * (length * 0.36);
    const arch = Math.sin(phase * 1.5 + i * 2.1) * 3.8;
    const env = Math.sin(cycle * Math.PI);
    c.globalAlpha = baseAlpha * env * (0.42 + r * 0.48);
    c.strokeStyle = i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#d8f2ff' : '#8ec7ee';
    c.lineWidth = i % 4 === 0 ? 3.2 : 1.5 + r * 1.8;
    c.beginPath();
    c.moveTo(sx, sy);
    c.quadraticCurveTo(sx + span * 0.5, sy + arch, sx + span, sy - arch * 0.25);
    c.stroke();
  }

  c.globalAlpha = baseAlpha;
}

function drawGroundGust(c: Canvas, width: number, floorY: number, phase: number, fade: number, seed: number): void {
  if (fade <= 0.01) return;
  c.save();
  c.translate(0, floorY);
  const baseAlpha = c.globalAlpha * fade;
  c.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const r = seed01(seed + 47 * i);
    const age = (phase * (0.9 + r * 0.38) + r) % 1;
    const x = -width * (0.04 + 0.94 * age);
    const lift = 3 + (7 + r * 12) * Math.sin(age * Math.PI);
    const puffW = 28 + r * 36;
    const puffH = 5.5 + r * 7.5;
    const env = Math.sin(age * Math.PI);
    c.globalAlpha = baseAlpha * env * (0.3 + r * 0.32);
    disc(c, x, -lift, puffW, puffH, '#cdeafa96');
    c.strokeStyle = '#ffffffcc';
    c.lineWidth = 1.8 + r * 1.8;
    c.beginPath();
    c.moveTo(x + puffW * 0.72, -lift * 0.55);
    c.quadraticCurveTo(x - puffW * 0.12, -lift * 1.15, x - puffW * 1.2, -lift * 0.42);
    c.stroke();
  }
  c.restore();
}

function drawTravel(c: Canvas, fx: Effect, head: { x: number; y: number }, reduced: boolean): void {
  const distance = Math.abs(head.x - (fx.castOrigin?.x ?? head.x));
  // Full-bodied fierce horizontal anime gale right from release — NO small-to-big growth!
  const enterFade = easeOut(unit((distance + 14) / 24));
  const enhanced = fx.enhanced === true;
  const height = enhanced ? 144 : 126;
  const length = reduced ? (enhanced ? 242 : 212) : enhanced ? 312 : 268;
  const floor = floorHeight - head.y;
  const centerY = Math.min(floor - height * 0.4, 2);
  const phase = distance / 42;

  c.translate(head.x + fx.facing * 20, head.y + centerY);
  c.scale(fx.facing, 1);
  c.globalAlpha *= enterFade * (reduced ? 0.8 : 0.98);

  drawGaleVolume(c, length, height, phase, fx.id, reduced);
  if (!reduced && floor - centerY <= height * 0.98) drawGroundGust(c, length, floor - centerY, phase, 0.9, fx.id + 17);
}

function drawBrokenWind(c: Canvas, fx: Effect, contact: NonNullable<Effect['waveContact']>, reduced: boolean): void {
  const progress = unit(contact.progress);
  const surge = easeOut(progress / 0.24);
  const fade = decay(progress, 0.14, 0.86) ** 1.2;
  const enhanced = fx.enhanced === true;
  const width = (reduced ? 214 : enhanced ? 298 : 260) + surge * (reduced ? 38 : 68);
  const height = (enhanced ? 150 : 132) + surge * 18;
  const floor = floorHeight - contact.y;
  const centerY = Math.min(floor - height * 0.38, 2);

  c.translate(contact.x, contact.y + centerY);
  c.scale(fx.facing, 1);
  c.translate(20 + surge * 40, 0);
  c.globalAlpha *= fade * (reduced ? 0.76 : 0.96);

  // Broad sweeping anime gale wash blowing past and pressing the knocked-down target.
  drawGaleVolume(c, width, height, progress * 7.5, fx.id + 73, reduced);

  // Crisp anime cel-shaded expanding wind pressure rings at impact.
  if (!reduced) {
    const ringT = easeOut(unit(progress / 0.65));
    c.save();
    c.globalAlpha *= (1 - ringT) * 0.72;
    c.strokeStyle = '#8cc7eea8';
    c.lineWidth = 6.2 * (1 - ringT) + 1.4;
    c.beginPath();
    c.ellipse(-width * 0.2, 0, 24 + ringT * 88, 26 + ringT * 60, 0, 0, TAU);
    c.stroke();
    c.strokeStyle = '#ffffff';
    c.lineWidth = 2.6 * (1 - ringT) + 0.7;
    c.beginPath();
    c.ellipse(-width * 0.2, 0, 24 + ringT * 88, 26 + ringT * 60, 0, 0, TAU);
    c.stroke();
    c.restore();
  }

  if (!reduced && floor - centerY <= 115) drawGroundGust(c, width, floor - centerY, progress * 6.8, 0.88, fx.id + 33);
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
