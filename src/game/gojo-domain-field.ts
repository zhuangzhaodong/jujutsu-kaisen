import type { Box } from './types';

export const GOJO_DOMAIN_ACTIVE_FRAMES = 188;
export const GOJO_DOMAIN_VISUAL_FRAMES = 236;
const EXPANSION_FRAMES = 28;

export function gojoDomainSize(maxRadius: number, age: number): { rx: number; ry: number } {
  const progress = Math.min(1, Math.max(0, age / EXPANSION_FRAMES));
  const advance = 1 - (1 - progress) ** 2.4;
  return { rx: Math.max(1, maxRadius * (0.2 + advance * 0.8)), ry: 105 + advance * 164 };
}

export function gojoDomainContains(shape: { rx: number; ry: number }, x: number, y: number): boolean {
  return (x / shape.rx) ** 2 + (y / shape.ry) ** 2 <= 1;
}

export function gojoDomainTouches(shape: { rx: number; ry: number }, x: number, y: number, target: Box): boolean {
  const dx = Math.max(0, target.x - x, x - target.x - target.w);
  const dy = Math.max(0, target.y - y, y - target.y - target.h);
  return gojoDomainContains(shape, dx, dy);
}
