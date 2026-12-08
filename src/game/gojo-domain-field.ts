import type { Box } from './types';

export const GOJO_DOMAIN_FLASH_END = 14;
export const GOJO_DOMAIN_BLITZ_START = 14;
export const GOJO_DOMAIN_BLITZ_END = 102;
export const GOJO_DOMAIN_IMPACT_START = 102;
export const GOJO_DOMAIN_IMPACT_END = 116;
export const GOJO_DOMAIN_ACTIVE_FRAMES = 146;
export const GOJO_DOMAIN_VISUAL_FRAMES = 146;
export const GOJO_DOMAIN_SLASH_FRAMES = [16, 28, 40, 52, 64, 76, 88] as const;

const EXPANSION_FRAMES = 16;

export function gojoDomainSize(maxRadius: number, age: number): { rx: number; ry: number } {
  const progress = Math.min(1, Math.max(0, age / EXPANSION_FRAMES));
  const advance = 1 - (1 - progress) ** 2.4;
  return { rx: Math.max(1, maxRadius * (0.28 + advance * 0.72)), ry: 160 + advance * 220 };
}

export function gojoDomainContains(shape: { rx: number; ry: number }, x: number, y: number): boolean {
  return (x / shape.rx) ** 2 + (y / shape.ry) ** 2 <= 1;
}

export function gojoDomainTouches(shape: { rx: number; ry: number }, x: number, y: number, target: Box): boolean {
  const dx = Math.max(0, target.x - x, x - target.x - target.w);
  const dy = Math.max(0, target.y - y, y - target.y - target.h);
  return gojoDomainContains(shape, dx, dy);
}
