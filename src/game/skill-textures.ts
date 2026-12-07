import type { Skill } from './types';

const assetUrls = import.meta.glob<string>('@/assets/skill-vfx/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
});

const sources = new Map<string, string>();
for (const [path, url] of Object.entries(assetUrls)) {
  const file = path.slice(path.lastIndexOf('/') + 1);
  sources.set(file.slice(0, -'.webp'.length), url);
}

const pending = new Map<string, Promise<void>>();
const ready = new Map<string, HTMLImageElement>();

function preloadTexture(id: string): Promise<void> {
  const existing = pending.get(id);
  if (existing !== undefined) return existing;
  const url = sources.get(id);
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
    ready.set(id, image);
  });
  pending.set(id, task);
  return task;
}

export async function preloadSkillTextures(loadout: readonly Skill[]): Promise<void> {
  await Promise.all(loadout.map(({ id }) => preloadTexture(id)));
}

export function skillTexture(id: string): HTMLImageElement | undefined {
  return ready.get(id);
}
