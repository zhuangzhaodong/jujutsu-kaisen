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

export function drawFieldSheet(c: Canvas, fx: Effect, reduced: boolean): void {
  const id = fx.skillId;
  if (id !== 'megumi-combination') return;
  const image = skillTexture(id);
  if (image === undefined) return;

  const { w, h, facing } = fx;
  const x = fx.x + w / 2;
  const foot = fx.y + h - 20;
  const t = unit(fx.progress);
  const spread = reduced ? 1 : expand(t, 3.9);
  const opacity = reduced ? 0.68 : 0.8;
  paint(c, image, {
    x,
    y: foot + 7,
    width: w * (0.74 + 0.24 * spread),
    height: reduced ? 118 : 97 + 38 * spread,
    facing,
    opacity: opacity * fade(t, 0.67),
    anchorY: 0.94,
  });
}

export function drawCompanionSheet(c: Canvas, fx: Effect, x: number, base: number, reduced: boolean): boolean {
  const id = fx.skillId;
  if (id !== 'megumi-nue' && id !== 'megumi-dogs') return false;
  const image = skillTexture(id);
  if (image === undefined) return false;

  // The aura enters on the companion's first paint, then recedes as the ally acts.
  const progress = unit(fx.progress / 0.34);
  const facing = fx.facing;
  const scale = reduced ? 1 : 0.86 + 0.14 * expand(progress, 5);
  const opacity = (reduced ? 0.87 : 1) * fade(progress, 0.24);
  if (opacity <= 0) return true;

  if (id === 'megumi-nue') {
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
  } else {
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
  }
  return true;
}
