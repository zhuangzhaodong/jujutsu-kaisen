import { CURSES } from './data';
import { BOSS_TECHNIQUE } from './boss-techniques';
import {
  blossom,
  branchingRoots,
  carvingCuts,
  compressedWave,
  domainHands,
  flaringArrow,
  gravityFolds,
  rushingWind,
  slashRakes,
  stoneImpact,
  spiritGate,
  verticalBloom,
  warpedTendrils,
  type AttackShape,
  type EnemyInk,
} from './enemy-effect-shapes';
import { drawSukunaGridActive, drawSukunaGridWarning } from './sukuna-grid-vfx';
import { TAU, disc, easeOut, line, ring, seed01, shard, unit, type Canvas } from './technique-brush';
import type { Enemy, EnemyKind, Facing, Hazard } from './types';

const palette: Record<EnemyKind, EnemyInk> = {
  crawler: { core: '#e4d5ff', edge: '#9b80ff', shadow: '#39245e' },
  leaper: { core: '#ffdcff', edge: '#e080ff', shadow: '#671975' },
  sentry: { core: '#e6fcff', edge: '#79e4ff', shadow: '#155874' },
  brute: { core: '#fff1c2', edge: '#ebae51', shadow: '#69452d' },
  shade: { core: '#ece8ff', edge: '#a5a4ff', shadow: '#322757' },
  calamity: { core: '#ffedff', edge: '#ce8aff', shadow: '#572765' },
  hanami: { core: '#d7ffc2', edge: '#77d79b', shadow: '#245139' },
  mahito: { core: '#efdcff', edge: '#bb81fc', shadow: '#61295e' },
  kenjaku: { core: '#ffe6f7', edge: '#df72ca', shadow: '#452340' },
  sukuna: { core: '#fff1e8', edge: '#ff5c7a', shadow: '#6e1534' },
};
const fireInk: EnemyInk = { core: '#ffedb1', edge: '#ff9050', shadow: '#a23227' };
const blossomInk: EnemyInk = { core: '#fff4d3', edge: '#eec965', shadow: '#9d5837' };
const cloneInk: EnemyInk = { core: '#f2ecff', edge: '#ada9eb', shadow: '#544275' };
const shrineInk: EnemyInk = { core: '#fff1f1', edge: '#ff4d6b', shadow: '#85182f' };
const hazardSources = new Map(Object.entries(CURSES).map(([kind, curse]) => [curse.color, kind as EnemyKind]));

// The engine supplies attribution; color keeps old recordings and fixture previews usable.
function originOf(hazard: Hazard): EnemyKind {
  return hazard.source ?? hazardSources.get(hazard.color) ?? (hazard.color === '#ff802f' || hazard.color === '#ff4573' ? 'sukuna' : 'crawler');
}

function orb(c: Canvas, x: number, y: number, radius: number, ink: EnemyInk): void {
  const glare = c.createRadialGradient(x, y, 0, x, y, radius * 2);
  glare.addColorStop(0, ink.core);
  glare.addColorStop(0.35, ink.edge);
  glare.addColorStop(1, '#18204500');
  c.fillStyle = glare;
  c.beginPath();
  c.arc(x, y, radius * 2, 0, TAU);
  c.fill();
  disc(c, x, y, radius * 0.5, radius * 0.47, ink.core);
}

function warningGround(c: Canvas, hazard: Hazard, progress: number, ink: EnemyInk, facing: Facing): void {
  const { kind, w, h } = hazard;
  const x = 2;
  const end = w - 2;
  const lead = x + (end - x) * progress;
  const marker = '#ffe0c0';
  const ambient = c.createLinearGradient(0, -Math.min(35, h * 0.27), 0, 1);
  ambient.addColorStop(0, '#0b0b1000');
  ambient.addColorStop(1, ink.shadow);
  c.globalAlpha = 0.36 + 0.26 * progress;
  c.fillStyle = ambient;
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(w * 0.5, -Math.min(43, h * 0.45), w, 0);
  c.fill();
  c.globalAlpha = 0.95;
  line(c, x, 0, end, 0, '#1a1426', 4.8);
  line(c, x, 0, end, 0, ink.edge, 1.7);
  line(c, x, 0, Math.max(x, lead), 0, marker, 2);
  disc(c, lead, 0, 2.1, 2.1, marker);
  line(c, x, -6, x, 2, marker, 1.35);
  line(c, end, -6, end, 2, marker, 1.35);
  if (kind === 'field') {
    ring(c, w * 0.5, -1, w * 0.47, 5 + progress * 6, -Math.PI, 0, ink.edge, 1.25);
    return;
  }
  const start = facing === 1 ? w * 0.38 : w * 0.62;
  for (let i = 0; i < 3; i++) {
    const at = start + facing * (i - 1) * Math.min(16, w * 0.14);
    line(c, at - facing * 3.5, -12, at, -8, ink.edge, 1.2);
    line(c, at, -8, at - facing * 3.5, -4, ink.edge, 1.2);
  }
}

function projectile(c: Canvas, hazard: Hazard, source: EnemyKind, facing: Facing, reduced: boolean): void {
  c.translate(hazard.w / 2, -hazard.h / 2 + 3);
  c.scale(facing, 1);
  if (source === 'sukuna' && hazard.attack === BOSS_TECHNIQUE.sukunaDismantle) {
    // 宿傩「解」飞行无形斩击刃！
    c.fillStyle = '#0d0408cc';
    c.beginPath();
    c.moveTo(hazard.w * 0.65, 0);
    c.quadraticCurveTo(0, -hazard.h * 1.45, -hazard.w * 0.55, -hazard.h * 0.72);
    c.quadraticCurveTo(-hazard.w * 0.12, 0, -hazard.w * 0.55, hazard.h * 0.72);
    c.quadraticCurveTo(0, hazard.h * 1.45, hazard.w * 0.65, 0);
    c.closePath();
    c.fill();
    shard(c, -hazard.w * 0.25, 0, hazard.w * 0.92, -hazard.h * 0.36, 0.52, '#ff4566');
    shard(c, -hazard.w * 0.15, 0, hazard.w * 0.86, 0, 0.28, '#fff2f4');
  } else if (source === 'sukuna') {
    orb(c, 0, 0, hazard.w * 0.42, fireInk);
    flaringArrow(c, hazard.w * 2.15, hazard.h * 0.78, fireInk, reduced);
  } else {
    const ink = palette[source];
    orb(c, 0, 0, hazard.w * 0.39, ink);
    ring(c, -2, 0, hazard.w * 0.43, hazard.h * 0.59, 0, TAU, ink.edge, 1.8);
    shard(c, -hazard.w * 0.37, 0, hazard.w * 0.8, 0, 1.1, ink.core);
    c.globalAlpha = 0.75;
    for (let index = 0; index < (reduced ? 1 : 3); index++) {
      const back = -hazard.w * (0.42 + index * 0.26);
      shard(c, back, index * 4 - 4, -hazard.w * (1.02 - index * 0.21), index - 1, 0.36, ink.edge);
    }
  }
}

function activeHazard(c: Canvas, kind: Hazard['kind'], source: EnemyKind, fire: boolean, art: AttackShape): void {
  switch (source) {
    case 'crawler':
      slashRakes(c, art, 3, -0.38);
      break;
    case 'leaper':
      rushingWind(c, art, 0.18);
      break;
    case 'sentry':
      verticalBloom(c, art, 1);
      break;
    case 'brute':
      stoneImpact(c, art);
      break;
    case 'shade':
      if (kind === 'field') warpedTendrils(c, art);
      else slashRakes(c, art, 2, -0.54);
      break;
    case 'calamity':
      if (kind === 'field') verticalBloom(c, art, 1);
      else rushingWind(c, art, -0.44);
      break;
    case 'hanami':
      branchingRoots(c, art, kind === 'wave');
      break;
    case 'mahito':
      if (kind === 'field') warpedTendrils(c, art);
      else {
        warpedTendrils(c, { ...art, height: art.height * 0.63 });
        slashRakes(c, art, 2, -0.21);
      }
      break;
    case 'kenjaku':
      gravityFolds(c, art);
      break;
    case 'sukuna':
      if (fire) verticalBloom(c, art, -1);
      else carvingCuts(c, art, kind === 'wave');
      break;
  }
}

function drawBossStrike(c: Canvas, hazard: Hazard, art: AttackShape): boolean {
  switch (hazard.attack ?? 0) {
    case BOSS_TECHNIQUE.calamityMelee:
    case BOSS_TECHNIQUE.hanamiMelee:
    case BOSS_TECHNIQUE.mahitoMelee:
    case BOSS_TECHNIQUE.kenjakuMelee:
      slashRakes(c, art, 2, -0.34);
      return true;
    case BOSS_TECHNIQUE.calamityMelee2:
    case BOSS_TECHNIQUE.hanamiMelee2:
    case BOSS_TECHNIQUE.mahitoMelee2:
    case BOSS_TECHNIQUE.kenjakuMelee2:
      slashRakes(c, art, art.reduced ? 2 : 3, 0.28);
      return true;
    case BOSS_TECHNIQUE.sukunaMelee:
      slashRakes(c, art, art.reduced ? 2 : 3, -0.46);
      return true;
    case BOSS_TECHNIQUE.sukunaMeleeCombo:
      slashRakes(c, art, art.reduced ? 2 : 4, -0.22);
      carvingCuts(c, art, false);
      return true;
    case BOSS_TECHNIQUE.calamityRush:
      slashRakes(c, art, 3, -0.49);
      return true;
    case BOSS_TECHNIQUE.calamityBlast:
      compressedWave(c, art);
      return true;
    case BOSS_TECHNIQUE.hanamiRoots:
      branchingRoots(c, art, hazard.kind === 'wave');
      return true;
    case BOSS_TECHNIQUE.hanamiFlower:
      if (hazard.kind === 'wave') compressedWave(c, art);
      else blossom(c, art);
      return true;
    case BOSS_TECHNIQUE.mahitoMorph:
      warpedTendrils(c, { ...art, height: art.height * 0.78 });
      slashRakes(c, art, art.reduced ? 2 : 3, -0.25);
      return true;
    case BOSS_TECHNIQUE.mahitoDouble:
      spiritGate(c, art, 'clone');
      return true;
    case BOSS_TECHNIQUE.mahitoDomain:
      domainHands(c, art);
      return true;
    case BOSS_TECHNIQUE.kenjakuGravity:
      gravityFolds(c, art);
      stoneImpact(c, { ...art, height: art.height * 0.4 });
      return true;
    case BOSS_TECHNIQUE.kenjakuSpirits:
      spiritGate(c, art, 'spirit');
      return true;
    case BOSS_TECHNIQUE.sukunaDismantle:
      carvingCuts(c, art, true);
      return true;
    case BOSS_TECHNIQUE.sukunaCleave:
      slashRakes(c, art, art.reduced ? 2 : 5, -0.78);
      if (hazard.kind === 'field') carvingCuts(c, art, false);
      return true;
    case BOSS_TECHNIQUE.sukunaFire:
      if (hazard.kind === 'field') verticalBloom(c, art, -0.78);
      return true;
    case BOSS_TECHNIQUE.sukunaDomain:
      carvingCuts(c, art, true);
      c.save();
      c.translate(art.width, 0);
      c.scale(-1, 1);
      carvingCuts(c, { ...art, seed: art.seed + 170 }, false);
      c.restore();
      return true;
    case BOSS_TECHNIQUE.sukunaGrid:
      drawSukunaGridActive(c, art, hazard.afterglow === true);
      return true;
    default:
      return false;
  }
}

function domainZone(hazard: Hazard): boolean {
  return hazard.attack === BOSS_TECHNIQUE.mahitoDomain || hazard.attack === BOSS_TECHNIQUE.sukunaDomain;
}

export function drawBossDomainBackdrop(c: Canvas, hazards: readonly Hazard[], reduced: boolean): void {
  const zone = hazards.find((hazard) => domainZone(hazard) && hazard.active) ?? hazards.find((hazard) => domainZone(hazard) && hazard.afterglow !== true);
  if (zone === undefined) return;
  const { x, y, w, h, progress, active } = zone;
  const shrine = zone.attack === BOSS_TECHNIQUE.sukunaDomain;
  const strength = active ? 0.86 : 0.36 + 0.28 * progress;
  const color = shrine ? shrineInk : palette.mahito;
  c.save();
  c.translate(x, y + h - 4);
  c.globalAlpha = reduced ? strength * 0.72 : strength;
  const veil = c.createLinearGradient(0, -h, 0, 0);
  veil.addColorStop(0, '#13102000');
  veil.addColorStop(0.38, shrine ? '#2a0b12cc' : '#140d2cda');
  veil.addColorStop(1, shrine ? '#580e1ca8' : '#3f20596a');
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(0, -h * 1.18, w, -h * 1.18, w, 0);
  c.fillStyle = veil;
  c.fill();
  if (!shrine) {
    c.strokeStyle = color.edge;
    c.lineWidth = 1.75;
    c.stroke();
    c.globalAlpha *= reduced ? 0.34 : 0.64;
    domainHands(c, { width: w, height: h, ink: color, progress, seed: zone.id, reduced });
  } else {
    // Iconic Malevolent Shrine (伏魔御厨子) crimson-black pagoda silhouette rising behind Sukuna!
    const cx = w * 0.5;
    const sw = Math.min(w * 0.56, 260);
    const sh = Math.min(h * 0.88, 220);
    c.fillStyle = '#120408cc';
    c.beginPath();
    c.moveTo(cx - sw * 0.48, 0);
    c.lineTo(cx - sw * 0.34, -sh * 0.56);
    c.lineTo(cx - sw * 0.58, -sh * 0.64);
    c.quadraticCurveTo(cx, -sh * 0.82, cx + sw * 0.58, -sh * 0.64);
    c.lineTo(cx + sw * 0.34, -sh * 0.56);
    c.lineTo(cx + sw * 0.48, 0);
    c.closePath();
    c.fill();
    // Upper shrine roof eaves
    c.fillStyle = '#1d060ce0';
    c.beginPath();
    c.moveTo(cx - sw * 0.44, -sh * 0.68);
    c.quadraticCurveTo(cx, -sh * 1.04, cx + sw * 0.44, -sh * 0.68);
    c.lineTo(cx + sw * 0.24, -sh * 0.62);
    c.lineTo(cx - sw * 0.24, -sh * 0.62);
    c.closePath();
    c.fill();
    // Glowing crimson inner maw
    disc(c, cx, -sh * 0.26, sw * 0.14, sh * 0.2, '#b8163288');
    c.globalAlpha *= 0.72;
    for (let index = 0; index < (reduced ? 4 : 10); index++) {
      const start = w * (0.06 + seed01(zone.id * 3 + index) * 0.88);
      const end = w * (0.08 + seed01(zone.id * 53 + index) * 0.84);
      line(c, start, -h * (0.08 + index * 0.08), end, -h * 0.22, index % 3 === 0 ? color.core : color.edge, 1.5);
    }
  }
  c.restore();
}

function specks(c: Canvas, art: AttackShape): void {
  const { seed, width, height, progress, reduced, ink } = art;
  const drift = reduced ? 0.65 : easeOut(progress);
  for (let i = 0; i < (reduced ? 3 : 12); i++) {
    const angle = seed01(seed * 71 + i * 7) * Math.PI;
    const offset = (0.12 + seed01(seed * 19 + i) * 0.32) * width * drift;
    const x = width * 0.5 + Math.cos(angle) * offset;
    const y = -4 - Math.sin(angle) * height * (0.08 + 0.35 * drift);
    shard(c, x, y, Math.cos(angle) * (3 + drift * 7), -Math.sin(angle) * (4 + drift * 7), 0.58, i % 4 === 0 ? ink.core : ink.edge);
  }
}

export function drawEnemyHazard(c: Canvas, hazard: Hazard, reduced: boolean): void {
  const { kind, x, y, w, h, active } = hazard;
  if (w <= 4 || h <= 0) return;
  const progress = unit(hazard.progress);
  const source = originOf(hazard);
  const fire = hazard.color === '#ff802f';
  const ink = fire
    ? fireInk
    : hazard.attack === BOSS_TECHNIQUE.hanamiFlower
      ? blossomInk
      : hazard.attack === BOSS_TECHNIQUE.mahitoDouble
        ? cloneInk
        : hazard.attack === BOSS_TECHNIQUE.sukunaDomain || hazard.attack === BOSS_TECHNIQUE.sukunaGrid
          ? shrineInk
          : palette[source];
  const facing = hazard.facing ?? 1;
  c.save();
  c.translate(x, y + h - 4);
  c.lineCap = 'round';
  if (kind === 'bolt') projectile(c, hazard, source, facing, reduced);
  else if (!active && hazard.afterglow !== true) {
    const portal = hazard.attack === BOSS_TECHNIQUE.mahitoDouble || hazard.attack === BOSS_TECHNIQUE.kenjakuSpirits;
    if (portal) {
      c.globalAlpha = 0.3 + progress * 0.6;
      ring(c, w / 2, -3, w * 0.45, 6 + progress * 5, 0, TAU, ink.edge, 1.5);
      disc(c, w / 2, -7 - progress * 13, 2.4, 2.4, ink.core);
    } else {
      warningGround(c, hazard, progress, ink, facing);
      if (hazard.attack === BOSS_TECHNIQUE.sukunaGrid && kind !== 'field') {
        drawSukunaGridWarning(c, w, h, progress, facing, hazard.id, reduced);
      }
      if (hazard.attack === BOSS_TECHNIQUE.sukunaFire && kind !== 'field') {
        const height = 56;
        for (let i = 0; i < 9; i++) {
          const fraction = i / 9;
          const start = w * (facing > 0 ? fraction : 1 - fraction);
          c.globalAlpha = (fraction < progress ? 0.8 : 0.36) * (reduced ? 0.8 : 1);
          line(c, start, -height, start + facing * Math.min(13, w / 14), -height, ink.edge, 1.3);
        }
      }
    }
  } else {
    if (kind !== 'field' && facing < 0) {
      c.translate(w, 0);
      c.scale(-1, 1);
    }
    const art = { width: w, height: h, ink, progress: hazard.afterglow === true ? 1 : progress, seed: hazard.id, reduced };
    c.globalAlpha = hazard.afterglow === true ? 0.34 * (1 - progress) ** 1.4 : (reduced ? 0.73 : 0.9) * (1 - 0.67 * progress ** 2);
    if (active) {
      if (kind === 'field') ring(c, w / 2, -1, w * 0.47, 7 + progress * 5, 0, TAU, ink.edge, 2.1);
      else line(c, 1, 0, w - 1, 0, ink.edge, 1.5);
    }
    if (!drawBossStrike(c, hazard, art)) activeHazard(c, kind, source, fire, art);
    c.globalAlpha *= 0.76;
    specks(c, art);
  }
  c.restore();
}

export function drawEnemyAura(c: Canvas, enemy: Enemy, frame: number, reduced: boolean): void {
  if (enemy.hp <= 0 || (enemy.pose !== 'warn' && enemy.pose !== 'hit')) return;
  const { kind, facing } = enemy;
  const stats = CURSES[kind];
  const active = enemy.pose === 'hit';
  const progress = unit(enemy.attackProgress ?? (active ? 0.35 : enemy.timer / 35));
  const big = stats.height > 100;
  const ink = palette[kind];
  const x = enemy.x + stats.width * (kind === 'hanami' ? 0.32 : 0.46) * facing;
  const y = enemy.y - stats.height * (kind === 'hanami' ? 0.27 : 0.6);
  const ringSize = big ? 32 : 15;
  c.save();
  c.globalAlpha = (reduced ? 0.58 : 0.81) * (active ? 1 - progress * 0.78 : 0.58 + progress * 0.39);
  if (active) {
    const direction = kind === 'hanami' || kind === 'kenjaku' ? -0.65 : 0.05;
    const burst = 6 + ringSize * (0.47 + easeOut(progress) * 0.74);
    ring(c, x, y, burst, burst * (big ? 0.39 : 0.57), -0.84, 1.32, ink.edge, 1.8);
    if (kind === 'kenjaku') ring(c, x, y, burst * 0.68, burst * 0.42, 0, TAU, ink.core, 1.4);
    if (kind === 'sentry') orb(c, x, y, 5 + ringSize * 0.24 * (1 - progress), ink);
    for (let i = 0; i < (reduced ? 2 : 5); i++) {
      const angle = direction + (i - 2) * 0.34;
      shard(c, x, y, facing * Math.cos(angle) * (burst + i * 3), Math.sin(angle) * burst, 0.34, i % 3 === 0 ? ink.core : ink.edge);
    }
  } else {
    const radius = ringSize * (0.89 - 0.49 * easeOut(progress));
    const start = reduced ? -1.4 : frame * 0.038 * facing;
    ring(c, x, y, radius * 1.3, radius * 0.68, start, start + 4.3, ink.edge, 1.55);
    if (big || kind === 'sentry') orb(c, x, y, 2.8 + radius * (0.15 + progress * 0.29), ink);
    else disc(c, x, y, 2.1 + 1.4 * progress, 2.1 + 1.4 * progress, ink.core);
    for (let i = 0; i < (reduced ? 2 : big ? 7 : 4); i++) {
      const a = start + (i * TAU) / (big ? 7 : 4);
      const dist = radius * (0.87 + 0.7 * seed01(enemy.id + i));
      const offsetX = Math.cos(a) * dist;
      const offsetY = Math.sin(a) * dist * 0.74;
      line(c, x + offsetX, y + offsetY, x + offsetX * 0.7, y + offsetY * 0.65, i % 2 === 0 ? ink.core : ink.edge, 1.1);
    }
  }
  c.restore();
}
