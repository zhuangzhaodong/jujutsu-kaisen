import { castPalm } from './hero-sprites';
import { drawHollowFire, drawHollowFireCharge } from './hollow-fire-effects';
import { drawInfinityDeflect } from './infinity-shield';
import { drawBlueHoverCharge, drawBlueOverheadCharge, drawLapseBlue } from './lapse-blue-effects';
import { drawGojoDomainCharge, drawGojoDomainRelease } from './limitless-domain';
import { GOJO_BLUE_GATHER, isLimitlessSkill } from './limitless-origin';
import { easeOut, unit, type Canvas } from './technique-brush';
import { drawMistCharge } from './typhoon-charge';
import { drawTyphoon } from './typhoon-effects';
import type { Effect, Player } from './types';

export function drawLimitlessPalm(c: Canvas, player: Player, reduced: boolean): void {
  const pose = player.pose;
  const id = pose?.skill?.id;
  if (pose === null || !isLimitlessSkill(id)) return;
  if (id === 'gojo-blue' && player.movement?.kind === 'flyby') return;
  const age = pose.frame - pose.startup;
  if (age > 0) return;
  const amount = unit(pose.frame / Math.max(1, pose.startup));

  // U · 苍: Stage 1 — 头顶聚蓝球 directly overhead above Gojo's head!
  if (id === 'gojo-blue' && player.movement?.kind !== 'blue-hover') {
    if (amount < 0.04) return;
    drawBlueOverheadCharge(c, player.x + player.facing * 6, player.y - 118, amount, reduced);
    return;
  }

  if (amount < (id === 'gojo-purple' || id === 'gojo-red' ? 0.04 : 0.1)) return;
  const [x, y] = castPalm(player);
  c.save();
  // This pass follows the sprite paint so the fingertip core stays legible.
  c.translate(x, y);
  c.scale(player.facing, 1);
  if (id === 'gojo-domain') drawGojoDomainCharge(c, amount, reduced);
  else if (id === 'gojo-blue') {
    if (player.movement?.kind === 'blue-hover') drawBlueHoverCharge(c, unit(player.movement.frame / GOJO_BLUE_GATHER), reduced);
  } else {
    c.globalAlpha *= (reduced ? 0.78 : 0.96) * easeOut(amount * 2.8);
    if (id === 'gojo-purple') drawHollowFireCharge(c, amount, player.facing, reduced);
    else drawMistCharge(c, amount, reduced);
  }
  c.restore();
}

export function drawLimitlessRelease(c: Canvas, fx: Effect, reduced: boolean): boolean {
  const id = fx.skillId;
  if (id === 'gojo-infinity') {
    c.save();
    drawInfinityDeflect(c, fx, reduced);
    c.restore();
    return true;
  }
  if (!isLimitlessSkill(id)) return false;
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
    case 'gojo-domain':
      drawGojoDomainRelease(c, fx, reduced);
      break;
  }
  c.restore();
  return true;
}
