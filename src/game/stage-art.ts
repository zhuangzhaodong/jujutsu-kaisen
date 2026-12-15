import culling from '@/assets/stage-backdrops/culling.webp';
import kyoto from '@/assets/stage-backdrops/kyoto.webp';
import school from '@/assets/stage-backdrops/school.webp';
import shibuya from '@/assets/stage-backdrops/shibuya.webp';
import shrine from '@/assets/stage-backdrops/shrine.webp';
import type { StageId } from './types';

export const STAGE_BACKDROPS: Readonly<Record<StageId, string>> = {
  school,
  kyoto,
  shibuya,
  culling,
  shrine,
};

interface Backdrop {
  image: HTMLImageElement;
  ready: Promise<void>;
}

const backdrops = new Map<StageId, Backdrop>();
const shadeCache = new WeakMap<CanvasRenderingContext2D, { height: number; shade: CanvasGradient }>();

function getBackdrop(stage: StageId): Backdrop | undefined {
  const cached = backdrops.get(stage);
  if (cached !== undefined) return cached;
  if (typeof Image === 'undefined') return undefined;
  const image = new Image();
  image.decoding = 'async';
  const ready = new Promise<void>((resolve) => {
    image.onload = () => {
      if (typeof image.decode === 'function')
        void image.decode().then(
          () => {
            resolve();
          },
          () => {
            resolve();
          },
        );
      else resolve();
    };
    image.onerror = () => {
      resolve();
    };
  });
  backdrops.set(stage, { image, ready });
  image.src = STAGE_BACKDROPS[stage];
  return { image, ready };
}

export async function preloadStageBackdrop(stage: StageId): Promise<void> {
  await getBackdrop(stage)?.ready;
}

export function drawStageBackdrop(c: CanvasRenderingContext2D, stage: StageId, camera: number, width: number, height: number, reducedMotion: boolean): boolean {
  const image = getBackdrop(stage)?.image;
  if (image === undefined || !image.complete || image.naturalWidth === 0) return false;
  // Overscan keeps the painted area full-bleed as it moves more slowly than the floor.
  const imageWidth = width * 1.1;
  const imageHeight = height * 1.1;
  const offset = reducedMotion ? width * 0.05 : Math.min(width * 0.1, width * 0.025 + Math.max(0, camera) * 0.09);
  c.drawImage(image, -offset, -height * 0.05, imageWidth, imageHeight);
  let cached = shadeCache.get(c);
  if (cached?.height !== height) {
    const shade = c.createLinearGradient(0, 0, 0, height);
    shade.addColorStop(0, '#070b1a67');
    shade.addColorStop(0.23, '#070b1a0a');
    shade.addColorStop(0.65, '#070b1a00');
    shade.addColorStop(1, '#070b1a66');
    cached = { height, shade };
    shadeCache.set(c, cached);
  }
  c.fillStyle = cached.shade;
  c.fillRect(0, 0, width, height);
  return true;
}
