import type { EnemyKind, Facing, SummonKind } from './types';
import { easeOut, unit } from './technique-brush';

export type CreatureSpriteMotion = 'idle' | 'walk' | 'run' | 'warn' | 'strike' | 'recover' | 'hurt' | 'death';
type CreatureId = EnemyKind | SummonKind;

interface SpriteFrame {
  x: number;
  y: number;
  w: number;
  h: number;
  anchorX: number;
  anchorY: number;
}

interface CreatureAtlas {
  file: string;
  scale: number;
  frames: readonly SpriteFrame[];
}

interface CreatureManifest {
  version: 1;
  actors: Partial<Record<CreatureId, CreatureAtlas>>;
}

interface CreaturePosition {
  x: number;
  y: number;
  facing: Facing;
}

interface CreaturePose {
  progress?: number;
  style?: 0 | 1 | 2 | 3;
  vanishing?: number;
}

interface CreatureWeight {
  lean: number;
  lift: number;
  squash: number;
  fall: number;
  fallLift: number;
}

const weights: Partial<Record<CreatureId, CreatureWeight>> = {
  crawler: { lean: 0.22, lift: 0, squash: 0.18, fall: 0.61, fallLift: 5 },
  leaper: { lean: 0.44, lift: 5, squash: 0.11, fall: 1.13, fallLift: 16 },
  sentry: { lean: 0.27, lift: 2, squash: 0.1, fall: 0.85, fallLift: 9 },
  brute: { lean: 0.15, lift: 0, squash: 0.22, fall: 0.91, fallLift: 13 },
  shade: { lean: 0.39, lift: 4, squash: 0.15, fall: 1.24, fallLift: 17 },
};

const manifests = import.meta.glob<CreatureManifest>('@/assets/creature-sprites/manifest.json', { eager: true, import: 'default' });
const manifest = Object.values(manifests)[0];
const images = import.meta.glob<string>('@/assets/creature-sprites/*.webp', { eager: true, import: 'default', query: '?url' });
const urls = new Map(Object.entries(images).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1), url]));
const pending = new Map<CreatureId, Promise<void>>();
const textures = new Map<CreatureId, HTMLImageElement>();

function atlasFor(id: CreatureId): CreatureAtlas | undefined {
  return manifest?.version === 1 ? manifest.actors[id] : undefined;
}

function preloadCreature(id: CreatureId): Promise<void> {
  const existing = pending.get(id);
  if (existing !== undefined) return existing;

  const atlas = atlasFor(id);
  const url = atlas === undefined ? undefined : urls.get(atlas.file);
  if (url === undefined || typeof Image === 'undefined') return Promise.resolve();

  const image = new Image();
  image.decoding = 'async';
  const task = new Promise<void>((resolve) => {
    image.onload = () => {
      resolve();
    };
    image.onerror = () => {
      resolve();
    };
    image.src = url;
  }).then(async () => {
    if (image.naturalWidth <= 0) {
      pending.delete(id);
      return;
    }
    if (typeof image.decode === 'function') await image.decode().catch(() => undefined);
    textures.set(id, image);
  });
  pending.set(id, task);
  return task;
}

export async function preloadCreatureSprites(ids: Iterable<CreatureId>): Promise<void> {
  await Promise.all(Array.from(new Set(ids), preloadCreature));
}

const DOG_RUN_CYCLE_12 = [2, 3, 4, 2] as const;
const DOG_RUN_CYCLE_16 = [2, 3, 4, 5] as const;

function frameIndex(id: CreatureId, motion: CreatureSpriteMotion, age: number, progress: number | undefined, style: 0 | 1 | 2 | 3, frameCount: number): number {
  if (id === 'rika' && frameCount >= 12) {
    const p = progress ?? 0.5;
    switch (motion) {
      case 'idle':
        return Math.floor(age / 12) % 2;
      case 'walk':
      case 'run':
        return 2 + (Math.floor(age / 7) % 2);
      case 'warn':
        return style === 2 ? 8 : 4;
      case 'strike':
        if (style === 2) return p < 0.25 ? 8 : p < 0.58 ? 9 : 10;
        if (style === 1) return p < 0.34 ? 5 : 7;
        return p < 0.3 ? 4 : p < 0.62 ? 5 : 6;
      case 'recover':
        if (p >= 0.55) return 0;
        return style === 2 ? 11 : style === 1 ? 7 : 6;
      case 'hurt':
      case 'death':
        return 11;
    }
  }
  if (frameCount >= 16) {
    const p = progress ?? 0.5;
    switch (motion) {
      case 'idle':
        return Math.floor(age / 16) % 2;
      case 'walk':
      case 'run':
        return DOG_RUN_CYCLE_16[Math.floor(age / 6) % DOG_RUN_CYCLE_16.length] ?? 2;
      case 'warn':
        return style === 0 ? 6 : style === 1 ? 9 : style === 2 ? 11 : 13;
      case 'strike':
        if (style === 0) return p < 0.46 ? 7 : 8;
        if (style === 1) return p < 0.4 ? 9 : 10;
        if (style === 2) return p < 0.32 ? 11 : 12;
        return p < 0.48 ? 14 : 15;
      case 'recover':
        if (p >= 0.65) return 0;
        return style === 0 ? 8 : style === 3 ? 15 : 5;
      case 'hurt':
      case 'death':
        return 5;
    }
  }
  if (frameCount >= 12) {
    const s = style % 3;
    const p = progress ?? 0.5;
    switch (motion) {
      case 'idle':
        return id === 'nue' ? Math.floor(age / 7) % 4 : Math.floor(age / 16) % 2;
      case 'walk':
      case 'run':
        if (id === 'nue') return Math.floor(age / 6) % 4;
        return DOG_RUN_CYCLE_12[Math.floor(age / 6) % DOG_RUN_CYCLE_12.length] ?? 2;
      case 'warn':
        return s === 0 ? 6 : s === 1 ? 8 : 10;
      case 'strike':
        if (p < 0.24) return s === 0 ? 6 : s === 1 ? 8 : 10;
        return s === 0 ? 7 : s === 1 ? 9 : 11;
      case 'recover':
        if (progress !== undefined && progress >= 0.65) return 0;
        return 5;
      case 'hurt':
      case 'death':
        return 5;
    }
  }
  switch (motion) {
    case 'walk':
    case 'run':
      return 1 + (Math.floor(age / (motion === 'run' ? 5 : 7)) % 2);
    case 'warn':
      return 3;
    case 'strike':
      return 4;
    case 'recover':
      if (progress !== undefined && progress >= 0.63) return 0;
      return 5;
    case 'hurt':
    case 'death':
      return 5;
    case 'idle':
      return 0;
  }
}

function poseCreature(context: CanvasRenderingContext2D, weight: CreatureWeight, motion: CreatureSpriteMotion, t: number, reduced: boolean): void {
  if (motion === 'death') {
    const fall = easeOut(t * 1.44);
    if (!reduced) {
      context.translate(-11 * fall, -weight.fallLift * fall);
      context.rotate(-weight.fall * fall);
    }
    context.globalAlpha *= 1 - unit((t - 0.54) / 0.46);
  } else if (motion === 'hurt' && !reduced) {
    const snap = (1 - t) ** 2;
    const rebound = Math.sin(t * Math.PI * 1.84) * (1 - t) * 0.12;
    const squash = weight.squash * snap - rebound;
    context.translate(-8 * snap, -weight.lift * Math.sin(t * Math.PI));
    context.rotate(-weight.lean * snap);
    context.scale(1 + squash, 1 - squash);
  } else if (motion === 'recover' && !reduced) {
    const returnToGuard = 1 - easeOut(t);
    context.rotate(weight.lean * 0.25 * returnToGuard);
    context.scale(1 + weight.squash * 0.35 * returnToGuard, 1 - weight.squash * 0.35 * returnToGuard);
  }
}

export function drawCreatureSprite(
  context: CanvasRenderingContext2D,
  id: CreatureId,
  motion: CreatureSpriteMotion,
  age: number,
  position: CreaturePosition,
  reducedMotion: boolean,
  pose?: CreaturePose,
): boolean {
  const atlas = atlasFor(id);
  const image = textures.get(id);
  const progress = pose?.progress === undefined ? undefined : unit(pose.progress);
  const style = pose?.style ?? 0;
  const vanishing = pose?.vanishing === undefined ? 0 : unit(pose.vanishing);
  const frame = atlas?.frames[frameIndex(id, motion, age, progress, style, atlas.frames.length)];
  if (atlas === undefined || frame === undefined || image === undefined) return false;

  const { x, y, facing } = position;
  const { scale } = atlas;
  context.save();
  context.translate(x, y);
  context.scale(facing, 1);
  if (vanishing > 0) {
    context.globalAlpha *= Math.max(0, 1 - vanishing ** 1.15);
    if (!reducedMotion) {
      if (id === 'nue' || id === 'rika') {
        context.translate(0, -vanishing * 24);
        context.scale(1 + vanishing * 0.08, 1 - vanishing * 0.18);
      } else {
        // Sink smoothly back down into the shadow ink pool!
        context.translate(0, vanishing * 18);
        context.scale(1 + vanishing * 0.12, Math.max(0.2, 1 - vanishing * 0.65));
      }
    }
  }
  const weight = weights[id];
  if (weight !== undefined) {
    poseCreature(context, weight, motion, progress ?? (motion === 'death' ? unit(age / 28) : 0.32), reducedMotion);
  } else if (motion === 'death') {
    const p = Math.max(0, Math.min(1, age / 28));
    if (!reducedMotion) context.rotate(-1.1 * p);
    context.globalAlpha *= 1 - p;
  } else if (id === 'rika' && !reducedMotion) {
    const hover = -14 + Math.sin(age * 0.14) * 5;
    context.translate(motion === 'strike' ? 10 : 0, hover);
    if (motion === 'strike' && style === 1) context.rotate(0.06);
  } else if ((id === 'dogs' && (style === 1 || style === 2)) || (id === 'dogs-white' && (style === 0 || style === 2))) {
    if (motion === 'strike' && !reducedMotion) {
      context.translate(8, -2);
      context.rotate(style === 2 ? 0.08 : 0.04);
      context.scale(1.13, 0.91);
    }
  } else if (id === 'nue' && !reducedMotion) {
    if (motion === 'walk' || motion === 'idle') {
      context.translate(0, 3.2 * Math.sin((age * Math.PI) / 12));
    } else if (motion === 'strike' && style === 0) {
      context.rotate(0.14);
    } else if (motion === 'strike' && style === 2) {
      context.rotate(0.08);
    }
  }
  context.drawImage(image, frame.x, frame.y, frame.w, frame.h, -frame.anchorX * scale, -frame.anchorY * scale, frame.w * scale, frame.h * scale);
  context.restore();
  return true;
}

/**
 * Draws Full Manifestation Roaring Rika (frame 10 of 12-frame anime sheet) looming behind Yuta during Pure Love Beam!
 */
export function drawRikaUltimateStand(context: CanvasRenderingContext2D, x: number, y: number, facing: Facing, alpha: number, scaleBoost = 1.2): void {
  const atlas = atlasFor('rika');
  const image = textures.get('rika');
  const frame = atlas?.frames[10] ?? atlas?.frames[0];
  if (atlas === undefined || frame === undefined || image === undefined || alpha <= 0.01) return;
  const s = atlas.scale * scaleBoost;
  context.save();
  context.globalAlpha *= alpha;
  context.translate(x, y);
  context.scale(facing, 1);
  context.drawImage(image, frame.x, frame.y, frame.w, frame.h, -frame.anchorX * s, -frame.anchorY * s, frame.w * s, frame.h * s);
  context.restore();
}
