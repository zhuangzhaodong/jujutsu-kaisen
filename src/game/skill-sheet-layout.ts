import { skillTexture } from './skill-textures';
import type { Effect, Facing } from './types';

type Canvas = CanvasRenderingContext2D;

interface SheetPlacement {
  x: number;
  y: number;
  width: number;
  height: number;
  facing: Facing;
  opacity?: number;
  anchorX?: number;
  anchorY?: number;
  rotate?: number;
}

function unit(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function expand(progress: number, rate: number): number {
  return 1 - (1 - unit(progress * rate)) ** 3;
}

function fade(progress: number, after: number): number {
  return 1 - unit((progress - after) / (1 - after));
}

function paint(c: Canvas, image: HTMLImageElement, place: SheetPlacement): void {
  const { x, y, width, height, facing, opacity = 1, anchorX = 0.5, anchorY = 0.5, rotate = 0 } = place;
  c.save();
  c.translate(x, y);
  c.scale(facing, 1);
  if (rotate !== 0) c.rotate(rotate);
  c.globalAlpha *= opacity;
  c.drawImage(image, -width * anchorX, -height * anchorY, width, height);
  c.restore();
}

export function drawReleaseSheet(c: Canvas, fx: Effect, reduced: boolean): boolean {
  const id = fx.skillId;
  if (id === undefined) return false;
  const image = skillTexture(id);
  if (image === undefined) return false;

  const { facing, w, h } = fx;
  const centerX = fx.x + w / 2;
  const centerY = fx.y + h / 2;
  const from = facing === 1 ? fx.x : fx.x + w;
  const t = unit(fx.progress);
  switch (id) {
    case 'geto-charge': {
      const surge = reduced ? 1 : expand(t, 3.1);
      const shrink = reduced ? 0.9 : (0.57 + 0.27 * surge) * fade(t, 0.3);
      paint(c, image, {
        x: from + (10 + (reduced ? 0 : 13 * surge)) * facing,
        y: centerY + 5,
        width: w * (0.36 + 0.58 * surge),
        height: 106 * shrink,
        facing,
        anchorX: 0.04,
        anchorY: 0.54,
        opacity: 0.57,
      });
      return true;
    }
    case 'geto-absorb': {
      const size = reduced ? 84 : 49 + 49 * (1 - t);
      paint(c, image, {
        x: centerX + facing * 14,
        y: centerY - 13,
        width: size,
        height: size,
        facing,
        opacity: 0.73,
        rotate: reduced ? 0 : t * 0.78,
      });
      return true;
    }
    case 'yuta-sweep': {
      const sweep = reduced ? 1 : expand(t, 6);
      const trail = fade(t, 0.42);
      paint(c, image, {
        x: centerX,
        y: centerY - 2,
        width: w * (0.82 + 0.18 * sweep),
        height: (64 + 14 * sweep) * (reduced ? 1 : 0.7 + 0.3 * trail),
        facing,
        opacity: 0.69 * trail,
        rotate: reduced ? 0 : 0.06 - t * 0.12,
      });
      return true;
    }
    case 'yuta-speech': {
      const reach = reduced ? 1 : 0.68 + 0.29 * expand(t, 2.85);
      const height = reduced ? 91 : 76 + 34 * expand(t, 3.3);
      for (const side of [facing, facing === 1 ? -1 : 1] as const) {
        paint(c, image, {
          x: centerX + side * 12,
          y: centerY + 4,
          width: (w / 2) * reach,
          height,
          facing: side,
          anchorX: 0.02,
          anchorY: 0.56,
          opacity: side === facing ? 0.64 : 0.46,
        });
      }
      return true;
    }
    default:
      return false;
  }
}

export function drawFieldSheet(c: Canvas, fx: Effect, reduced: boolean): void {
  const id = fx.skillId;
  if (id !== 'megumi-combination' && id !== 'yuta-domain') return;
  const image = skillTexture(id);
  if (image === undefined) return;

  const { w, h, facing } = fx;
  const x = fx.x + w / 2;
  const foot = fx.y + h - 20;
  const t = unit(fx.progress);
  const spread = reduced ? 1 : expand(t, 3.9);
  const opacity = reduced ? 0.68 : 0.8;
  if (id === 'megumi-combination') {
    paint(c, image, {
      x,
      y: foot + 7,
      width: w * (0.74 + 0.24 * spread),
      height: reduced ? 118 : 97 + 38 * spread,
      facing,
      opacity: opacity * fade(t, 0.67),
      anchorY: 0.94,
    });
  } else {
    paint(c, image, {
      x,
      y: foot + 9,
      width: w * (0.67 + 0.29 * spread),
      height: reduced ? 144 : 120 + 52 * spread,
      facing,
      opacity: opacity * 0.61 * fade(t, 0.6),
      anchorY: 0.92,
    });
  }
}

export function drawCompanionSheet(c: Canvas, fx: Effect, x: number, base: number, reduced: boolean): boolean {
  const id = fx.skillId;
  if (id !== 'megumi-nue' && id !== 'megumi-dogs' && id !== 'geto-scout') return false;
  const image = skillTexture(id);
  if (image === undefined) return false;

  // The aura enters on the companion's first paint, then recedes as the ally acts.
  const progress = unit(fx.progress / 0.34);
  const facing = fx.facing;
  const scale = reduced ? 1 : 0.86 + 0.14 * expand(progress, 5);
  const opacity = (reduced ? 0.87 : 1) * fade(progress, 0.24);
  if (opacity <= 0) return true;

  switch (id) {
    case 'megumi-nue':
      paint(c, image, {
        x: x - 14 * facing,
        y: base - 53,
        width: 168 * scale,
        height: 98 * scale,
        facing,
        opacity,
        anchorX: 0.12,
        anchorY: 0.13,
      });
      break;
    case 'megumi-dogs':
      paint(c, image, {
        x: x - 24 * facing,
        y: base + 10,
        width: 151 * scale,
        height: 79 * scale,
        facing,
        opacity,
        anchorX: 0.12,
        anchorY: 0.92,
      });
      break;
    case 'geto-scout':
      paint(c, image, {
        x,
        y: base + 6,
        width: 83 * scale,
        height: 116 * scale,
        facing,
        opacity,
        anchorX: 0.52,
        anchorY: 0.9,
      });
      break;
  }
  return true;
}
