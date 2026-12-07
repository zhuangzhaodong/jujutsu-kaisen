import type { EnemyKind, EnemyKnockdown, Facing } from './types';

type PoseCell = { x: number; y: number; w: number; h: number; anchorX: number; anchorY: number };
type Atlas = { file: string; scale: number; frames: readonly PoseCell[] };
type Manifest = { version: 1; actors: Partial<Record<EnemyKind, Atlas>> };

const manifests = import.meta.glob<Manifest>('@/assets/knockdown-sprites/manifest.json', { eager: true, import: 'default' });
const manifest = Object.values(manifests)[0];
const urls = import.meta.glob<string>('@/assets/knockdown-sprites/*.webp', { eager: true, import: 'default', query: '?url' });
const loaded = new Map<string, Promise<void>>();
const textures = new Map<string, HTMLImageElement>();

function preload(atlas: Atlas): Promise<void> {
  const existing = loaded.get(atlas.file);
  if (existing !== undefined) return existing;
  const src = urls[`/src/assets/knockdown-sprites/${atlas.file}`];
  if (src === undefined || typeof Image === 'undefined') return Promise.resolve();
  const image = new Image();
  image.decoding = 'async';
  const task = new Promise<void>((resolve) => {
    image.onload = () => {
      textures.set(atlas.file, image);
      resolve();
    };
    image.onerror = () => {
      loaded.delete(atlas.file);
      resolve();
    };
    image.src = src;
  });
  loaded.set(atlas.file, task);
  return task;
}

export async function preloadKnockdownSprites(ids: Iterable<EnemyKind>): Promise<void> {
  if (manifest?.version !== 1) return;
  const { actors } = manifest;
  await Promise.all(
    [...new Set(ids)].flatMap((id) => {
      const atlas = actors[id];
      return atlas === undefined ? [] : [preload(atlas)];
    }),
  );
}

export function drawKnockdownSprite(
  c: CanvasRenderingContext2D,
  id: EnemyKind,
  pose: EnemyKnockdown,
  position: { x: number; y: number; facing: Facing; size: number },
): boolean {
  if ((pose.phase === 'airborne' && pose.progress < 0.45) || (pose.phase === 'rise' && pose.progress >= 0.9)) return false;
  const atlas = manifest?.actors[id];
  if (atlas === undefined) return false;
  const image = textures.get(atlas.file);
  const riseFrame = pose.progress < 0.35 ? 1 : 2;
  const frame = atlas.frames[pose.phase === 'rise' ? riseFrame : 0];
  if (image === undefined || frame === undefined) return false;

  const { x, y, facing, size } = position;
  const scale = atlas.scale * size;
  c.save();
  c.translate(x, y);
  c.scale(facing, 1);
  c.drawImage(image, frame.x, frame.y, frame.w, frame.h, -frame.anchorX * scale, -frame.anchorY * scale, frame.w * scale, frame.h * scale);
  c.restore();
  return true;
}
