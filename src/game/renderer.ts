import { drawContactImpact, drawSkillBackdrop, drawSkillEffect, drawSkillWindup, drawSummonAura } from './skill-effects';
import { drawHeroScreenOverlay } from './hero-overlays';
import { drawBlueWarpTrail } from './lapse-blue-effects';
import { drawLimitlessPalm } from './limitless-effects';
import { drawLimitlessScreenOverlay } from './limitless-overlay';
import { GOJO_DOMAIN_BLITZ_END, GOJO_DOMAIN_BLITZ_START } from './gojo-domain-field';
import { CURSES, HEROES, STAGES } from './data';
import { drawBossSprite, isBossSprite, preloadBossSprites } from './boss-sprites';
import { drawBossCutin } from './boss-cutin';
import { drawBossTaunt } from './boss-taunts';
import { drawEntranceCutin, preloadEntrancePortraits } from './entrance-cutin';
import { BossGaits } from './boss-gait';
import { ActorFlash, type CombatFeedback } from './combat-feedback';
import { drawCreatureSprite, preloadCreatureSprites, type CreatureSpriteMotion } from './creature-sprites';
import { drawBossDomainBackdrop, drawEnemyAura, drawEnemyHazard } from './enemy-effects';
import { crouchBend, HeroSprites } from './hero-sprites';
import { preloadSkillTextures } from './skill-textures';
import { drawKnockdownSprite, preloadKnockdownSprites } from './knockdown-sprites';
import { drawStageBackdrop, preloadStageBackdrop } from './stage-art';
import { seed01, shard } from './technique-brush';
import { preloadUltimatePlate, UltimateCinematics } from './ultimate-cinematics';
import {
  HERO_IDS,
  type BattleState,
  type Box,
  type Effect,
  type Enemy,
  type EnemyKind,
  type Facing,
  type HeroId,
  type Skill,
  type SkillKind,
  type StageId,
  type SummonKind,
} from './types';

type Point = readonly [number, number];
type ActorId = HeroId | EnemyKind | SummonKind;
export const ACTOR_FRAME_SIZE = 256;
export const ACTOR_ANCHOR = { x: 128, y: 226 } as const;
export const ACTOR_MOTIONS = {
  idle: 12,
  'idle-gesture': 16,
  walk: 12,
  run: 12,
  jump: 18,
  'blue-flight': 1,
  'blue-hover': 1,
  'blue-land': 1,
  hurt: 8,
  down: 12,
  guard: 8,
  combo1: 14,
  combo2: 16,
  combo3: 18,
  skill1: 20,
  skill2: 22,
  skill3: 24,
  skill4: 32,
  warn: 16,
  strike: 16,
  recover: 12,
  death: 16,
} as const;
export type ActorMotion = keyof typeof ACTOR_MOTIONS;
export const SCENE_LAYERS = ['sky', 'distance', 'architecture', 'ground', 'foreground'] as const;
export type SceneLayer = (typeof SCENE_LAYERS)[number];

const W = 960;
const H = 540;
const FLOOR = 448;
const INK = '#080912';
const TAU = Math.PI * 2;

interface Theme {
  sky: string;
  haze: string;
  far: string;
  mid: string;
  ground: string;
  rim: string;
  light: string;
}
const THEMES: Record<StageId, Theme> = {
  school: { sky: '#10162e', haze: '#6263a6', far: '#202a4a', mid: '#282f49', ground: '#1c2439', rim: '#8591bd', light: '#e3c686' },
  kyoto: { sky: '#172b26', haze: '#758e5e', far: '#294134', mid: '#263b34', ground: '#21342e', rim: '#8da894', light: '#e5c36c' },
  shibuya: { sky: '#17122e', haze: '#573b7c', far: '#242145', mid: '#202436', ground: '#1a1f34', rim: '#686a9b', light: '#ef568b' },
  culling: { sky: '#17132e', haze: '#6b479e', far: '#302446', mid: '#2c2349', ground: '#251c39', rim: '#9d79ce', light: '#7fd2f5' },
  shrine: { sky: '#29101e', haze: '#a64155', far: '#4a2338', mid: '#3b1d32', ground: '#2a1829', rim: '#bf6980', light: '#ffc197' },
};
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const mix = (a: number, b: number, f: number) => a + (b - a) * f;
const wrap = (x: number, d: number) => ((x % d) + d) % d;
const noise = (n: number) => wrap(Math.sin(n * 348.23 + 91.73) * 18417.3, 1);
const rgb = (stage: Theme, i: number) => (i % 3 === 0 ? stage.light : stage.rim);

function polygon(c: CanvasRenderingContext2D, points: readonly Point[], fill: string, stroke?: string, lineWidth = 1.5): void {
  const first = points[0];
  if (first === undefined) return;
  c.beginPath();
  c.moveTo(first[0], first[1]);
  for (const [x, y] of points.slice(1)) c.lineTo(x, y);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (stroke !== undefined) {
    c.strokeStyle = stroke;
    c.lineWidth = lineWidth;
    c.stroke();
  }
}

function line(c: CanvasRenderingContext2D, from: Point, to: Point, color: string, width = 1): void {
  c.beginPath();
  c.moveTo(from[0], from[1]);
  c.lineTo(to[0], to[1]);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

function oval(c: CanvasRenderingContext2D, x: number, y: number, a: number, b: number, color: string, rotation = 0): void {
  c.beginPath();
  c.ellipse(x, y, Math.max(0.01, a), Math.max(0.01, b), rotation, 0, TAU);
  c.fillStyle = color;
  c.fill();
}

function ring(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string, width: number, angle = 0): void {
  c.beginPath();
  c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), angle, 0, TAU);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

function glow(c: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string, strength: number): void {
  c.save();
  c.globalAlpha *= strength;
  const g = c.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, 'transparent');
  c.fillStyle = g;
  c.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
  c.restore();
}

function roof(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, theme: Theme): void {
  polygon(
    c,
    [
      [x, y + h],
      [x + w * 0.22, y + h * 0.71],
      [x + w * 0.48, y],
      [x + w * 0.76, y + h * 0.69],
      [x + w, y + h],
      [x + w - 12, y + h + 5],
      [x + 12, y + h + 5],
    ],
    theme.far,
    theme.rim,
    1,
  );
  line(c, [x + 15, y + h], [x + w - 14, y + h], theme.rim);
  for (let i = 1; i < 8; i++) line(c, [x + w * 0.48, y + 3], [x + (w * i) / 8, y + h - 2], theme.mid);
}

function sky(c: CanvasRenderingContext2D, stage: StageId, theme: Theme): void {
  const gradient = c.createLinearGradient(0, 0, 0, FLOOR);
  gradient.addColorStop(0, theme.sky);
  gradient.addColorStop(0.66, theme.haze);
  gradient.addColorStop(1, theme.mid);
  c.fillStyle = gradient;
  c.fillRect(0, 0, W, H);
  const moonX = stage === 'shrine' ? 496 : 728;
  const moonY = stage === 'culling' ? 118 : 103;
  glow(c, moonX, moonY, 147, theme.light, stage === 'shrine' ? 0.35 : 0.24);
  c.save();
  c.globalAlpha = stage === 'shibuya' ? 0.32 : 0.73;
  oval(c, moonX, moonY, stage === 'shrine' ? 71 : 34, stage === 'shrine' ? 71 : 34, stage === 'shrine' ? '#f48275' : '#e8e3dc');
  c.globalAlpha = 0.26;
  oval(c, moonX - 10, moonY + 8, 12, 5, theme.haze, -0.2);
  oval(c, moonX + 12, moonY - 12, 9, 3, theme.haze, 0.24);
  for (let i = 0; i < 72; i++) {
    const size = noise(i + 1.9) * 1.1 + 0.25;
    oval(c, noise(i + 2) * W, noise(i + 0.01) * 238, size, size, '#e7efff');
  }
  c.restore();
}

function distance(c: CanvasRenderingContext2D, stage: StageId, theme: Theme, x: number): void {
  const dx = wrap(x * 0.17, 192);
  if (stage === 'school' || stage === 'kyoto' || stage === 'shrine') {
    const y = stage === 'shrine' ? 332 : 302;
    for (let i = -1; i < 6; i++) {
      const off = i * 192 - dx;
      const peak = y - 60 - noise(i + 18) * 70;
      polygon(
        c,
        [
          [off - 30, FLOOR],
          [off - 19, y],
          [off + 17, mix(y, peak, 0.42)],
          [off + 107, peak],
          [off + 155, y - 34],
          [off + 210, y - 22],
          [off + 252, FLOOR],
        ],
        theme.far,
      );
      polygon(
        c,
        [
          [off + 17, mix(y, peak, 0.42)],
          [off + 107, peak],
          [off + 99, y - 52],
          [off + 137, y - 44],
        ],
        theme.mid,
      );
    }
  }
  if (stage === 'shibuya' || stage === 'culling' || stage === 'school') {
    for (let i = -1; i < 17; i++) {
      const tile = i * 64 - dx;
      const top = 202 + noise(i + 9) * 131;
      c.fillStyle = theme.far;
      c.fillRect(tile, top, 55, FLOOR - top);
      c.globalAlpha = 0.2;
      c.fillStyle = theme.light;
      for (let row = 0; row < 8; row++)
        for (let col = 0; col < 4; col++) {
          if (noise(i * 99 + row * 7 + col) > 0.79) c.fillRect(tile + col * 10 + 6, top + row * 13 + 12, 4, 4);
        }
      c.globalAlpha = 1;
    }
  }
}

function academy(c: CanvasRenderingContext2D, theme: Theme, x: number): void {
  for (let i = -1; i < 5; i++) {
    const left = i * 285 - wrap(x * 0.45, 285) + 24;
    c.fillStyle = '#171d30';
    c.fillRect(left + 18, 249, 245, 198);
    roof(c, left, 216, 284, 45, theme);
    polygon(
      c,
      [
        [left + 18, 274],
        [left + 262, 274],
        [left + 262, 315],
        [left + 18, 315],
      ],
      theme.mid,
    );
    for (let j = 0; j < 5; j++) {
      const xo = left + 33 + j * 44;
      c.fillStyle = j === 2 ? theme.light : '#263352';
      c.fillRect(xo, 330, 28, 49);
      line(c, [xo + 14, 330], [xo + 14, 379], '#181b29', 2);
      line(c, [xo, 348], [xo + 28, 348], '#181b29', 2);
      line(c, [xo - 8, 277], [xo - 8, FLOOR], '#0f1525', 7);
    }
    line(c, [left + 21, 387], [left + 263, 387], theme.rim, 2);
    line(c, [left + 18, 426], [left + 262, 426], '#101827', 4);
  }
}

function woods(c: CanvasRenderingContext2D, theme: Theme, x: number): void {
  for (let i = -1; i < 14; i++) {
    const off = i * 85 - wrap(x * 0.57, 85);
    const top = 125 + noise(i + 55) * 78;
    polygon(
      c,
      [
        [off, FLOOR],
        [off + 8, top + 40],
        [off + 19, top],
        [off + 26, top + 45],
        [off + 26, FLOOR],
      ],
      '#172f29',
    );
    for (let j = 0; j < 3; j++) {
      const y = top + 19 + j * 28;
      const spread = 33 + j * 10;
      polygon(
        c,
        [
          [off + 16 - spread, y + 46],
          [off + 20, y - 28],
          [off + 21 + spread, y + 49],
          [off + 19, y + 32],
        ],
        j !== 1 ? theme.mid : '#304d3a',
      );
    }
  }
  for (let i = -1; i < 4; i++) {
    const off = i * 387 - wrap(x * 0.49, 387);
    c.fillStyle = '#29372f';
    c.fillRect(off + 54, 294, 196, 153);
    roof(c, off + 32, 254, 239, 49, theme);
    c.fillStyle = '#141e1b';
    c.fillRect(off + 111, 320, 67, 127);
    c.fillStyle = '#7b493c';
    c.fillRect(off + 85, 305, 7, 141);
    c.fillRect(off + 200, 305, 7, 141);
    c.fillStyle = theme.light;
    c.fillRect(off + 76, 345, 13, 17);
    c.fillRect(off + 206, 345, 13, 17);
  }
}

function streets(c: CanvasRenderingContext2D, stage: StageId, theme: Theme, x: number): void {
  const barrier = stage === 'culling';
  for (let i = -1; i < 11; i++) {
    const off = i * 119 - wrap(x * 0.54, 119) - 10;
    const top = 212 - noise(i + 47) * 77;
    const skew = barrier ? 18 * (noise(i + 10) - 0.5) : 0;
    polygon(
      c,
      [
        [off, FLOOR],
        [off + skew, top],
        [off + 104 + skew, top - skew],
        [off + 104, FLOOR],
      ],
      theme.mid,
      theme.far,
      2,
    );
    for (let y = top + 13; y < FLOOR - 28; y += 23) {
      for (let j = 0; j < 4; j++) {
        c.fillStyle = noise(i * 91 + y + j * 243) > 0.83 ? rgb(theme, j) : '#151c33';
        c.fillRect(off + 11 + j * 23 + (skew * (FLOOR - y)) / 320, y, 11, 7);
      }
    }
    if (i % 2 === 0 && !barrier) {
      const signX = off + 63;
      glow(c, signX + 11, top + 60, 37, rgb(theme, i), 0.46);
      c.fillStyle = rgb(theme, i);
      c.fillRect(signX, top + 14, 20, 91);
      for (let k = 0; k < 6; k++) line(c, [signX + 5, top + 24 + k * 13], [signX + 15, top + 24 + k * 13], '#1e1f42', 2);
    }
  }
  if (barrier) {
    c.save();
    c.globalAlpha = 0.62;
    const start = -wrap(x * 0.24, 256);
    for (let i = -1; i < 6; i++) {
      const off = i * 256 + start;
      const peak = 75 + noise(i) * 111;
      const points: Point[] = [
        [off - 60, 399],
        [off + 28, peak + 73],
        [off + 139, peak],
        [off + 240, peak + 115],
        [off + 320, 400],
      ];
      for (let j = 1; j < points.length; j++) {
        const prev = points[j - 1];
        const next = points[j];
        if (prev === undefined || next === undefined) continue;
        line(c, prev, next, '#a97df2', 2);
        glow(c, next[0], next[1], 22, '#79beff', 0.46);
      }
    }
    c.restore();
  }
}

function shrine(c: CanvasRenderingContext2D, theme: Theme, x: number): void {
  for (let i = -1; i < 5; i++) {
    const off = i * 340 - wrap(x * 0.48, 340);
    const width = 305;
    c.fillStyle = '#211526';
    c.fillRect(off + 44, 264, width - 76, 185);
    roof(c, off, 224, width, 59, theme);
    roof(c, off + 31, 185, width - 62, 45, theme);
    roof(c, off + 66, 150, width - 138, 39, theme);
    polygon(
      c,
      [
        [off + 88, FLOOR],
        [off + 110, 301],
        [off + 190, 301],
        [off + 218, FLOOR],
      ],
      '#130f1a',
      theme.rim,
    );
    for (let j = 0; j < 7; j++) {
      const pillar = off + 57 + j * 33;
      line(c, [pillar, 279], [pillar - 3, FLOOR], '#651f35', 6);
      line(c, [pillar + 2, 281], [pillar, FLOOR], '#a83f4e', 1);
    }
    for (let j = 0; j < 5; j++) oval(c, off + 66 + j * 42, 396 + noise(j) * 22, 8, 4, '#b96161');
  }
}

const terrainShadeCache = new WeakMap<CanvasRenderingContext2D, { key: string; shade: CanvasGradient }>();
const foregroundVignetteCache = new WeakMap<CanvasRenderingContext2D, CanvasGradient>();

function terrain(c: CanvasRenderingContext2D, theme: Theme, x: number, illustrated = false, lite = false): void {
  const shadeKey = `${theme.ground}:${illustrated ? '1' : '0'}`;
  let cachedShade = terrainShadeCache.get(c);
  if (cachedShade?.key !== shadeKey) {
    const shade = c.createLinearGradient(0, FLOOR, 0, H);
    shade.addColorStop(0, illustrated ? `${theme.ground}48` : theme.ground);
    shade.addColorStop(1, illustrated ? '#0c101cbe' : '#111522');
    cachedShade = { key: shadeKey, shade };
    terrainShadeCache.set(c, cachedShade);
  }
  c.fillStyle = cachedShade.shade;
  c.fillRect(0, FLOOR, W, H - FLOOR);
  if (illustrated) line(c, [0, FLOOR + 1], [W, FLOOR + 1], `${theme.rim}56`, 1.4);
  c.save();
  const tile = Math.floor(x / 80);
  const step = lite ? 2 : 1;
  const fracX = wrap(x, 80);

  // Batch ground rim dashes into 1 stroke call instead of 15 separate path draws.
  c.globalAlpha = 0.3;
  c.strokeStyle = theme.rim;
  c.lineWidth = 1.1;
  c.beginPath();
  for (let i = -1; i < 14; i += step) {
    const seed = i + tile;
    const start = i * 80 - fracX;
    const gap = 16 + noise(seed * 67 + 8) * 31;
    c.moveTo(start, FLOOR + 1);
    c.lineTo(start + gap, FLOOR + 1);
  }
  c.stroke();

  // Batch ground fracture strokes into 1 stroke call instead of 30 separate path draws.
  c.globalAlpha = 0.24;
  c.lineWidth = 1;
  c.beginPath();
  for (let i = -1; i < 14; i += step) {
    const seed = i + tile;
    const start = i * 80 - fracX;
    const deep = FLOOR + 10 + noise(seed * 131) * (H - FLOOR - 18);
    const gap = 16 + noise(seed * 67 + 8) * 31;
    c.moveTo(start + 8, deep);
    c.lineTo(start + 21, deep - 2);
    c.lineTo(start + gap + 2, deep + 1);
  }
  c.stroke();

  if (!lite) {
    c.globalAlpha = 0.12;
    c.fillStyle = theme.light;
    c.beginPath();
    for (let i = -1; i < 14; i++) {
      const seed = i + tile;
      const start = i * 80 - fracX;
      const deep = FLOOR + 10 + noise(seed * 131) * (H - FLOOR - 18);
      const rx = 18 + noise(seed) * 17;
      c.moveTo(start + 42 + rx, deep + 6);
      c.ellipse(start + 42, deep + 6, rx, 1.15, 0, 0, TAU);
    }
    c.fill();
  }
  c.restore();
}

function foreground(c: CanvasRenderingContext2D, stage: StageId, theme: Theme, x: number, frame: number, lite = false): void {
  c.save();
  const count = lite ? 10 : 26;
  c.globalAlpha = 0.34;
  c.fillStyle = theme.light;
  c.beginPath();
  const angular = stage === 'shrine' || stage === 'culling';
  for (let i = 0; i < count; i++) {
    const cx = wrap(i * 79.2 - x * 0.27 + frame * 0.16 * (1 + noise(i)), W);
    const cy = 132 + wrap(i * 25.8 - frame * 0.4, 310);
    if (angular) {
      c.moveTo(cx - 2, cy + 1);
      c.lineTo(cx + 1, cy - 3);
      c.lineTo(cx + 4, cy);
      c.lineTo(cx, cy + 2);
      c.closePath();
    } else {
      c.rect(cx - 1.2, cy - 0.85, 2.4, 1.7);
    }
  }
  c.fill();

  let vignette = foregroundVignetteCache.get(c);
  if (vignette === undefined) {
    vignette = c.createLinearGradient(0, H - 47, 0, H);
    vignette.addColorStop(0, 'transparent');
    vignette.addColorStop(1, '#0b0e1a');
    foregroundVignetteCache.set(c, vignette);
  }
  c.globalAlpha = 0.75;
  c.fillStyle = vignette;
  c.fillRect(0, H - 47, W, 47);
  c.restore();
}

export function drawSceneLayer(c: CanvasRenderingContext2D, stageId: StageId, layer: SceneLayer, cameraX = 0, frame = 0, lite = false): void {
  const theme = THEMES[stageId];
  c.save();
  switch (layer) {
    case 'sky':
      sky(c, stageId, theme);
      break;
    case 'distance':
      distance(c, stageId, theme, cameraX);
      break;
    case 'architecture': {
      switch (stageId) {
        case 'school':
          academy(c, theme, cameraX);
          break;
        case 'kyoto':
          woods(c, theme, cameraX);
          break;
        case 'shibuya':
        case 'culling':
          streets(c, stageId, theme, cameraX);
          break;
        case 'shrine':
          shrine(c, theme, cameraX);
          break;
      }
      break;
    }
    case 'ground':
      terrain(c, theme, cameraX, false, lite);
      break;
    case 'foreground':
      foreground(c, stageId, theme, cameraX, frame, lite);
      break;
  }
  c.restore();
}

interface Clothing {
  main: string;
  shadow: string;
  light: string;
  trousers: string;
  skin: string;
  skinShadow: string;
  hair: string;
  hairRim: string;
  accent: string;
}

const COSTUMES = {
  gojo: {
    main: '#242941',
    shadow: '#15192b',
    light: '#4a5275',
    trousers: '#1b2239',
    skin: '#f0cfbc',
    skinShadow: '#b66f68',
    hair: '#eff8ff',
    hairRim: '#a1add3',
    accent: '#66d7ff',
  },
  megumi: {
    main: '#202e49',
    shadow: '#131e34',
    light: '#3c4f6f',
    trousers: '#172339',
    skin: '#eed1bd',
    skinShadow: '#a9766f',
    hair: '#161928',
    hairRim: '#39405c',
    accent: '#99afff',
  },
  geto: {
    main: '#302d37',
    shadow: '#201e2b',
    light: '#52464f',
    trousers: '#242231',
    skin: '#e3c0ac',
    skinShadow: '#9f625d',
    hair: '#181722',
    hairRim: '#3a3147',
    accent: '#9cc96a',
  },
  yuta: {
    main: '#e7eaf3',
    shadow: '#b1bad2',
    light: '#f9faff',
    trousers: '#2d3145',
    skin: '#ead1c2',
    skinShadow: '#a6797a',
    hair: '#252737',
    hairRim: '#555369',
    accent: '#e19dff',
  },
  mahito: {
    main: '#252233',
    shadow: '#1b192a',
    light: '#42435f',
    trousers: '#2c3041',
    skin: '#e2d6dc',
    skinShadow: '#a27f92',
    hair: '#9cbdd9',
    hairRim: '#5b87ae',
    accent: '#b1a2ff',
  },
  sukuna: {
    main: '#e9daca',
    shadow: '#b48286',
    light: '#fff0da',
    trousers: '#332539',
    skin: '#f1c7b4',
    skinShadow: '#b76a75',
    hair: '#e18f9f',
    hairRim: '#9e5c71',
    accent: '#ff625e',
  },
} satisfies Record<HeroId | 'mahito' | 'sukuna', Clothing>;

type HumanId = keyof typeof COSTUMES | 'kenjaku';

interface HumanPose {
  stride: number;
  lift: number;
  arm: number;
  rearArm: number;
  roll: number;
  height: number;
  reach: number;
}

function humanPose(motion: ActorMotion, frame: number): HumanPose {
  const duration = ACTOR_MOTIONS[motion];
  const progress = clamp(frame / (duration - 1), 0, 1);
  const cycle = (frame / duration) * TAU;
  const snap = Math.sin(Math.PI * progress);
  switch (motion) {
    case 'walk':
    case 'run': {
      const run = motion === 'run';
      return {
        stride: Math.sin(cycle) * (run ? 20 : 12),
        lift: Math.cos(cycle) * (run ? 13 : 7),
        arm: -Math.sin(cycle) * 11,
        rearArm: Math.sin(cycle) * 11,
        roll: run ? 0.13 : 0.04,
        height: -Math.abs(Math.cos(cycle)) * 3,
        reach: 0,
      };
    }
    case 'blue-flight':
    case 'blue-hover':
    case 'blue-land':
    case 'jump':
      return { stride: 9, lift: 15 * snap, arm: 4 + 20 * snap, rearArm: -6 * snap, roll: 0.13, height: -2 - snap * 4, reach: 9 * snap };
    case 'hurt':
      return { stride: -8 * snap, lift: 0, arm: -18 * snap, rearArm: -8 * snap, roll: -0.32 * snap, height: 3 * snap, reach: 0 };
    case 'guard':
      return { stride: 7, lift: 0, arm: 19, rearArm: 13, roll: -0.09, height: 2, reach: 8 };
    case 'death':
    case 'down':
      return { stride: 5, lift: 0, arm: 1, rearArm: 0, roll: -1.53 * progress, height: 66 * progress, reach: 0 };
    case 'combo1':
    case 'combo2':
    case 'combo3':
    case 'strike': {
      const phase = progress < 0.38 ? (-0.53 * progress) / 0.38 : Math.sin(((progress - 0.38) / 0.62) * Math.PI);
      const high = motion === 'combo2' || motion === 'combo3';
      return {
        stride: 9 + phase * 12,
        lift: 0,
        arm: (high ? 23 : 3) + phase * 16,
        rearArm: -7 - phase * 15,
        roll: phase * 0.35,
        height: phase * -3,
        reach: phase * 35,
      };
    }
    case 'skill1':
    case 'skill2':
    case 'skill3':
    case 'skill4':
      return {
        stride: 7 + snap * 8,
        lift: 0,
        arm: 9 + snap * 27,
        rearArm: 13 + snap * 12,
        roll: snap * 0.18,
        height: -snap * 4,
        reach: snap * (motion === 'skill4' ? 15 : 24),
      };
    case 'warn':
      return { stride: 4, lift: 0, arm: 2 + 24 * progress, rearArm: 2 + 22 * progress, roll: -0.15 * progress, height: 3 * progress, reach: -12 * progress };
    case 'recover':
      return { stride: 6 - progress * 3, lift: 0, arm: 9 * (1 - progress), rearArm: -5, roll: 0.14 * (1 - progress), height: 3, reach: 0 };
    case 'idle-gesture':
      return { stride: 3, lift: 0, arm: 22 * snap, rearArm: -1, roll: 0.09 * snap, height: -0.9 * snap, reach: 8 * snap };
    case 'idle':
      return {
        stride: 4,
        lift: 0,
        arm: Math.sin(cycle) * 1.5,
        rearArm: Math.cos(cycle),
        roll: Math.sin(cycle) * 0.015,
        height: Math.cos(cycle) * 1.3,
        reach: 0,
      };
  }
}

function limb(c: CanvasRenderingContext2D, a: Point, b: Point, start: number, end: number, color: string, rim: string): void {
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2;
  const nx = Math.cos(angle);
  const ny = Math.sin(angle);
  polygon(
    c,
    [
      [a[0] - nx * start, a[1] - ny * start],
      [b[0] - nx * end, b[1] - ny * end],
      [b[0] + nx * end, b[1] + ny * end],
      [a[0] + nx * start, a[1] + ny * start],
    ],
    color,
    INK,
    1.6,
  );
  line(c, [a[0] - nx * start, a[1] - ny * start], [b[0] - nx * end, b[1] - ny * end], rim, 1.1);
}

function legs(c: CanvasRenderingContext2D, p: HumanPose, clothes: Clothing): void {
  for (const side of [-1, 1]) {
    const bow = p.stride * side;
    const heelY = -Math.max(0, p.lift * side);
    const hip: Point = [side * 7, -46 + p.height * 0.38];
    const knee: Point = [side * 6 + bow * 0.72 + 3, -25 + heelY * 0.4];
    const foot: Point = [side * 4 + bow, heelY - 4];
    limb(c, hip, knee, 7, 5.8, side < 0 ? clothes.shadow : clothes.trousers, clothes.light);
    limb(c, knee, foot, 5.3, 4.7, side < 0 ? clothes.shadow : clothes.trousers, clothes.light);
    polygon(
      c,
      [
        [foot[0] - 5, foot[1] - 3],
        [foot[0] + 3, foot[1] - 4],
        [foot[0] + 10, foot[1] + 1],
        [foot[0] + 10, foot[1] + 4],
        [foot[0] - 6, foot[1] + 4],
      ],
      '#171722',
      INK,
    );
    line(c, [foot[0] - 2, foot[1] + 2], [foot[0] + 8, foot[1] + 2], clothes.light);
  }
}

function face(c: CanvasRenderingContext2D, id: HumanId, clothes: Clothing, active: boolean): void {
  if (id === 'geto' || id === 'kenjaku') oval(c, -12, -21, 8, 7, clothes.hair);
  if (id === 'mahito')
    polygon(
      c,
      [
        [-16, -18],
        [-8, -31],
        [9, -25],
        [14, -10],
        [10, 19],
        [0, 24],
        [-13, 15],
        [-24, 4],
      ],
      clothes.hairRim,
      INK,
    );
  polygon(
    c,
    [
      [-11, -14],
      [-4, -24],
      [9, -24],
      [16, -16],
      [15, -10],
      [21, -7],
      [16, -3],
      [15, 5],
      [8, 10],
      [-4, 7],
      [-12, -1],
    ],
    clothes.skin,
    INK,
    1.9,
  );
  polygon(
    c,
    [
      [-12, -6],
      [-3, -4],
      [2, 2],
      [13, 4],
      [9, 9],
      [-3, 5],
      [-11, 1],
    ],
    clothes.skinShadow,
  );
  polygon(
    c,
    [
      [-12, -5],
      [-15, -11],
      [-13, -17],
      [-7, -14],
      [-8, -7],
    ],
    clothes.skin,
    clothes.skinShadow,
    1,
  );
  if (id === 'gojo') {
    polygon(
      c,
      [
        [-15, -13],
        [-18, -25],
        [-11, -24],
        [-15, -34],
        [-6, -30],
        [-4, -38],
        [2, -31],
        [8, -38],
        [10, -29],
        [17, -35],
        [17, -27],
        [24, -27],
        [19, -20],
        [20, -14],
        [13, -13],
        [7, -18],
        [-5, -13],
      ],
      clothes.hair,
      INK,
      1.7,
    );
    polygon(
      c,
      [
        [-16, -18],
        [-11, -24],
        [-4, -21],
        [3, -28],
        [5, -22],
        [10, -20],
        [-5, -13],
      ],
      clothes.hairRim,
    );
    polygon(
      c,
      [
        [-10, -13],
        [17, -15],
        [18, -9],
        [9, -5],
        [-9, -6],
      ],
      '#141522',
      '#525a76',
      1,
    );
    if (active) line(c, [9, -9], [16, -9], '#c7f5ff', 1.5);
  } else if (id === 'megumi') {
    polygon(
      c,
      [
        [-13, -6],
        [-18, -17],
        [-26, -22],
        [-16, -25],
        [-25, -32],
        [-11, -29],
        [-14, -39],
        [-2, -31],
        [3, -40],
        [7, -30],
        [17, -36],
        [15, -26],
        [25, -29],
        [17, -18],
        [17, -11],
        [12, -16],
        [7, -10],
        [4, -17],
        [-5, -9],
      ],
      clothes.hair,
      INK,
      1.8,
    );
    polygon(
      c,
      [
        [-15, -25],
        [-7, -25],
        [-6, -31],
        [1, -25],
        [2, -30],
        [8, -22],
        [-7, -18],
      ],
      clothes.hairRim,
    );
    line(c, [11, -8], [16, -9], '#35414f', 1.6);
  } else if (id === 'geto' || id === 'kenjaku') {
    polygon(
      c,
      [
        [-15, -6],
        [-17, -18],
        [-9, -28],
        [5, -31],
        [17, -23],
        [17, -16],
        [13, -16],
        [6, -21],
        [0, -12],
        [-5, -9],
        [-10, 5],
        [-14, 8],
      ],
      clothes.hair,
      INK,
      1.8,
    );
    line(c, [-10, -20], [5, -27], clothes.hairRim, 1.8);
    line(c, [9, -7], [16, -9], '#231b28', 1.6);
    if (id === 'kenjaku') {
      line(c, [-1, -13], [17, -16], '#71445b', 1.6);
      for (let i = 0; i < 5; i++) line(c, [2 + i * 3.3, -16 - i * 0.45], [2 + i * 3.3, -11 - i * 0.45], '#563448', 1.1);
    }
    oval(c, -8, 3, 2.3, 2.9, '#221e26');
  } else if (id === 'yuta') {
    polygon(
      c,
      [
        [-10, -3],
        [-16, -8],
        [-18, -17],
        [-13, -25],
        [-2, -31],
        [11, -30],
        [21, -22],
        [14, -17],
        [16, -14],
        [6, -16],
        [1, -12],
        [-7, -14],
      ],
      clothes.hair,
      INK,
      1.8,
    );
    polygon(
      c,
      [
        [-8, -22],
        [6, -28],
        [14, -23],
        [4, -22],
        [-8, -16],
      ],
      clothes.hairRim,
    );
    line(c, [8, -8], [15, -9], '#2b2c3a', 1.6);
    line(c, [8, -5], [14, -5], '#746973', 1);
  } else if (id === 'mahito') {
    polygon(
      c,
      [
        [-13, -3],
        [-16, -15],
        [-11, -24],
        [0, -31],
        [12, -27],
        [19, -19],
        [17, -13],
        [11, -19],
        [7, -11],
        [2, -16],
        [-1, -11],
        [-6, -16],
        [-7, 7],
        [-12, 11],
      ],
      clothes.hair,
      INK,
    );
    line(c, [15, -9], [7, -8], '#28354c', 1.6);
    line(c, [-6, -9], [1, 7], '#7a687f', 1.5);
    for (let i = 0; i < 4; i++) line(c, [-7 + 1.8 * i, -5 + 4 * i], [-2 + 1.8 * i, -7 + 4 * i], '#6a596d');
  } else {
    polygon(
      c,
      [
        [-12, -10],
        [-17, -20],
        [-9, -21],
        [-11, -29],
        [-4, -26],
        [2, -33],
        [5, -28],
        [12, -31],
        [11, -25],
        [19, -27],
        [17, -18],
        [15, -16],
        [6, -15],
        [0, -14],
        [-7, -10],
      ],
      clothes.hair,
      INK,
      1.7,
    );
    line(c, [6, -11], [15, -11], '#792538', 1.9);
    line(c, [7, -6], [16, -8], '#2c1725', 2);
    line(c, [4, -3], [11, -1], '#8d4750', 2);
    line(c, [0, -10], [2, -3], '#4e2539', 1.6);
  }
  line(c, [10, 2], [15, 1], id === 'sukuna' ? '#7d3b48' : '#8f666c', 1);
}

function arm(c: CanvasRenderingContext2D, origin: Point, elbow: Point, hand: Point, clothes: Clothing, front: boolean): void {
  limb(c, origin, elbow, 7, 5.8, front ? clothes.main : clothes.shadow, clothes.light);
  limb(c, elbow, hand, 5, 3.9, front ? clothes.main : clothes.shadow, clothes.light);
  oval(c, hand[0], hand[1], 5, 4.2, clothes.skin);
  line(c, [hand[0] + 1, hand[1] + 2], [hand[0] + 4, hand[1] + 2], clothes.skinShadow);
}

function human(c: CanvasRenderingContext2D, id: HumanId, motion: ActorMotion, frame: number, phase: 1 | 2, skill?: SkillKind): void {
  const clothes = COSTUMES[id === 'kenjaku' ? 'geto' : id];
  const p = humanPose(motion, frame);
  const robe = id === 'geto' || id === 'kenjaku' || id === 'sukuna';
  const casting = motion.startsWith('skill') || motion === 'warn';
  const fallen = motion === 'death' || motion === 'down';
  c.save();
  if (fallen) {
    c.translate(-3, -4);
    c.rotate(p.roll);
    if (motion === 'death') c.globalAlpha *= 1 - (frame / ACTOR_MOTIONS.death) * 0.88;
  }
  legs(c, p, clothes);
  c.translate(0, fallen ? 0 : p.height);
  c.translate(0, -47);
  c.rotate(fallen ? 0 : p.roll);
  c.translate(0, 47);
  const backElbow: Point = [-17 - p.rearArm * 0.46, -60 - p.rearArm];
  const backHand: Point = [-22 - p.rearArm * 0.73, -52 - p.rearArm * 0.68];
  const elbow: Point = [21 + p.reach * 0.52, -62 - p.arm * 0.7];
  const hand: Point = [18 + p.reach, -52 - p.arm];
  if (id === 'sukuna' && phase === 2) {
    arm(c, [-10, -70], [-33, -97], [-38, -85], clothes, false);
    arm(c, [9, -72], [30, -99], [40, -91], clothes, false);
  }
  arm(c, [-9, -74], backElbow, backHand, clothes, false);
  polygon(
    c,
    [
      [-16, -78],
      [-5, -86],
      [10, -86],
      [21, -76],
      [15, -54],
      [13, -42],
      [-14, -44],
      [-19, -65],
    ],
    clothes.main,
    INK,
    2,
  );
  polygon(
    c,
    [
      [-16, -76],
      [-8, -78],
      [-3, -61],
      [-3, -48],
      [-14, -44],
      [-19, -65],
    ],
    clothes.shadow,
  );
  line(c, [-10, -49], [11, -47], clothes.light, 1.8);
  polygon(
    c,
    [
      [-8, -77],
      [-7, -88],
      [9, -89],
      [14, -81],
      [10, -75],
      [0, -73],
    ],
    clothes.shadow,
    INK,
  );
  if (robe) {
    const gold = id === 'sukuna' ? '#ac5364' : '#b29d66';
    polygon(
      c,
      [
        [-17, -67],
        [-11, -77],
        [15, -69],
        [16, -64],
        [0, -62],
        [-17, -57],
      ],
      gold,
      INK,
      0.9,
    );
    line(c, [-10, -56], [15, -46], clothes.light, 2);
    polygon(
      c,
      [
        [-13, -47],
        [9, -48],
        [15, -42],
        [18, -25],
        [1, -28],
        [-4, -36],
        [-14, -31],
      ],
      clothes.shadow,
      INK,
    );
  } else {
    line(c, [4, -74], [3, -45], clothes.light, 1.3);
    oval(c, 6, -68, 1.8, 1.8, id === 'megumi' ? '#b9a684' : clothes.light);
  }
  arm(c, [13, -74], elbow, hand, clothes, true);
  if (id === 'yuta') {
    const rad = p.arm * 0.025 + p.reach * 0.018 - 0.17;
    const sp: Point = [hand[0] + 64 * Math.cos(rad), hand[1] - 64 * Math.sin(rad)];
    line(c, [hand[0] - 5, hand[1] + 3], sp, INK, 6);
    line(c, [hand[0] + 3, hand[1]], sp, '#ebeeff', 2.4);
    line(c, [hand[0] - 2, hand[1] - 5], [hand[0] + 3, hand[1] + 4], '#d9b984', 2.5);
  }
  c.save();
  c.translate(2, -89);
  c.rotate(0.02 - p.roll * 0.36);
  face(c, id, clothes, casting);
  c.restore();

  if (casting) {
    const energy = skill === 'repulse' ? '#fb4670' : skill === 'beam' ? '#c6a0ff' : clothes.accent;
    const strength = 0.16 + Math.sin((Math.PI * frame) / ACTOR_MOTIONS[motion]) * 0.5;
    if (strength > 0) {
      glow(c, hand[0] + 4, hand[1], 26 + strength * 15, energy, strength);
      ring(c, hand[0] + 3, hand[1], 5 + strength * 10, 3 + strength * 8, energy, 1.6, -0.26);
      for (let i = 0; i < 5; i++) {
        const a = frame * 0.27 + (i / 5) * TAU;
        const px = hand[0] + Math.cos(a) * (11 + 7 * strength);
        const py = hand[1] + Math.sin(a) * (9 + 4 * strength);
        line(c, [px, py], [px + 4 * Math.cos(a), py + 4 * Math.sin(a)], energy, 1.6);
      }
    }
  }
  c.restore();
}

interface CreatureStyle {
  base: string;
  lit: string;
  shadow: string;
  eye: string;
  width: number;
  height: number;
}

const CREATURES = {
  crawler: { base: '#394572', lit: '#778bb4', shadow: '#212a48', eye: '#e4b5fa', width: 39, height: 52 },
  leaper: { base: '#5b656a', lit: '#8a9d89', shadow: '#33464d', eye: '#a8ff9f', width: 34, height: 65 },
  sentry: { base: '#3f3a66', lit: '#8273ab', shadow: '#232038', eye: '#f4ceff', width: 39, height: 72 },
  brute: { base: '#5c5361', lit: '#958493', shadow: '#3c354c', eye: '#f8c16f', width: 55, height: 85 },
  shade: { base: '#4c3b66', lit: '#8672ae', shadow: '#2b233f', eye: '#fface4', width: 39, height: 81 },
  calamity: { base: '#8c9ba7', lit: '#cbd5d7', shadow: '#526572', eye: '#f6b066', width: 59, height: 106 },
  hanami: { base: '#a3a99d', lit: '#edf0d6', shadow: '#687c75', eye: '#f8d7b2', width: 55, height: 113 },
} satisfies Record<Exclude<EnemyKind, 'mahito' | 'kenjaku' | 'sukuna'> | 'hanami', CreatureStyle>;

type CreatureId = keyof typeof CREATURES;

function creature(c: CanvasRenderingContext2D, id: CreatureId, motion: ActorMotion, frame: number, phase: 1 | 2): void {
  const spec = CREATURES[id];
  const ratio = frame / ACTOR_MOTIONS[motion];
  const gait = Math.sin(ratio * TAU);
  const walk = motion === 'walk' || motion === 'run';
  const striking = motion === 'strike';
  const ext = striking ? 22 * Math.sin(ratio * Math.PI) : motion === 'warn' ? -10 * ratio : 0;
  const sway = walk ? gait * 10 : motion === 'hurt' ? -8 : 0;
  const half = spec.width / 2;
  const tall = spec.height;
  c.save();
  if (motion === 'idle') c.translate(0, -0.9 * (1 + gait));
  if (motion === 'recover') c.translate(6 * (1 - ratio), 2 * (1 - ratio));
  if (motion === 'death' || motion === 'down') {
    c.translate(13 * ratio, -3);
    c.rotate(-1.25 * ratio);
    c.globalAlpha *= 1 - ratio * 0.86;
  }
  const dx = sway * 0.23;
  if (id === 'crawler') {
    for (const side of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const x = side * (25 + i * 7 + sway * 0.5);
        const y = -18 - i * 4;
        limb(c, [side * (16 - i * 2), -32], [x, y], 2.8, 2.4, spec.shadow, spec.lit);
        limb(c, [x, y], [x + side * (7 - i), -2], 2.5, 1.7, spec.base, spec.lit);
      }
  }
  for (const side of [-1, 1]) {
    const foot = side * half * 0.62 + sway * side;
    const height = walk ? -Math.max(0, gait * side * 6) : 0;
    limb(c, [side * half * 0.43, -tall * 0.33], [foot, height - 4], half * 0.22, 4.5, spec.shadow, spec.lit);
    polygon(
      c,
      [
        [foot - 5, height],
        [foot - 5, height - 6],
        [foot + 2, height - 7],
        [foot + 11, height - 2],
        [foot + 9, height],
      ],
      spec.base,
      INK,
    );
  }
  limb(c, [-half * 0.62 + dx, -tall * 0.75], [-half - 8, -tall * 0.37 + sway * 0.3], half * 0.33, 5.4, spec.shadow, spec.lit);
  const torso: Point[] = [
    [-half + dx, -tall * 0.74],
    [-half * 0.37 + dx, -tall * 0.91],
    [half * 0.56 + dx, -tall * 0.87],
    [half + dx, -tall * 0.67],
    [half * 0.59, -tall * 0.35],
    [5, -tall * 0.24],
    [-half * 0.63, -tall * 0.32],
  ];
  polygon(c, torso, spec.base, INK, 2.1);
  polygon(
    c,
    [
      [-half + dx, -tall * 0.74],
      [-half * 0.3, -tall * 0.71],
      [-5, -tall * 0.38],
      [-half * 0.63, -tall * 0.32],
    ],
    spec.shadow,
  );
  polygon(
    c,
    [
      [1, -tall * 0.82],
      [half * 0.69, -tall * 0.74],
      [half * 0.48, -tall * 0.52],
      [4, -tall * 0.62],
    ],
    spec.lit,
  );
  if (id === 'brute') {
    for (let i = 0; i < 4; i++) {
      polygon(
        c,
        [
          [-24 + i * 10, -tall * 0.81],
          [-27 + i * 10, -tall - 5 - (i % 2) * 9],
          [-13 + i * 10, -tall * 0.78],
        ],
        spec.lit,
        spec.shadow,
      );
    }
  } else if (id === 'shade') {
    polygon(
      c,
      [
        [-27, -tall * 0.7],
        [-13, -tall * 0.64],
        [-17, -tall * 0.28],
        [-21, -tall * 0.41],
        [-34, -7],
        [-29, -tall * 0.46],
        [-46, -tall * 0.18],
      ],
      spec.shadow,
      spec.base,
    );
  } else if (id === 'leaper') {
    polygon(
      c,
      [
        [-13, -tall + 1],
        [-20, -tall - 16],
        [-24, -tall - 23],
        [-10, -tall - 14],
        [-4, -tall],
      ],
      spec.lit,
      spec.shadow,
    );
    polygon(
      c,
      [
        [9, -tall],
        [22, -tall - 22],
        [21, -tall - 3],
        [16, -tall + 6],
      ],
      spec.lit,
      spec.shadow,
    );
  }
  if (id === 'hanami') {
    for (const side of [-1, 1]) {
      const sign = side;
      const tx = sign * 10 + 1;
      line(c, [tx, -tall + 14], [tx + sign * 9, -tall - 19], spec.shadow, 5.2);
      line(c, [tx + sign * 5, -tall - 4], [tx + sign * 19, -tall - 16], spec.lit, 2.1);
      line(c, [tx + sign * 6, -tall - 8], [tx + sign * 16, -tall - 25], '#f2e6bb', 1.8);
    }
  }
  polygon(
    c,
    [
      [-13 + dx, -tall + 9],
      [-11 + dx, -tall - 5],
      [2 + dx, -tall - 12],
      [15 + dx, -tall - 3],
      [18 + dx, -tall + 9],
      [7 + dx, -tall + 18],
      [-7 + dx, -tall + 16],
    ],
    spec.lit,
    INK,
    2,
  );
  if (id === 'hanami' || id === 'calamity') {
    polygon(
      c,
      [
        [-7 + dx, -tall - 1],
        [4 + dx, -tall + 1],
        [13 + dx, -tall - 2],
        [16 + dx, -tall + 5],
        [10 + dx, -tall + 8],
        [0 + dx, -tall + 5],
      ],
      spec.shadow,
      INK,
    );
    for (let i = 0; i < 3; i++) line(c, [i * 6 - 4, -tall + 19], [i * 6 - 2, -tall + 44], spec.shadow, 2);
  }
  oval(c, 6 + dx, -tall + 5, id === 'sentry' ? 7 : 3.2, 2.5, spec.eye);
  if (id !== 'sentry') oval(c, 13 + dx, -tall + 3, 1.8, 1.4, spec.eye);
  const forearm: Point = [half + 14 + ext * 0.4, -tall * 0.53 - ext * 0.8];
  const hand: Point = [half + 17 + ext, -tall * 0.34 - ext * 1.1];
  limb(c, [half * 0.58, -tall * 0.72], forearm, half * 0.32, 6.2, spec.base, spec.lit);
  limb(c, forearm, hand, 6.2, 4.3, spec.base, spec.lit);
  for (let i = 0; i < 3; i++) line(c, [hand[0] - 1, hand[1] + i * 1.8], [hand[0] + 8, hand[1] + 1.2 + i * 2.9], spec.lit, 1.9);
  if (phase === 2) {
    const aura = id === 'hanami' ? '#94ffae' : '#ff9379';
    glow(c, 8, -tall * 0.7, 46, aura, 0.28);
    ring(c, 8, -tall * 0.7, 24, 12, aura, 1.1, ratio - 0.7);
  }
  c.restore();
}

function summon(c: CanvasRenderingContext2D, id: SummonKind, frame: number): void {
  const stage = Math.sin(frame * 0.42);
  const shadow = '#17122e';
  const rim = id === 'rika' ? '#f6caed' : id === 'nue' ? '#bcb0ff' : '#b8a6f7';
  const rootY = -19 + stage * 3;
  switch (id) {
    case 'dogs':
    case 'dogs-white':
      polygon(
        c,
        [
          [-46, rootY + 2],
          [-35, rootY - 18],
          [-9, rootY - 19],
          [18, rootY - 12],
          [35, rootY - 26],
          [49, rootY - 28],
          [54, rootY - 15],
          [67, rootY - 10],
          [55, rootY - 2],
          [31, rootY],
          [13, rootY + 4],
          [-21, rootY + 8],
        ],
        '#2e2552',
        rim,
        1.7,
      );
      polygon(
        c,
        [
          [26, rootY - 17],
          [34, rootY - 37],
          [41, rootY - 22],
          [45, rootY - 38],
          [54, rootY - 17],
        ],
        shadow,
        rim,
      );
      for (const x of [-23, -9, 25, 38]) limb(c, [x, rootY + 1], [x + 5 + stage * 8, -3], 4, 2.3, shadow, rim);
      line(c, [52, rootY - 14], [58, rootY - 14], '#eeadfd', 2.5);
      break;
    case 'nue':
      polygon(
        c,
        [
          [-59, rootY - 22 - stage * 8],
          [-40, rootY - 51 - stage * 12],
          [-20, rootY - 63],
          [11, rootY - 44],
          [42, rootY - 63],
          [74, rootY - 43 - stage * 8],
          [80, rootY - 21],
          [47, rootY - 35],
          [21, rootY - 23],
          [8, rootY - 8],
          [-9, rootY - 14],
          [-26, rootY - 33],
        ],
        '#5e4f98',
        rim,
        1.7,
      );
      polygon(
        c,
        [
          [15, rootY - 44],
          [29, rootY - 54],
          [38, rootY - 47],
          [33, rootY - 36],
          [22, rootY - 31],
        ],
        '#eee3ff',
        INK,
      );
      line(c, [33, rootY - 44], [42, rootY - 40], '#ead594', 3);
      break;
    case 'serpent':
      for (let i = 0; i < 7; i++) oval(c, -43 + i * 14, rootY - 2 * i - 7 * Math.sin(i + stage), 16, 9, i % 2 === 0 ? '#bdb4ee' : '#a399d6', -0.17);
      polygon(
        c,
        [
          [38, rootY - 20],
          [48, rootY - 31],
          [64, rootY - 31],
          [72, rootY - 25],
          [68, rootY - 17],
          [51, rootY - 14],
        ],
        '#f3e1ff',
        '#4c4269',
      );
      line(c, [59, rootY - 23], [64, rootY - 24], '#af5a8d', 2.3);
      break;
    case 'toad':
      oval(c, -2, rootY - 5, 41, 23, '#42756c');
      oval(c, 20, rootY - 20, 27, 15, '#75a78b');
      oval(c, 26, rootY - 31, 9, 9, '#a1be8b');
      oval(c, 29, rootY - 31, 4, 4, '#172936');
      line(c, [44, rootY - 17], [59 + stage * 14, rootY - 17], '#e193ad', 4);
      break;
    case 'elephant':
      polygon(
        c,
        [
          [-53, -8],
          [-55, -50],
          [-43, -67],
          [0, -70],
          [25, -60],
          [31, -44],
          [18, -16],
          [18, -1],
          [7, 0],
          [5, -20],
          [-29, -17],
          [-30, -1],
          [-45, 0],
        ],
        '#a799d3',
        rim,
        2,
      );
      oval(c, 25, -47, 24, 20, '#cdbceb');
      line(c, [44, -45], [48 + stage * 3, -12], '#cdbceb', 13);
      polygon(
        c,
        [
          [40, -35],
          [58, -34],
          [44, -22],
        ],
        '#fff0f4',
        '#81739e',
      );
      oval(c, 34, -49, 2.6, 2.6, '#3e3352');
      break;
    case 'rabbits':
      for (let i = 0; i < 6; i++) {
        const x = i * 18 - 39;
        const y = rootY + 5 * Math.sin(i + frame * 0.34);
        oval(c, x, y, 11, 7, '#efe3f8');
        oval(c, x + 6, y - 7, 6, 6, '#f8edff');
        oval(c, x + 3, y - 15, 2, 7, '#dac9e5', -0.4);
        oval(c, x + 8, y - 16, 2, 8, '#f8edff', -0.25);
        oval(c, x + 9, y - 8, 1.4, 1.4, '#a25b8d');
      }
      break;
    case 'mahoraga':
      creature(c, 'calamity', 'strike', wrap(frame, ACTOR_MOTIONS.strike), 2);
      ring(c, 0, -139, 26, 11, '#ffd68d', 3, stage * 0.11);
      for (let i = 0; i < 8; i++) {
        const a = frame * 0.035 + (i * TAU) / 8;
        oval(c, Math.cos(a) * 29, -139 + Math.sin(a) * 12, 3, 3, '#fff0bc');
      }
      break;
    case 'spirit':
      creature(c, 'shade', 'strike', wrap(frame, ACTOR_MOTIONS.strike), 1);
      break;
    case 'rika':
      c.save();
      c.scale(1.26, 1.13);
      creature(c, 'brute', 'strike', wrap(frame, ACTOR_MOTIONS.strike), 2);
      c.restore();
      polygon(
        c,
        [
          [-16, -115],
          [-31, -95],
          [-18, -61],
          [-55, -41],
          [-21, -45],
          [3, -65],
          [20, -48],
          [49, -35],
          [30, -63],
          [29, -102],
          [13, -119],
        ],
        '#e6c7e5',
        '#4e3767',
      );
      polygon(
        c,
        [
          [1, -99],
          [24, -98],
          [25, -83],
          [15, -75],
          [1, -78],
          [-6, -86],
        ],
        '#513359',
        '#bd9bc2',
      );
      for (let i = 0; i < 6; i++)
        polygon(
          c,
          [
            [-1 + i * 4, -96],
            [1 + i * 4, -88],
            [3 + i * 4, -96],
          ],
          '#f9e4f5',
        );
      glow(c, 14, -105, 23, '#ffd8f5', 0.41);
      break;
  }
}

export interface ActorFrameOptions {
  x?: number;
  y?: number;
  scale?: number;
  facing?: Facing;
  phase?: 1 | 2;
  skill?: SkillKind;
}

function humanId(name: ActorId): name is HumanId {
  return HERO_IDS.some((hero) => hero === name) || name === 'mahito' || name === 'kenjaku' || name === 'sukuna';
}

function creatureId(name: ActorId): name is CreatureId {
  return Object.prototype.hasOwnProperty.call(CREATURES, name);
}

export function drawActorFrame(c: CanvasRenderingContext2D, actor: ActorId, motion: ActorMotion, frame: number, options: ActorFrameOptions = {}): void {
  const { x = ACTOR_ANCHOR.x, y = ACTOR_ANCHOR.y, scale = 1, facing = 1, phase = 1, skill } = options;
  const localFrame = motion === 'death' || motion === 'down' ? clamp(frame, 0, ACTOR_MOTIONS[motion] - 1) : wrap(frame, ACTOR_MOTIONS[motion]);
  c.save();
  c.translate(x, y);
  c.scale(scale * facing, scale);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  if (humanId(actor)) human(c, actor, motion, localFrame, phase, skill);
  else if (creatureId(actor)) creature(c, actor, motion, localFrame, phase);
  else {
    const progress = localFrame / ACTOR_MOTIONS[motion];
    const impulse = Math.sin(progress * Math.PI);
    if (motion === 'idle') c.translate(0, -2 * Math.sin(progress * TAU));
    else if (motion === 'run') c.translate(0, -5 * Math.abs(Math.sin(progress * TAU)));
    else if (motion === 'strike') c.translate(17 * impulse, -4 * impulse);
    else if (motion === 'death' || motion === 'down') {
      c.rotate(-0.28 * progress);
      c.globalAlpha *= 1 - progress * 0.86;
    }
    summon(c, actor, localFrame);
  }
  c.restore();
}

function platform(c: CanvasRenderingContext2D, part: Box, theme: Theme): void {
  const { x, y, w, h } = part;
  c.fillStyle = '#181928';
  c.fillRect(x, y, w, h);
  polygon(
    c,
    [
      [x, y],
      [x + 11, y - 6],
      [x + w + 9, y - 6],
      [x + w, y],
    ],
    theme.mid,
    theme.rim,
    1,
  );
  line(c, [x, y + h], [x + w, y + h], theme.far, 2);
  for (let corner = x + 27; corner < x + w - 6; corner += 43) line(c, [corner, y + 2], [corner - 3, y + h], theme.rim, 0.8);
}

function hingeGate(c: CanvasRenderingContext2D, x: number, open: boolean, frame: number, theme: Theme, room: number): void {
  const shine = open ? '#a3eff4' : '#cf87ff';
  const w = 53;
  c.save();
  c.translate(x, FLOOR);
  c.globalAlpha = 0.63;
  glow(c, -w / 2, -63, 91, shine, open ? 0.32 : 0.14);
  c.globalAlpha = 1;
  polygon(
    c,
    [
      [-w, 0],
      [-w, -120],
      [-w * 0.75, -147],
      [-w * 0.24, -147],
      [0, -120],
      [0, 0],
    ],
    '#171c32',
    theme.rim,
    2.3,
  );
  c.globalAlpha = open ? 0.77 : 0.36;
  polygon(
    c,
    [
      [-w + 5, -5],
      [-w + 5, -119],
      [-w * 0.75, -139],
      [-w * 0.24, -139],
      [-5, -119],
      [-5, -5],
    ],
    shine,
    '#faecff',
    1.8,
  );
  c.globalAlpha = 0.9;
  for (let i = 0; i < 4; i++) line(c, [-w + 6, -17 - i * 32], [-6, -27 - i * 32], open ? '#e2faff' : '#8870ca', 1.5);
  ring(c, -w / 2, -62, 16, 16, '#fff3fc', 1.4, frame * 0.01);
  polygon(
    c,
    [
      [-w / 2, -74],
      [-w / 2 + 9, -62],
      [-w / 2, -50],
      [-w / 2 - 9, -62],
    ],
    '#242a4d',
    '#f3daff',
  );
  c.fillStyle = '#fff0ff';
  c.textAlign = 'center';
  c.font = 'bold 12px system-ui,sans-serif';
  c.fillText(open ? (room > 0 ? '离开结界' : '继续 →') : '封锁', -w / 2, -157);
  c.restore();
}

function trail(c: CanvasRenderingContext2D, x: number, y: number, color: string, progress: number, seed: number, count: number): void {
  for (let i = 0; i < count; i++) {
    const a = ((i + noise(seed + i) * 0.6) / count) * TAU;
    const d = (20 + noise(seed * 3 + i) * 75) * progress;
    const point: Point = [x + Math.cos(a) * d, y + Math.sin(a) * d * 0.55];
    line(c, point, [point[0] + Math.cos(a) * 8, point[1] + Math.sin(a) * 6], color, 1.1);
  }
}

function effect(c: CanvasRenderingContext2D, fx: Effect, reduced: boolean): void {
  const progress = clamp(fx.progress, 0, 1);
  const { color, kind, w, h, facing } = fx;
  const x = fx.x + w / 2;
  const y = fx.y + h / 2;
  c.save();
  c.globalAlpha = kind === 'summon' ? Math.min(0.95, 0.78 + progress * 5, 0.15 + (1 - progress) * 8) : Math.max(0.04, (1 - progress) ** 0.62);
  let skillDrawn = false;
  if (kind !== 'summon' && (fx.skillId !== undefined || fx.summon !== undefined)) {
    c.save();
    skillDrawn = drawSkillEffect(c, fx, reduced);
    c.restore();
  }
  if (!skillDrawn)
    switch (kind) {
      case 'beam': {
        const depth = h * (0.27 + 0.73 * Math.sin(progress * Math.PI));
        const end = facing > 0 ? fx.x + w : fx.x;
        const start = facing > 0 ? fx.x : fx.x + w;
        const beam = c.createLinearGradient(fx.x, 0, fx.x + w, 0);
        beam.addColorStop(0, color);
        beam.addColorStop(0.55, '#f6ddff');
        beam.addColorStop(1, color);
        const upper = y - depth * 0.51;
        polygon(
          c,
          [
            [start, y - depth * 0.13],
            [mix(start, end, 0.22), upper],
            [end, y - depth * 0.37],
            [end, y + depth * 0.26],
            [mix(start, end, 0.22), y + depth * 0.51],
            [start, y + depth * 0.13],
          ],
          color,
        );
        c.strokeStyle = beam;
        c.lineWidth = depth * 0.16;
        c.beginPath();
        c.moveTo(start, y);
        c.lineTo(end, y);
        c.stroke();
        line(c, [start, y], [end, y], '#ffffff', Math.max(2, depth * 0.12));
        ring(c, start, y, 12 + 20 * progress, 25 + 19 * progress, '#ece1ff', 2.1, facing * 0.17);
        break;
      }
      case 'summon': {
        const base = fx.y + h * 0.9;
        drawSummonAura(c, fx, x, base, reduced);
        if (fx.summon !== undefined) {
          const animation = fx.summonAnimation;
          const drawn = drawCreatureSprite(
            c,
            fx.summon,
            animation?.motion ?? 'idle',
            animation?.age ?? 0,
            { x, y: fx.y + h, facing },
            reduced,
            animation === undefined
              ? undefined
              : {
                  ...(animation.style === undefined ? {} : { style: animation.style }),
                  ...(animation.progress === undefined ? {} : { progress: animation.progress }),
                  ...(animation.vanishing === undefined ? {} : { vanishing: animation.vanishing }),
                },
          );
          if (!drawn) drawActorFrame(c, fx.summon, 'strike', progress * 15, { x, y: base, scale: 0.9 + 0.2 * Math.sin(progress * Math.PI), facing });
        }
        break;
      }
      case 'orb':
      case 'pull': {
        const radius = Math.max(18, Math.min(w, h) * 0.48);
        glow(c, x, y, radius * 2, color, 0.76);
        oval(c, x, y, radius * 0.55, radius * 0.55, color);
        oval(c, x - radius * 0.12, y - radius * 0.15, radius * 0.22, radius * 0.2, '#f4feff');
        for (let i = 0; i < 3; i++) ring(c, x, y, radius * (1 + progress * 0.4), radius * (0.29 + i * 0.06), color, 1.9, progress * TAU + i * 1.6);
        break;
      }
      case 'guard': {
        glow(c, x, y, Math.max(40, w * 0.54), color, 0.31);
        ring(c, x, y, w * 0.45 + 7 * progress, h * 0.49, color, 2.2);
        ring(c, x, y, w * 0.41, h * 0.47, '#e4fbff', 1);
        break;
      }
      case 'burst':
      case 'gate':
      case 'heal':
      case 'speech': {
        const rx = Math.max(25, w * 0.51 * (0.35 + 0.65 * progress));
        const ry = Math.max(12, h * 0.48 * (0.39 + 0.61 * progress));
        glow(c, x, y, Math.max(rx * 1.12, 48), color, 0.48);
        ring(c, x, y, rx, ry, color, 3);
        ring(c, x, y, rx * 0.81, ry * 0.8, '#f9edff', 1.4, -0.21);
        if (!reduced) trail(c, x, y, color, progress, fx.id, 21);
        break;
      }
      case 'impact':
      case 'hurt': {
        drawContactImpact(c, fx, x, y, progress, reduced);
        break;
      }
    }
  if (fx.label !== undefined && progress < 0.48) {
    c.globalAlpha = Math.min(1, 2 - progress * 3.2);
    c.textAlign = 'center';
    c.font = '800 17px system-ui,sans-serif';
    c.strokeStyle = '#201331';
    c.lineWidth = 3.5;
    c.strokeText(fx.label, x, fx.y - 12);
    c.fillStyle = '#fff0ff';
    c.fillText(fx.label, x, fx.y - 12);
  }
  if (fx.amount !== undefined) {
    c.textAlign = 'center';
    c.font = '900 15px system-ui,sans-serif';
    c.strokeStyle = '#191324';
    c.lineWidth = 3;
    c.strokeText(String(fx.amount), x, y - progress * 28 - 13);
    c.fillStyle = kind === 'heal' ? '#beffbc' : '#fff1e8';
    c.fillText(String(fx.amount), x, y - progress * 28 - 13);
  }
  c.restore();
}

function timingFrame(frame: number, startup: number, active: number, recovery: number, motion: ActorMotion): number {
  const end = startup + active;
  const phase =
    frame <= startup
      ? (0.36 * (frame - 1)) / Math.max(1, startup)
      : frame <= end
        ? 0.36 + (0.36 * (frame - startup - 1)) / Math.max(1, active)
        : 0.72 + (0.27 * (frame - end - 1)) / Math.max(1, recovery);
  return clamp(phase, 0, 0.999) * ACTOR_MOTIONS[motion];
}

function drawRushInk(c: CanvasRenderingContext2D, x: number, y: number, facing: number, intensity: number, frame: number): void {
  c.save();
  c.translate(x, y);
  c.scale(facing, 1);
  for (let i = 0; i < 7; i++) {
    const seed = seed01(i * 7 + Math.floor(frame / 3));
    const start = -22 - seed * 32;
    const height = -14 - i * 10 - seed * 6;
    const reach = (30 + seed * 44) * intensity;
    c.globalAlpha = (0.49 + seed * 0.28) * intensity;
    shard(c, start, height, -reach, seed * 7 - 3, 0.15 + seed * 0.16, '#060712');
    if (i % 3 === 1) {
      c.globalAlpha *= 0.53;
      shard(c, start - 9, height - 2, -reach * 0.78, seed * 6 - 3, 0.08, '#bec8e7');
    }
  }
  c.restore();
}

function drawPlayer(c: CanvasRenderingContext2D, state: BattleState, heroSprites: HeroSprites, reducedMotion: boolean, knockoutElapsed?: number): void {
  const { player, frame, phase, config } = state;
  const { x, y, facing, pose } = player;
  // The battle simulation advances velocity in world units per tick.
  const speed = Math.abs(player.vx) * 60;
  const flying = player.movement?.kind === 'flyby' ? player.movement : undefined;
  let motion: ActorMotion;
  let artFrame = frame * 0.21;
  if (phase === 'lost') {
    motion = 'down';
    artFrame = ACTOR_MOTIONS.down - 1;
  } else if (flying !== undefined) {
    motion = 'blue-flight';
  } else if (player.movement?.kind === 'blue-hover' || player.movement?.kind === 'blue-land') {
    motion = player.movement.kind;
  } else if (pose !== null) {
    const comboIndex = 'combo' in pose && typeof pose.combo === 'number' ? pose.combo : 1;
    const domainAge = pose.skill?.id === 'gojo-domain' ? pose.frame - pose.startup : -1;
    if (domainAge >= GOJO_DOMAIN_BLITZ_START && domainAge < GOJO_DOMAIN_BLITZ_END) {
      const blitzMotions: readonly ActorMotion[] = ['combo1', 'combo2', 'combo3', 'skill2'];
      motion = blitzMotions[Math.floor((domainAge - GOJO_DOMAIN_BLITZ_START) / 12) % blitzMotions.length] ?? 'combo2';
      artFrame = ACTOR_MOTIONS[motion] * 0.52;
    } else {
      if (pose.action === 'attack') {
        if (config.heroId === 'yuta') {
          const yutaMotions: readonly ActorMotion[] = ['combo1', 'combo2', 'skill2', 'skill1', 'combo3'];
          motion = yutaMotions[(comboIndex - 1) % yutaMotions.length] ?? 'combo1';
        } else {
          motion = comboIndex >= 3 ? 'combo3' : comboIndex === 2 ? 'combo2' : 'combo1';
        }
      } else if (config.heroId === 'geto' && pose.skill?.id === 'geto-playful-cloud') {
        const total = Math.max(1, pose.startup + pose.active + pose.recovery);
        const phase = pose.frame / total;
        motion = phase < 0.34 ? 'combo1' : phase < 0.68 ? 'combo2' : 'combo3';
      } else {
        motion = pose.action;
      }
      artFrame = timingFrame(pose.frame, pose.startup, pose.active, pose.recovery, motion);
    }
  } else if (player.invulnerable > 18) {
    motion = 'hurt';
    artFrame = clamp(((42 - player.invulnerable) / 24) * ACTOR_MOTIONS.hurt, 0, ACTOR_MOTIONS.hurt - 1);
  } else if (!player.grounded) {
    motion = 'jump';
    artFrame = clamp(((player.vy + 15) * (ACTOR_MOTIONS.jump - 1)) / 30, 0, ACTOR_MOTIONS.jump - 1);
  } else if (speed > 15) {
    motion = config.heroId === 'gojo' || speed <= 160 ? 'walk' : 'run';
    artFrame = frame * (motion === 'run' ? 0.41 : 0.24);
  } else if (player.guard > 0 || state.effects.some((fx) => fx.kind === 'guard' && fx.progress < 0.33)) {
    motion = 'guard';
  } else {
    motion = 'idle';
  }
  oval(c, x, FLOOR + 3, player.grounded ? 30 : 22, player.grounded ? 7 : 4.5, '#0e1427a8');
  // Subtle kinetic footstep dust puffs while walking/sprinting on the floor!
  if (!reducedMotion && player.grounded && speed > 65 && pose === null) {
    const stepPhase = (frame * 0.22) % 1;
    const dir = player.vx !== 0 ? Math.sign(player.vx) : facing;
    c.save();
    c.globalAlpha = (1 - stepPhase) * 0.36;
    oval(c, x - dir * (14 + stepPhase * 22), FLOOR - 2 - stepPhase * 8, 8 + stepPhase * 10, 3.5 + stepPhase * 3, '#c8d4f0');
    c.restore();
  }
  const props: ActorFrameOptions = { x, y, facing, scale: 0.96 };
  if (pose?.skill !== undefined) props.skill = pose.skill.kind;
  const moving = player.movement;
  const releaseAge = pose === null ? 0 : pose.frame - pose.startup;
  const lunge = releaseAge > 0 && releaseAge <= 8 && (pose?.action === 'attack' || pose?.skill?.kind === 'dash' || pose?.skill?.id === 'gojo-red');
  const techniqueStep = moving?.kind === 'backhop';
  const direction = moving?.kind === 'backhop' ? -facing : lunge || player.vx === 0 ? facing : Math.sign(player.vx);
  if (flying !== undefined && flying.frame >= 1) {
    drawBlueWarpTrail(c, flying.fromX, flying.fromY, x, y, facing, flying.frame / Math.max(1, flying.duration), frame, reducedMotion);
    if (!reducedMotion) {
      const dx = x - flying.fromX;
      const dy = y - flying.fromY;
      for (const [frac, opacity] of [
        [0.52, 0.16],
        [0.24, 0.34],
      ] as const) {
        c.save();
        c.translate(-dx * frac, -dy * frac);
        c.globalAlpha *= opacity;
        heroSprites.draw(c, state, 'blue-flight', 0.85, reducedMotion);
        c.restore();
      }
    }
  }
  if (!reducedMotion && phase === 'fight' && (techniqueStep || lunge || (config.heroId !== 'gojo' && speed > 240))) {
    const drive = techniqueStep ? 1 - (moving.frame / moving.duration) * 0.79 : lunge ? 1 - ((releaseAge - 1) / 8) * 0.85 : 0.35;
    if (techniqueStep || lunge) drawRushInk(c, x, y, direction, drive, frame);
    for (const [distance, opacity] of [
      [44, 0.11],
      [24, 0.26],
    ] as const) {
      c.save();
      c.globalAlpha *= opacity * drive;
      c.translate(-distance * direction * (0.6 + drive * 0.4), moving?.kind === 'backhop' ? 5 : 1);
      if (!heroSprites.draw(c, state, motion, 0.85, reducedMotion, knockoutElapsed)) drawActorFrame(c, config.heroId, motion, artFrame, props);
      c.restore();
    }
  }
  c.save();
  if (flying !== undefined && !reducedMotion) {
    const tilt = facing * Math.sin((Math.PI * 2 * flying.frame) / flying.duration) * 0.067;
    c.translate(x, y - 46);
    c.rotate(tilt);
    c.translate(-x, 46 - y);
  }
  if (moving?.kind === 'crouch') {
    const bend = crouchBend(player);
    c.translate(x, y);
    c.scale(1 + bend * 0.28, 1 - bend);
    c.translate(-x, -y);
  }
  if (!heroSprites.draw(c, state, motion, 0.85, reducedMotion, knockoutElapsed)) {
    const fallback = motion === 'blue-flight' ? 'jump' : motion === 'blue-hover' || motion === 'blue-land' ? 'skill1' : motion;
    drawActorFrame(c, config.heroId, fallback, artFrame, props);
  }
  c.restore();
  if (player.guard > 0) {
    glow(c, x, y - 43, 52, '#5cbdf4', 0.33);
    ring(c, x, y - 46, 35, 48, '#86e5ff', 1.7, -Math.sin(frame * 0.038) * 0.24);
  }
}

function enemyMotion(enemy: Enemy, velocityScale = 1): CreatureSpriteMotion {
  if (enemy.hp <= 0) return 'death';
  if (enemy.knockdown !== undefined) return 'hurt';
  switch (enemy.pose) {
    case 'move': {
      const speed = Math.abs(enemy.vx) * velocityScale;
      if (speed > 115) return 'run';
      return speed > 4 ? 'walk' : 'idle';
    }
    case 'warn':
      return 'warn';
    case 'hit':
      return 'strike';
    case 'recover':
      return 'recover';
    case 'hurt':
      return 'hurt';
  }
}

function paintKnockedEnemy(c: CanvasRenderingContext2D, unit: Enemy, reducedMotion: boolean): void {
  const { x, y, facing, phase, kind, knockdown } = unit;
  if (knockdown === undefined) return;
  const appearance = unit.appearance ?? kind;
  const boss = isBossSprite(kind);
  const size = isBossSprite(appearance) && !boss ? 0.7 : 1;
  if (drawKnockdownSprite(c, appearance, knockdown, { x, y, facing, size })) return;

  // Old atlases remain available when a pose texture is still loading.
  const { phase: fallPhase, progress, direction } = knockdown;
  const rise = fallPhase === 'rise';
  const cell = rise ? (progress < 0.35 ? 'brace' : progress < 0.9 ? 'recover' : 'idle') : 'hurt';
  c.save();
  if (rise) {
    if (cell === 'recover') {
      const stand = clamp((progress - 0.35) / 0.55, 0, 1);
      c.translate(x, y);
      c.scale(1 + 0.06 * (1 - stand), 0.74 + 0.26 * stand);
      c.translate(-x, -y);
    }
  } else {
    const lean = fallPhase === 'airborne' ? 0.48 + 1.09 * Math.min(1, progress / 0.58) : 1.57;
    const pivot = CURSES[kind].height * 0.44;
    c.translate(x, y - pivot + pivot * Math.min(0.78, lean * 0.5));
    c.rotate(direction * lean);
    c.translate(-x, pivot - y);
  }
  const drawn = isBossSprite(appearance)
    ? drawBossSprite(c, appearance, cell, 0, { x, y, facing, phase, size }, reducedMotion)
    : drawCreatureSprite(c, kind, cell === 'brace' ? 'warn' : cell, 0, { x, y, facing }, true, { progress: 0.5 });
  if (!drawn)
    drawActorFrame(c, appearance, rise && cell === 'idle' ? 'idle' : rise ? 'recover' : 'hurt', 2, { x, y, facing, phase, scale: boss ? 1.19 : 0.82 });
  c.restore();
}

function enemy(
  c: CanvasRenderingContext2D,
  unit: Enemy,
  frame: number,
  reducedMotion: boolean,
  flash: ActorFlash,
  amount: number,
  heavyFlash: boolean,
  deform: readonly [number, number],
  gaits: BossGaits,
  mobileLite = false,
): void {
  const { x, y, facing, kind, phase } = unit;
  const boss = isBossSprite(kind);
  const appearance = unit.appearance ?? kind;
  const usesBossArt = isBossSprite(appearance);
  const motion = enemyMotion(unit);
  const af = motion === 'walk' || motion === 'run' || motion === 'idle' ? frame * 0.27 + unit.id : clamp(unit.timer * 0.55, 0, ACTOR_MOTIONS[motion] - 0.05);
  const width = boss ? 62 : 32;
  oval(c, x, FLOOR + 3, width / 2, 5, '#0c1121b8');
  // Enemy velocity is in world pixels per tick.
  const spriteMotion = enemyMotion(unit, 60);
  const guarding = (unit.guard ?? 0) > 0;
  const bossMotion = guarding ? 'brace' : spriteMotion;
  const fall = unit.knockdown;
  const spriteFrame = spriteMotion === 'death' ? 0 : frame + unit.id * 3;
  const progress = unit.attackProgress;
  const gait = fall === undefined && usesBossArt ? gaits.sample(appearance, unit, frame) : undefined;
  const sprite = (target: CanvasRenderingContext2D) =>
    usesBossArt
      ? drawBossSprite(
          target,
          appearance,
          bossMotion,
          spriteFrame,
          { x, y, facing, phase, size: boss ? 1 : 0.7, ...(gait === undefined ? {} : { gait }) },
          reducedMotion,
        )
      : drawCreatureSprite(target, kind, spriteMotion, spriteFrame, { x, y, facing }, reducedMotion, progress === undefined ? {} : { progress });
  const [sx, sy] = deform;
  const paint = (target: CanvasRenderingContext2D) => {
    target.save();
    if (fall === undefined && (sx !== 1 || sy !== 1)) {
      target.translate(x, y);
      target.scale(sx, sy);
      target.translate(-x, -y);
    }
    if (fall !== undefined) paintKnockedEnemy(target, unit, reducedMotion);
    else if (!sprite(target)) drawActorFrame(target, appearance, motion, af, { x, y, facing, phase, scale: boss ? 1.19 : 0.82 });
    target.restore();
  };
  if (!reducedMotion && unit.blinkFrom !== undefined) {
    const fade = 1 - unit.blinkFrom.age / 14;
    if (fade > 0.04) {
      const ghosts = mobileLite
        ? ([[0.25, 0.28]] as const)
        : ([
            [0, 0.36],
            [0.45, 0.22],
          ] as const);
      for (const [lerp, opacity] of ghosts) {
        c.save();
        c.translate((unit.blinkFrom.x - x) * (1 - lerp), 0);
        c.globalAlpha *= fade * opacity;
        paint(c);
        c.restore();
      }
    }
  }
  if (!reducedMotion && !mobileLite && fall === undefined && (unit.dashFrames ?? 0) > 0 && Math.abs(unit.vx) > 6) {
    const dir = Math.sign(unit.vx);
    for (const [offset, opacity] of [
      [-18, 0.28],
      [-36, 0.14],
    ] as const) {
      c.save();
      c.translate(dir * offset, 0);
      c.globalAlpha *= opacity;
      paint(c);
      c.restore();
    }
  }
  if (!reducedMotion && !mobileLite && fall?.phase === 'airborne' && Math.abs(unit.vx) > 1.2) {
    for (const [delay, opacity] of [
      [5, 0.15],
      [2.5, 0.28],
    ] as const) {
      c.save();
      c.translate(-delay * unit.vx, -delay * unit.vy);
      c.globalAlpha *= opacity * (1 - fall.progress * 0.55);
      paint(c);
      c.restore();
    }
  }
  paint(c);
  if (guarding && unit.hp > 0) {
    const sx0 = x + facing * 34;
    const sy0 = y - 78;
    const accent = CURSES[kind].color;
    if (!mobileLite) glow(c, sx0, sy0, 58, accent, 0.36);
    c.save();
    c.translate(sx0, sy0);
    c.scale(facing, 1);
    c.strokeStyle = accent;
    c.lineWidth = 4.2;
    c.beginPath();
    c.ellipse(0, 0, 18, 46, 0, -1.32, 1.32);
    c.stroke();
    c.strokeStyle = '#ffffff';
    c.lineWidth = 1.6;
    c.beginPath();
    c.ellipse(2, 0, 17, 42, 0, -1.15, 1.15);
    c.stroke();
    c.restore();
  }
  // Hit-flash is mutually exclusive with death state (hp > 0).
  if (unit.hp > 0 && amount > 0) flash.draw(c, x, y, amount, paint, heavyFlash, mobileLite);
  if (!boss && unit.hp < unit.maxHp && unit.hp > 0) {
    const healthY = y - Math.max(82, CURSES[kind].height * 1.18 + 14);
    c.fillStyle = '#14152a';
    c.fillRect(x - width / 2 - 1, healthY, width + 2, 4);
    c.fillStyle = '#ed7e9b';
    c.fillRect(x - width / 2, healthY + 1, (width * unit.hp) / unit.maxHp, 2);
  }
}

export class Renderer {
  private readonly heroSprites = new HeroSprites();
  private readonly cinematics = new UltimateCinematics();
  private readonly actorFlash = new ActorFlash();
  private readonly gaits = new BossGaits();
  private readonly warmedBosses = new Set<EnemyKind>();
  private cache: HTMLCanvasElement | null = null;
  private cacheKey = '';
  private encounter = '';
  private nearby = new Map<number, Enemy>();
  private fallen: { started: number; actor: Enemy }[] = [];

  async preloadHero(
    heroId: HeroId,
    loadout: readonly Skill[] = HEROES[heroId].skills,
    stageId?: StageId,
    endless = false,
    duelBoss?: EnemyKind,
  ): Promise<void> {
    const basicMobs: EnemyKind[] = ['crawler', 'leaper', 'sentry', 'brute', 'shade'];
    const enemies: EnemyKind[] =
      stageId === undefined
        ? (Object.keys(CURSES) as EnemyKind[])
        : endless
          ? basicMobs
          : duelBoss !== undefined
            ? [duelBoss, 'crawler', 'brute', 'shade']
            : STAGES[stageId].waves.flat();
    // The Culling Game boss can also call a crawler outside the stage's normal waves.
    if (stageId === 'culling' && !enemies.includes('crawler')) enemies.push('crawler');
    const summons = loadout.flatMap<SummonKind>(({ id, summon }) => {
      if (id === 'megumi-combination') return ['dogs', 'dogs-white', 'nue'];
      if (summon === 'dogs') return ['dogs', 'dogs-white'];
      return summon === undefined ? [] : [summon];
    });
    if (heroId === 'yuta' && !summons.includes('rika')) summons.push('rika');
    // In endless mode, load bosses lazily when their wave arrives instead of decoding all 5 boss atlases (~75 MB RGBA) upfront.
    const bossList: EnemyKind[] = stageId === undefined ? enemies : endless ? [] : duelBoss !== undefined ? [duelBoss] : [STAGES[stageId].boss];
    const entranceBosses = bossList.filter((kind): kind is Extract<EnemyKind, 'sukuna' | 'mahito' | 'hanami' | 'kenjaku' | 'calamity'> => isBossSprite(kind));
    for (const boss of entranceBosses) this.warmedBosses.add(boss);
    await Promise.all([
      this.heroSprites.preload(heroId),
      preloadEntrancePortraits(heroId, entranceBosses),
      preloadUltimatePlate(heroId),
      preloadSkillTextures(loadout),
      preloadCreatureSprites([...enemies, ...summons]),
      bossList.length > 0 ? preloadBossSprites(bossList) : undefined,
      preloadKnockdownSprites(stageId === undefined ? enemies : [...enemies, ...bossList]),
      stageId === undefined ? undefined : preloadStageBackdrop(stageId),
      stageId === undefined ? preloadStageBackdrop('shrine') : undefined,
    ]);
  }

  private warmActiveBosses(state: BattleState): void {
    const candidates: EnemyKind[] = [];
    if (state.endless?.boss !== undefined && state.endless.boss !== null) candidates.push(state.endless.boss);
    for (const unit of state.enemies) {
      if (isBossSprite(unit.kind)) candidates.push(unit.kind);
      if (unit.appearance !== undefined && isBossSprite(unit.appearance)) candidates.push(unit.appearance);
    }
    for (const kind of candidates) {
      if (!isBossSprite(kind) || this.warmedBosses.has(kind)) continue;
      this.warmedBosses.add(kind);
      void preloadBossSprites([kind]);
      void preloadEntrancePortraits(state.config.heroId, [kind]);
      void preloadKnockdownSprites([kind]);
      if (kind === 'sukuna') void preloadStageBackdrop('shrine');
    }
  }

  get knockoutDuration(): number {
    return this.heroSprites.knockoutDuration;
  }

  draw(c: CanvasRenderingContext2D, state: BattleState, reducedMotion = false, knockoutElapsed?: number, feedback?: CombatFeedback, vfxLite = false): void {
    this.actorFlash.beginFrame();
    this.warmActiveBosses(state);
    const lite = reducedMotion || vfxLite;
    const stage = state.config.stageId;
    const theme = THEMES[stage];
    const camera = state.cameraX;
    const cacheCamera = Math.round(camera / 6) * 6;
    const key = `${stage}:${String(cacheCamera)}`;
    const pose = state.player.pose;
    this.cinematics.sample(state);
    const push = reducedMotion ? undefined : this.cinematics.cameraPush(state.frame);
    const [shakeX, shakeY, shakeRoll] = reducedMotion ? ([0, 0, 0] as const) : (feedback?.shake ?? ([0, 0, 0] as const));
    const compression =
      pose?.action === 'skill4' && pose.skill?.id !== 'gojo-domain'
        ? Math.sin(Math.PI * clamp(pose.frame / Math.max(1, pose.startup + pose.active + pose.recovery), 0, 1)) * 0.065
        : 0;
    const edgePadding = Math.max(Math.abs(shakeX) / 240, Math.abs(shakeY) / 175, Math.abs(shakeRoll) * 1.6);
    const zoom = reducedMotion ? 1 : 1 + Math.max(edgePadding, push?.amount ?? compression);
    const focus = clamp((push?.x ?? state.player.x) - camera, 240, 720);
    c.save();
    // Additive trauma camera shake + roll (<= 2 deg) around viewport center — never accumulated!
    c.translate(W / 2 + shakeX, H / 2 + shakeY);
    if (shakeRoll !== 0) c.rotate(shakeRoll);
    c.translate(-W / 2, -H / 2);
    if (zoom > 1) {
      c.translate(focus, 365);
      c.scale(zoom, zoom);
      c.translate(-focus, -365);
    }
    let painted = drawStageBackdrop(c, stage, camera, W, H, reducedMotion);
    const loadedBackdrop = painted;
    if (!painted && typeof document !== 'undefined') {
      const cache = this.cache ?? document.createElement('canvas');
      if (this.cache === null) {
        cache.width = W;
        cache.height = H;
        this.cache = cache;
      }
      if (key !== this.cacheKey) {
        const back = cache.getContext('2d');
        if (back !== null) {
          for (const layer of SCENE_LAYERS) if (layer !== 'foreground') drawSceneLayer(back, stage, layer, cacheCamera, 0, lite);
          this.cacheKey = key;
        }
      }
      if (key === this.cacheKey) {
        c.drawImage(cache, 0, 0);
        painted = true;
      }
    }
    if (!painted) for (const layer of SCENE_LAYERS) if (layer !== 'foreground') drawSceneLayer(c, stage, layer, camera, 0, lite);
    this.cinematics.draw(c, state.frame, camera, W, H, reducedMotion);
    if (loadedBackdrop) terrain(c, theme, camera, true, lite);
    c.save();
    c.translate(-camera, 0);
    drawSkillBackdrop(c, state.effects, camera, W, H, lite);
    drawBossDomainBackdrop(c, state.hazards, lite);
    const hidePlatforms = state.effects.some(
      (fx) => (fx.skillId === 'gojo-domain' || fx.skillId === 'yuta-domain') && fx.progress > 0.04 && fx.progress < 0.84,
    );
    if (!hidePlatforms) for (const ledge of state.platforms) platform(c, ledge, theme);
    if (state.endless === undefined && state.config.mode !== 'duel')
      hingeGate(c, state.gateX, state.phase === 'gate' || state.phase === 'won', state.frame, theme, state.room);
    for (const area of state.hazards) drawEnemyHazard(c, area, lite);
    this.drawFallen(c, state, reducedMotion);
    for (const unit of state.enemies) {
      drawEnemyAura(c, unit, state.frame, lite);
      enemy(
        c,
        unit,
        state.frame,
        reducedMotion,
        this.actorFlash,
        feedback?.flash(unit.id) ?? 0,
        feedback?.flashHeavy(unit.id) ?? false,
        feedback?.deform(unit.id) ?? [1, 1],
        this.gaits,
        vfxLite,
      );
    }
    drawSkillWindup(c, state.player, lite);
    const [psx, psy] = feedback?.deform(-1) ?? [1, 1];
    c.save();
    if (psx !== 1 || psy !== 1) {
      c.translate(state.player.x, state.player.y);
      c.scale(psx, psy);
      c.translate(-state.player.x, -state.player.y);
    }
    drawPlayer(c, state, this.heroSprites, reducedMotion, knockoutElapsed);
    c.restore();
    drawLimitlessPalm(c, state.player, lite);
    // Player hit-flash is mutually exclusive with death and late invulnerability blinking.
    const playerFlash = feedback?.flash(-1) ?? 0;
    if (playerFlash > 0 && state.player.hp > 0 && state.player.invulnerable >= 34) {
      this.actorFlash.draw(
        c,
        state.player.x,
        state.player.y,
        playerFlash * 0.85,
        (target) => {
          this.heroSprites.draw(target, state, 'hurt', 0.85, reducedMotion);
        },
        feedback?.flashHeavy(-1) ?? false,
        vfxLite,
      );
    }
    for (const fx of state.effects) {
      if (feedback !== undefined && fx.amount !== undefined && (fx.kind === 'impact' || fx.kind === 'hurt')) continue;
      effect(c, fx, lite);
    }
    feedback?.draw(c, state.enemies, vfxLite);
    c.restore();
    if (!reducedMotion) drawSceneLayer(c, stage, 'foreground', camera, state.frame, lite);
    c.restore();
    drawLimitlessScreenOverlay(c, state, camera, W, H, lite);
    drawHeroScreenOverlay(c, state, camera, W, H, lite);
    drawBossTaunt(c, state, camera, W, reducedMotion);
    drawBossCutin(c, state, reducedMotion);
    drawEntranceCutin(c, state, W, reducedMotion);
  }

  private drawFallen(c: CanvasRenderingContext2D, state: BattleState, reducedMotion: boolean): void {
    const encounter = `${state.config.stageId}:${String(state.room)}`;
    if (encounter !== this.encounter) {
      this.encounter = encounter;
      this.gaits.reset();
      this.nearby.clear();
      this.fallen = [];
    }
    const live = new Map(state.enemies.map((actor) => [actor.id, actor]));
    const swept = state.knockedOut ?? [];
    for (const { actor, age } of swept) {
      c.save();
      c.globalAlpha *= 1 - clamp((age - 26) / 17, 0, 1);
      paintKnockedEnemy(c, actor, reducedMotion);
      c.restore();
    }
    for (const [id, actor] of this.nearby) {
      if (live.has(id) || swept.some((entry) => entry.actor.id === id)) continue;
      this.fallen.push({ started: state.frame, actor });
    }
    this.nearby = live;
    this.fallen = this.fallen.filter(({ started }) => state.frame - started < 28);
    for (const { actor, started } of this.fallen) {
      const { x, y, facing, phase, kind } = actor;
      const boss = isBossSprite(kind);
      const appearance = actor.appearance ?? kind;
      const age = state.frame - started;
      const drawn = isBossSprite(appearance)
        ? drawBossSprite(c, appearance, 'death', age, { x, y, facing, phase, size: boss ? 1 : 0.7 }, reducedMotion)
        : drawCreatureSprite(c, kind, 'death', age, { x, y, facing }, reducedMotion);
      if (!drawn) drawActorFrame(c, appearance, 'death', (age / 28) * ACTOR_MOTIONS.death, { x, y, facing, phase, scale: boss ? 1.19 : 0.82 });
    }
  }
}
