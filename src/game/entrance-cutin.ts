import calamityPortrait from '@/assets/bosses/calamity.webp';
import hanamiPortrait from '@/assets/bosses/hanami.webp';
import kenjakuPortrait from '@/assets/bosses/kenjaku.webp';
import mahitoPortrait from '@/assets/bosses/mahito.webp';
import sukunaPortrait from '@/assets/bosses/sukuna.webp';
import { HERO_PORTRAITS } from '@/portraits';
import { easeOut, unit } from './technique-brush';
import type { BattleState, BossId, HeroId } from './types';

export interface EntranceMeta {
  readonly name: string;
  readonly tag: string;
  readonly quote: string;
  readonly color: string;
}

export const HERO_ENTRANCE_INFO: Record<HeroId, EntranceMeta> = {
  gojo: {
    name: '五条悟',
    tag: '出战咒术师 · 特级咒术师',
    quote: '「没关系，因为我是最强的。」',
    color: '#72c8ff',
  },
  megumi: {
    name: '伏黑惠',
    tag: '出战咒术师 · 十种影法术',
    quote: '「我会不平等地拯救他人。」',
    color: '#4ec4b6',
  },
  geto: {
    name: '夏油杰',
    tag: '出战咒术师 · 咒灵操术',
    quote: '「来吧，尽情互相诅咒吧。」',
    color: '#c496f4',
  },
  yuta: {
    name: '乙骨忧太',
    tag: '出战咒术师 · 特级咒术师',
    quote: '「这可是纯爱啊。」',
    color: '#ff8cb6',
  },
};

export const BOSS_ENTRANCE_INFO: Record<BossId, EntranceMeta> = {
  sukuna: {
    name: '两面宿傩',
    tag: '首领降临 · 诅咒之王',
    quote: '「知晓自己的分寸吧，蠢货。」',
    color: '#ff5d68',
  },
  mahito: {
    name: '真人',
    tag: '首领降临 · 特级咒灵',
    quote: '「让我看看你灵魂的形状吧。」',
    color: '#9a9cff',
  },
  hanami: {
    name: '花御',
    tag: '首领降临 · 森罗万象',
    quote: '「请听听大地的悲鸣吧，人类。」',
    color: '#6ce09a',
  },
  kenjaku: {
    name: '羂索',
    tag: '首领降临 · 千年术师',
    quote: '「接下来，是咒术全盛的时代。」',
    color: '#df82c8',
  },
  calamity: {
    name: '指之咒灵',
    tag: '首领降临 · 特级咒灵',
    quote: '「……忌惮的咒力正在沸腾。」',
    color: '#c695e4',
  },
};

export const BOSS_PORTRAITS: Record<BossId, string> = {
  sukuna: sukunaPortrait,
  mahito: mahitoPortrait,
  hanami: hanamiPortrait,
  kenjaku: kenjakuPortrait,
  calamity: calamityPortrait,
};

const portraitCache = new Map<string, HTMLImageElement>();
const portraitPending = new Map<string, Promise<void>>();

function loadPortrait(key: string, url: string): Promise<void> {
  const existing = portraitPending.get(key);
  if (existing !== undefined) return existing;
  if (typeof Image === 'undefined') return Promise.resolve();
  const img = new Image();
  img.decoding = 'async';
  const task = new Promise<void>((resolve) => {
    img.onload = () => {
      resolve();
    };
    img.onerror = () => {
      resolve();
    };
    img.src = url;
  }).then(async () => {
    if (img.naturalWidth <= 0) {
      portraitPending.delete(key);
      return;
    }
    if (typeof img.decode === 'function') await img.decode().catch(() => undefined);
    portraitCache.set(key, img);
  });
  portraitPending.set(key, task);
  return task;
}

export async function preloadEntrancePortraits(heroId: HeroId, bosses: readonly BossId[]): Promise<void> {
  const tasks: Promise<void>[] = [loadPortrait(`hero:${heroId}`, HERO_PORTRAITS[heroId])];
  for (const bossId of new Set(bosses)) {
    tasks.push(loadPortrait(`boss:${bossId}`, BOSS_PORTRAITS[bossId]));
  }
  await Promise.all(tasks);
}

export function entranceInfoFor(side: 'hero' | 'boss', actorId: HeroId | BossId): EntranceMeta {
  if (side === 'hero') return HERO_ENTRANCE_INFO[actorId as HeroId];
  return BOSS_ENTRANCE_INFO[actorId as BossId];
}

function drawCoverPortrait(c: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, biasY = 0.22): void {
  const iw = img.naturalWidth > 0 ? img.naturalWidth : img.width;
  const ih = img.naturalHeight > 0 ? img.naturalHeight : img.height;
  if (iw <= 0 || ih <= 0) return;
  const scale = Math.max(w / iw, h / ih);
  const sw = w / scale;
  const sh = h / scale;
  const sx = (iw - sw) * 0.5;
  const sy = (ih - sh) * biasY;
  c.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

/**
 * Renders anime character-introduction entrance cards (出场人物介绍画风 + 立绘配图 + 经典台词),
 * matching the slanted banner silhouette of boss skill cut-ins.
 */
export function drawEntranceCutin(c: CanvasRenderingContext2D, state: BattleState, canvasWidth: number, reducedMotion: boolean): void {
  const cue = state.entranceCue;
  if (cue === undefined) return;
  const age = state.frame - cue.frame;
  if (age < 0 || age > cue.duration) return;

  const info = entranceInfoFor(cue.side, cue.actorId);
  const isBoss = cue.side === 'boss';
  const enterT = easeOut(unit((age + 1) / 11));
  const exitT = unit((cue.duration - age) / 13);
  const alpha = Math.min(enterT, exitT);
  if (alpha <= 0.01) return;

  const cardW = 446;
  const cardH = 114;
  const slant = 28;
  const baseX = isBoss ? canvasWidth - cardW - 24 : 24;
  const slidePx = reducedMotion ? 0 : (1 - enterT) * 58 + (1 - exitT) * 32;
  const drawX = baseX + (isBoss ? slidePx : -slidePx);
  const drawY = 112;

  c.save();

  // Brief anime entrance flash ribbon sweeping behind the character intro card.
  if (!reducedMotion && age < 22) {
    const sweep = Math.sin(unit(age / 22) * Math.PI);
    c.save();
    c.globalAlpha = sweep * 0.34;
    const ribbon = c.createLinearGradient(0, drawY, canvasWidth, drawY);
    if (isBoss) {
      ribbon.addColorStop(0, `${info.color}00`);
      ribbon.addColorStop(0.55, `${info.color}70`);
      ribbon.addColorStop(1, '#ffffffcc');
    } else {
      ribbon.addColorStop(0, '#ffffffcc');
      ribbon.addColorStop(0.45, `${info.color}70`);
      ribbon.addColorStop(1, `${info.color}00`);
    }
    c.fillStyle = ribbon;
    c.fillRect(0, drawY + 10, canvasWidth, cardH - 20);
    c.restore();
  }

  c.translate(drawX, drawY);
  c.globalAlpha *= alpha;

  // Slanted high-contrast anime card silhouette (Hero slanted right, Boss mirrored slanted left).
  c.beginPath();
  if (isBoss) {
    c.moveTo(slant, 0);
    c.lineTo(cardW, 0);
    c.lineTo(cardW, cardH);
    c.lineTo(0, cardH);
  } else {
    c.moveTo(0, 0);
    c.lineTo(cardW, 0);
    c.lineTo(cardW - slant, cardH);
    c.lineTo(0, cardH);
  }
  c.closePath();

  const bg = c.createLinearGradient(0, 0, cardW, 0);
  if (isBoss) {
    bg.addColorStop(0, '#120e1ce8');
    bg.addColorStop(0.68, '#1a1122f6');
    bg.addColorStop(1, '#261329fa');
  } else {
    bg.addColorStop(0, '#181429fa');
    bg.addColorStop(0.65, '#131222f5');
    bg.addColorStop(1, '#0e101be8');
  }
  c.fillStyle = bg;
  c.fill();

  c.save();
  c.clip();

  // Subtle top & bottom luminous hairline accents.
  c.fillStyle = `${info.color}99`;
  c.fillRect(0, 0, cardW, 2);
  c.fillStyle = `${info.color}55`;
  c.fillRect(0, cardH - 2, cardW, 2);

  // Diagonal anime halftone speed-stripes inside the card backdrop.
  if (!reducedMotion) {
    c.save();
    c.globalAlpha *= 0.12;
    c.fillStyle = info.color;
    for (let i = 0; i < 6; i++) {
      const sx = ((i * 74 + age * (isBoss ? -1.4 : 1.4)) % (cardW + 80)) - 40;
      c.beginPath();
      c.moveTo(sx, 0);
      c.lineTo(sx + 18, 0);
      c.lineTo(sx - 12, cardH);
      c.lineTo(sx - 30, cardH);
      c.closePath();
      c.fill();
    }
    c.restore();
  }

  // Side accent bar.
  c.fillStyle = info.color;
  c.fillRect(isBoss ? cardW - 5 : 0, 0, 5, cardH);

  // Clipped portrait artwork box (108x110).
  const portW = 108;
  const portX = isBoss ? cardW - 5 - portW : 5;
  c.save();
  c.beginPath();
  c.rect(portX, 2, portW, cardH - 4);
  c.clip();
  const aura = c.createRadialGradient(portX + portW * 0.5, cardH * 0.45, 8, portX + portW * 0.5, cardH * 0.5, 76);
  aura.addColorStop(0, `${info.color}bb`);
  aura.addColorStop(1, '#12101d');
  c.fillStyle = aura;
  c.fillRect(portX, 2, portW, cardH - 4);

  const imgKey = `${cue.side}:${cue.actorId}`;
  const portrait = portraitCache.get(imgKey);
  if (portrait !== undefined) {
    drawCoverPortrait(c, portrait, portX, 2, portW, cardH - 4, isBoss ? 0.2 : 0.24);
  }

  // Gloss edge fade into the text side.
  const blend = c.createLinearGradient(portX, 0, portX + portW, 0);
  if (isBoss) {
    blend.addColorStop(0, '#171122e6');
    blend.addColorStop(0.28, '#17112200');
  } else {
    blend.addColorStop(0.72, '#14122200');
    blend.addColorStop(1, '#141222e6');
  }
  c.fillStyle = blend;
  c.fillRect(portX, 2, portW, cardH - 4);
  c.restore();

  // Character Introduction Typography: Tag + Name + Divider + Classic Quote.
  const textAreaW = cardW - portW - 44;
  const textX = isBoss ? cardW - portW - 20 : portX + portW + 16;
  c.textAlign = isBoss ? 'right' : 'left';
  c.textBaseline = 'alphabetic';

  // Tag line (role / grade).
  c.font = '700 13px system-ui,sans-serif';
  c.fillStyle = info.color;
  c.fillText(info.tag, textX, 27, textAreaW);

  // Character name.
  c.font = '900 28px system-ui,sans-serif';
  c.lineWidth = 4;
  c.strokeStyle = '#0a0814';
  c.strokeText(info.name, textX, 60, textAreaW);
  c.fillStyle = '#fbf7ff';
  c.fillText(info.name, textX, 60, textAreaW);

  // Thin luminous divider bar between name and quote.
  const divX = isBoss ? textX - 180 : textX;
  const divGrad = c.createLinearGradient(divX, 0, divX + 180, 0);
  if (isBoss) {
    divGrad.addColorStop(0, `${info.color}00`);
    divGrad.addColorStop(1, `${info.color}cc`);
  } else {
    divGrad.addColorStop(0, `${info.color}cc`);
    divGrad.addColorStop(1, `${info.color}00`);
  }
  c.fillStyle = divGrad;
  c.fillRect(divX, 69, 180, 1.8);

  // Classic iconic character quote.
  c.font = 'italic 700 16px "Songti SC","Noto Serif CJK SC",system-ui,sans-serif';
  c.fillStyle = '#eef2ff';
  c.fillText(info.quote, textX, 95, textAreaW);

  c.restore();
  c.restore();
}
