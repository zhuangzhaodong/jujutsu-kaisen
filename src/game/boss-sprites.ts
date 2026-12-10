import type { BossGait } from './boss-gait';
import type { CreatureSpriteMotion } from './creature-sprites';
import type { EnemyKind, Facing } from './types';

const bossIds = ['calamity', 'hanami', 'mahito', 'kenjaku', 'sukuna'] as const;
type BossId = (typeof bossIds)[number];

interface BossPosition {
  x: number;
  y: number;
  facing: Facing;
  phase?: 1 | 2;
  gait?: BossGait;
  size?: number;
}

interface BossFrame {
  x: number;
  y: number;
  w: number;
  h: number;
  anchorX: number;
  anchorY: number;
}

interface BossAtlas {
  file: string;
  scale: number;
  frames: readonly BossFrame[];
}

interface BossManifest {
  version: 1;
  actors: Partial<Record<BossId, BossAtlas>>;
}

const manifests = import.meta.glob<BossManifest>('@/assets/boss-sprites/manifest.json', { eager: true, import: 'default' });
const manifest = Object.values(manifests)[0];
const images = import.meta.glob<string>('@/assets/boss-sprites/*.webp', { eager: true, import: 'default', query: '?url' });
const urls = new Map(Object.entries(images).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1), url]));
const walks = import.meta.glob<BossAtlas>('@/assets/boss-walk/*.json', { eager: true, import: 'default' });
const walkImages = import.meta.glob<string>('@/assets/boss-walk/*.webp', { eager: true, import: 'default', query: '?url' });
const pending = new Map<string, Promise<void>>();
const textures = new Map<string, HTMLImageElement>();
const phaseColors: Record<BossId, string> = {
  calamity: '#c785eaba',
  hanami: '#7cd59caa',
  mahito: '#9c9afeaa',
  kenjaku: '#e8ac7eaa',
  sukuna: '#fc5f5dbb',
};

export function isBossSprite(id: EnemyKind): id is BossId {
  return bossIds.some((boss) => boss === id);
}

function atlasFor(id: BossId): BossAtlas | undefined {
  return manifest?.version === 1 ? manifest.actors[id] : undefined;
}

function walkFor(id: BossId): BossAtlas | undefined {
  return walks[`/src/assets/boss-walk/${id}.json`];
}

function walkUrl(atlas: BossAtlas | undefined): string | undefined {
  return atlas === undefined ? undefined : walkImages[`/src/assets/boss-walk/${atlas.file}`];
}

function preloadTexture(url: string | undefined): Promise<void> {
  if (url === undefined || typeof Image === 'undefined') return Promise.resolve();
  const existing = pending.get(url);
  if (existing !== undefined) return existing;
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
      pending.delete(url);
      return;
    }
    if (typeof image.decode === 'function') await image.decode().catch(() => undefined);
    textures.set(url, image);
  });
  pending.set(url, task);
  return task;
}

export async function preloadBossSprites(ids: Iterable<EnemyKind>): Promise<void> {
  await Promise.all(
    Array.from(new Set(ids))
      .filter(isBossSprite)
      .flatMap((id) => {
        const atlas = atlasFor(id);
        return [preloadTexture(atlas === undefined ? undefined : urls.get(atlas.file)), preloadTexture(walkUrl(walkFor(id)))];
      }),
  );
}

function frameIndex(motion: CreatureSpriteMotion, age: number): number {
  switch (motion) {
    case 'idle':
      return 0;
    case 'walk':
      return 1 + (Math.floor(age / 8) % 2);
    case 'run':
      return 1 + (Math.floor(age / 5) % 2);
    case 'warn':
      return 3;
    case 'strike':
      return 4;
    case 'recover':
      return 5;
    case 'hurt':
      return 6;
    case 'death':
      return 7;
  }
}

function drawCell(c: CanvasRenderingContext2D, image: CanvasImageSource, frame: BossFrame, scale: number): void {
  c.drawImage(image, frame.x, frame.y, frame.w, frame.h, -frame.anchorX * scale, -frame.anchorY * scale, frame.w * scale, frame.h * scale);
}

export function drawBossSprite(
  context: CanvasRenderingContext2D,
  id: EnemyKind,
  motion: CreatureSpriteMotion | 'brace',
  age: number,
  { x, y, facing, phase, gait, size = 1 }: BossPosition,
  reducedMotion: boolean,
): boolean {
  if (!isBossSprite(id)) return false;
  let atlas = atlasFor(id);
  const url = atlas === undefined ? undefined : urls.get(atlas.file);
  let image = url === undefined ? undefined : textures.get(url);
  let frame = atlas?.frames[motion === 'brace' ? 7 : frameIndex(motion, age)];
  if (motion === 'walk' || motion === 'run' || (motion === 'idle' && gait?.moving === true)) {
    const walk = walkFor(id);
    const texture = walkUrl(walk);
    const walkImage = texture === undefined ? undefined : textures.get(texture);
    if (walk !== undefined && walkImage !== undefined) {
      const progress = gait?.phase ?? (age / 45) % 1;
      const walkFrame = walk.frames[Math.floor(progress * walk.frames.length)];
      if (walkFrame !== undefined) {
        atlas = walk;
        image = walkImage;
        frame = walkFrame;
      }
    }
  }
  if (atlas === undefined || frame === undefined || image === undefined) return false;
  const { scale } = atlas;
  context.save();
  context.translate(x, y);
  context.scale(facing * size, size);
  if (motion === 'death') {
    context.globalAlpha *= 1 - Math.max(0, Math.min(1, (age - 3) / 25));
  } else if (phase === 2 && !reducedMotion) {
    const pulse = 0.14 + 0.08 * Math.sin(age * 0.18);
    context.save();
    context.globalAlpha *= pulse;
    context.fillStyle = phaseColors[id];
    context.beginPath();
    context.ellipse(0, -frame.anchorY * scale * 0.42, frame.w * scale * 0.36, frame.h * scale * 0.44, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }
  drawCell(context, image, frame, scale);
  context.restore();
  return true;
}
