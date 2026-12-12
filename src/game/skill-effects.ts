import { castPalm } from './hero-sprites';
import { drawGetoRelease, drawGetoSummonStrike, drawGetoWindup } from './geto-effects';
import { drawHollowFireBackdrop } from './hollow-fire-effects';
import { drawSummonEntrance } from './ink-effects';
import { drawGojoDomainBackdrop } from './limitless-domain';
import { drawLimitlessRelease } from './limitless-effects';
import { isLimitlessSkill } from './limitless-origin';
import { drawMegumiBackdrop, drawMegumiRelease, drawMegumiSummonStrike, drawMegumiWindup } from './megumi-effects';
import { drawCompanionSheet, drawFieldSheet } from './skill-sheet-layout';
import { decay, disc, easeOut, seed01, shard, TAU, unit, type Canvas } from './technique-brush';
import type { Effect, Player } from './types';
import { drawHoveringBlueOrb, drawUnlimitedPurpleBackdrop, drawUnlimitedPurpleWorld } from './unlimited-purple-vfx';
import { drawYutaBackdrop, drawYutaRelease, drawYutaSummonStrike, drawYutaWindup } from './yuta-effects';

export function drawSkillBackdrop(c: Canvas, effects: readonly Effect[], camera: number, width: number, height: number, reduced: boolean): void {
  for (const fx of effects) {
    if (fx.kind === 'summon' || fx.skillId === undefined) continue;
    if (fx.skillId === 'gojo-unlimited-purple') {
      drawUnlimitedPurpleBackdrop(c, fx, camera, width, height, reduced);
      continue;
    }
    if (isLimitlessSkill(fx.skillId)) {
      if (fx.skillId === 'gojo-domain') drawGojoDomainBackdrop(c, fx, camera, width, height, reduced);
      else if (fx.skillId === 'gojo-purple' && fx.waveGround !== undefined) drawHollowFireBackdrop(c, fx, reduced);
      continue;
    }
    if (fx.skillId === 'megumi-domain' || fx.skillId === 'megumi-combination') {
      drawMegumiBackdrop(c, fx, camera, width, height, reduced);
      continue;
    }
    if (fx.skillId === 'yuta-domain') {
      drawYutaBackdrop(c, fx, camera, width, height, reduced);
      continue;
    }
    drawFieldSheet(c, fx, reduced);
  }
}

export function drawSkillWindup(c: Canvas, player: Player, reduced: boolean): void {
  const pose = player.pose;
  if (pose?.skill === undefined || isLimitlessSkill(pose.skill.id)) return;
  const [x, y] = castPalm(player);
  const { id, color } = pose.skill;
  if (pose.frame > pose.startup) {
    const age = pose.frame - pose.startup;
    if (age <= 6 && !id.startsWith('megumi-')) {
      c.save();
      c.globalAlpha = (1 - age / 7) * (reduced ? 0.44 : 0.78);
      const glow = c.createRadialGradient(x, y, 0, x, y, 24 + age * 2.5);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(0.45, color);
      glow.addColorStop(1, 'transparent');
      disc(c, x, y, 24 + age * 2.5, 24 + age * 2.5, glow);
      c.restore();
    }
    return;
  }
  const amount = unit(pose.frame / Math.max(1, pose.startup));
  if (amount < 0.08) return;
  if (id.startsWith('megumi-')) {
    drawMegumiWindup(c, player, x, y, amount, reduced);
  } else if (id.startsWith('geto-')) {
    drawGetoWindup(c, player, x, y, amount, reduced);
  } else if (id.startsWith('yuta-')) {
    drawYutaWindup(c, player, x, y, amount, reduced);
  }
}

export function drawSummonAura(c: Canvas, fx: Effect, x: number, base: number, reduced: boolean): void {
  const isRika = fx.summon === 'rika';
  const isCurse = fx.summon === 'spirit';
  const isNue = fx.summon === 'nue';
  const isDog = fx.summon === 'dogs' || fx.summon === 'dogs-white';
  const isMegumi = !isRika && !isCurse;
  const pulse = reduced ? 1 : 1 + Math.sin(fx.progress * TAU * 2) * 0.14;

  const vanish = fx.summonAnimation?.vanishing ?? 0;
  const vanishFade = Math.max(0, 1 - vanish);

  if (isNue) {
    // Nue flies in the sky: shadow belongs on the actual ground (FLOOR = 448), tiny and subtle!
    const FLOOR = 448;
    const alt = Math.max(0, FLOOR - (fx.y + fx.h));
    const rx = Math.max(10, 19 - alt * 0.055) * (0.4 + 0.6 * vanishFade);
    const ry = Math.max(2.1, 3.8 - alt * 0.011) * (0.4 + 0.6 * vanishFade);
    c.save();
    c.globalAlpha *= Math.max(0.28, 0.56 - alt * 0.0018) * vanishFade;
    disc(c, x, FLOOR + 2, rx, ry, '#030508');
    c.restore();
    drawSummonEntrance(c, fx, x, base, reduced);
    return;
  }

  const width = (isRika ? 42 : isCurse ? 34 : isDog ? 54 : 44) * (vanish > 0 ? 1.15 - vanish * 0.72 : 1);
  c.save();
  c.globalAlpha *= vanish > 0 ? Math.max(0.08, vanishFade * 1.15) : 1;
  disc(
    c,
    x,
    base + 2,
    width,
    (isRika ? 6.5 : 8) * pulse * (vanish > 0 ? 0.5 + 0.5 * vanishFade : 1),
    isRika ? '#280a34c4' : isMegumi ? '#030508dc' : '#0b061cd8',
  );
  c.restore();
  drawSummonEntrance(c, fx, x, base, reduced);
  if (isMegumi) return;
  if (drawCompanionSheet(c, fx, x, base, reduced)) return;
  if (!reduced) {
    c.save();
    c.globalAlpha *= vanishFade;
    const aura = c.createRadialGradient(x, base - 46, 6, x, base - 46, isRika ? 64 : 52);
    aura.addColorStop(0, isRika ? '#d458ff44' : '#b85cff54');
    aura.addColorStop(0.6, isRika ? '#ff6ec026' : '#581a9626');
    aura.addColorStop(1, 'transparent');
    disc(c, x, base - 46, isRika ? 64 : 52, isRika ? 64 : 52, aura);
    c.restore();
  }
}

export function drawSkillEffect(c: Canvas, fx: Effect, reduced: boolean): boolean {
  if (fx.skillId === 'gojo-blue-orb') {
    drawHoveringBlueOrb(c, fx, reduced);
    return true;
  }
  if (fx.skillId === 'gojo-unlimited-purple') {
    drawUnlimitedPurpleWorld(c, fx, reduced);
    return true;
  }
  if (drawLimitlessRelease(c, fx, reduced)) return true;
  if (fx.kind === 'summon') return false;
  const t = unit(fx.progress);
  const x = fx.x + fx.w / 2;
  const y = fx.y + fx.h / 2;
  if (fx.summon !== undefined) {
    if (fx.summon === 'spirit') drawGetoSummonStrike(c, fx, x, y, t, reduced);
    else if (fx.summon === 'rika') drawYutaSummonStrike(c, fx, x, y, t, reduced);
    else drawMegumiSummonStrike(c, fx, fx.summon, x, y, t, reduced);
    return true;
  }
  const id = fx.skillId;
  if (id === undefined) return false;
  if (id === 'megumi-domain' || id === 'megumi-combination') {
    drawMegumiRelease(c, fx, reduced);
    return true;
  }
  if (id === 'geto-playful-cloud' || id === 'geto-dragon' || id === 'geto-parade' || id === 'geto-uzumaki') {
    drawGetoRelease(c, fx, reduced);
    return true;
  }
  if (id === 'yuta-rika' || id === 'yuta-ice' || id === 'yuta-speech' || id === 'yuta-domain') {
    drawYutaRelease(c, fx, reduced);
    return true;
  }
  return false;
}

export function drawContactImpact(c: Canvas, fx: Effect, x: number, y: number, progress: number, reduced: boolean): void {
  const hurt = fx.kind === 'hurt';
  const direction = hurt ? -fx.facing : fx.facing;
  const radius = Math.min(45, Math.max(fx.w, fx.h) * (hurt ? 0.43 : 0.58));
  const travel = reduced ? 0.57 : easeOut(progress * 1.95);
  const glare = decay(progress, 0.035, 0.36);
  c.save();
  c.translate(x, y);
  c.scale(direction, 1);
  c.globalAlpha *= reduced ? 0.74 : 0.92;
  for (let i = 0; i < (reduced ? 3 : 6); i++) {
    const z = seed01(fx.id + i * 14);
    const angle = (i - (reduced ? 1 : 2.5)) * (reduced ? 0.54 : 0.39) + 0.28 * z;
    const dx = Math.cos(angle) * radius;
    const dy = Math.sin(angle) * radius;
    const length = (0.52 + 0.61 * z) * (1 - travel * 0.65);
    shard(c, dx * travel, dy * travel, dx * length, dy * length, 0.23, i % 3 === 0 && !hurt ? '#ffecce' : fx.color);
  }
  if (glare > 0) {
    c.globalAlpha *= glare;
    shard(c, radius * 0.09, 0, radius * 0.75, -radius * 0.31, 0.34, hurt ? '#522235' : '#261a2c');
    shard(c, radius * 0.09, -1, radius * 0.59, -radius * 0.27, 0.2, hurt ? '#ffd7c8' : '#fffbe1');
  }
  c.restore();
}
