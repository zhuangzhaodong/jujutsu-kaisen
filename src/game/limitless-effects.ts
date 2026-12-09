import { CURSES } from './data';
import { castPalm } from './hero-sprites';
import { drawHollowFire, drawHollowFireCharge } from './hollow-fire-effects';
import { drawBlueHoverCharge, drawBlueOverheadCharge, drawLapseBlue } from './lapse-blue-effects';
import { drawGojoDomainCharge, drawGojoDomainImpact, drawGojoDomainRelease } from './limitless-domain';
import { GOJO_BLUE_GATHER, isLimitlessSkill, type LimitlessSkill } from './limitless-origin';
import { easeOut, line, ring, shard, TAU, unit, type Canvas } from './technique-brush';
import { drawMistCharge } from './typhoon-charge';
import { drawTyphoon } from './typhoon-effects';
import type { Effect, Enemy, Facing, Player } from './types';

export function drawLimitlessContact(
  c: Canvas,
  skill: LimitlessSkill,
  x: number,
  y: number,
  ageMs: number,
  size: number,
  direction: Facing,
  reduced: boolean,
  targetId: number | undefined,
  enemies: readonly Enemy[],
): void {
  if (skill === 'gojo-domain' && ageMs < 235) {
    const target = enemies.find(({ id }) => id === targetId);
    c.save();
    drawGojoDomainImpact(c, target?.x ?? x, target === undefined ? y : target.y - CURSES[target.kind].height * 0.58, ageMs / 235, direction, reduced);
    c.restore();
    return;
  }
  const dur = skill === 'gojo-red' ? 250 : 160;
  if (ageMs >= dur) return;
  const f = ageMs / dur;
  c.save();
  c.translate(x, y);
  c.scale(size * direction, size);
  c.globalAlpha = (1 - f) ** 1.8 * (reduced ? 0.52 : 0.96);
  if (skill === 'gojo-blue') {
    const r = 13 + 32 * (1 - f);
    for (let n = 0; n < 4; n++) {
      const a = (n * Math.PI) / 2 + 0.6;
      shard(c, Math.cos(a) * r, Math.sin(a) * r, -Math.cos(a) * 13, -Math.sin(a) * 13, 0.43, '#8ae9ff');
    }
    ring(c, 0, 0, r * 0.42, r * 0.38, 0, TAU, '#dff9ff', 2);
  } else if (skill === 'gojo-red') {
    const radius = 22 + 114 * (1 - (1 - f) ** 1.9);
    ring(c, 0, 0, radius * 0.72, radius * 0.96, 0, TAU, '#ff2640', 4.2 * (1 - f) + 0.9);
    ring(c, 0, 0, radius * 0.56, radius * 0.78, 0, TAU, '#ffffff', 2.2 * (1 - f) + 0.6);
    if (!reduced) {
      shard(c, -8, 0, radius * 1.15, -radius * 0.16, 0.62, '#ff1832');
      shard(c, -4, 0, radius * 0.88, -radius * 0.12, 0.28, '#ffffff');
    }
  } else if (skill === 'gojo-purple') {
    const r = 1 + f * 1.25;
    ring(c, 0, 0, 22 * r, 22 * r, 0, TAU, '#e87aff', 3.4 * (1 - f) + 0.8);
    shard(c, 0, 0, 58 * r, -9 * r, 0.82, '#c834ff');
    shard(c, 0, 0, 48 * r, -8 * r, 0.42, '#ffffff');
    line(c, -4, -26 * r, 4, 24 * r, '#fceeff', 2.4);
  }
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
