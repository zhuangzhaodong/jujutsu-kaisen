import { castPalm } from './hero-sprites';
import { drawHollowFire, drawHollowFireCharge } from './hollow-fire-effects';
import { drawBlueHoverCharge, drawLapseBlue } from './lapse-blue-effects';
import { drawGojoDomainCharge } from './limitless-domain';
import { GOJO_BLUE_GATHER, isLimitlessSkill } from './limitless-origin';
import { decay, disc, easeOut, unit, type Canvas } from './technique-brush';
import { drawMistCharge } from './typhoon-charge';
import { drawTyphoon } from './typhoon-effects';
import type { Effect, Player } from './types';

const ice = '#d8f8ff';

function bloom(c: Canvas, x: number, y: number, radius: number, center: string, edge: string): void {
  const g = c.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, center);
  g.addColorStop(0.38, edge);
  g.addColorStop(1, 'transparent');
  c.fillStyle = g;
  c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function star(c: Canvas, x: number, y: number, width: number, height: number, color: string): void {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x - width, y);
  c.lineTo(x - 3, y - 3);
  c.lineTo(x, y - height);
  c.lineTo(x + 3, y - 3);
  c.lineTo(x + width, y);
  c.lineTo(x + 3, y + 3);
  c.lineTo(x, y + height);
  c.lineTo(x - 3, y + 3);
  c.closePath();
  c.fill();
}

function drawBlueSeal(c: Canvas, amount: number, reduced: boolean): void {
  const gather = easeOut(amount * 1.3) * decay(amount, 0.76, 0.24);
  const flash = Math.max(0, 1 - Math.abs(amount - 0.32) / 0.13) ** 0.8;
  c.save();
  c.translate(4, -11);
  c.rotate(-0.56);
  c.globalAlpha *= (reduced ? 0.58 : 0.81) * gather;
  bloom(c, 0, 0, 7 + 9 * flash, '#e8fcffc9', '#397de274');
  star(c, 0, 0, 5 + 15 * flash, 4 + 5 * flash, ice);
  disc(c, 0, 0, 1.8, 1.8, '#faffff');
  c.restore();
}

export function drawLimitlessPalm(c: Canvas, player: Player, reduced: boolean): void {
  const pose = player.pose;
  const id = pose?.skill?.id;
  if (pose === null || !isLimitlessSkill(id)) return;
  if (id === 'gojo-blue' && player.movement?.kind === 'flyby') return;
  const age = pose.frame - pose.startup;
  if (age > 0) return;
  const amount = unit(pose.frame / Math.max(1, pose.startup));
  if (amount < (id === 'gojo-purple' ? 0.04 : 0.11)) return;
  const [x, y] = castPalm(player);
  c.save();
  // This pass follows the sprite paint so the tiny fingertip core stays legible.
  c.translate(x, y);
  c.scale(player.facing, 1);
  if (id === 'gojo-domain') drawGojoDomainCharge(c, amount, reduced);
  else if (id === 'gojo-blue') {
    if (player.movement?.kind === 'blue-hover') drawBlueHoverCharge(c, unit(player.movement.frame / GOJO_BLUE_GATHER), reduced);
    else drawBlueSeal(c, amount, reduced);
  } else {
    c.globalAlpha *= (reduced ? 0.75 : 0.93) * easeOut(amount * 2.4);
    if (id === 'gojo-purple') drawHollowFireCharge(c, amount, reduced);
    else drawMistCharge(c, amount, reduced);
  }
  c.restore();
}

export function drawLimitlessRelease(c: Canvas, fx: Effect, reduced: boolean): boolean {
  const id = fx.skillId;
  if (!isLimitlessSkill(id)) return false;
  if (id === 'gojo-domain') return true;
  c.save();
  switch (id) {
    case 'gojo-blue':
      drawLapseBlue(c, fx, reduced);
      break;
    case 'gojo-red':
      drawTyphoon(c, fx, reduced);
      break;
    case 'gojo-purple':
      drawHollowFire(c, fx, reduced);
      break;
  }
  c.restore();
  return true;
}
