import type { EnemyKnockdown, Facing } from './types';

export const ENEMY_FLOOR = 448;
export const ENEMY_LEFT = 42;
export const ENEMY_RIGHT = 1563;

const FLIGHT_FRAMES = 22;
const SLIDE_FRAMES = 8;
const RISE_FRAMES = 24;

export interface KnockdownPath {
  fromY: number;
  distance: number;
  lift: number;
}

export function knockdownPath(y: number, speed: number, heavy: boolean): KnockdownPath {
  return { fromY: y, distance: speed * (heavy ? 16 : 19), lift: heavy ? 43 : 59 };
}

export function knockdownPose(direction: Facing, age: number, duration: number): EnemyKnockdown {
  const riseStart = duration - RISE_FRAMES;
  if (age >= riseStart) return { direction, age, duration, phase: 'rise', progress: (age - riseStart) / RISE_FRAMES };
  if (age >= FLIGHT_FRAMES + SLIDE_FRAMES) return { direction, age, duration, phase: 'down', progress: 0 };
  if (age >= FLIGHT_FRAMES) return { direction, age, duration, phase: 'slide', progress: (age - FLIGHT_FRAMES) / SLIDE_FRAMES };
  return { direction, age, duration, phase: 'airborne', progress: age / FLIGHT_FRAMES };
}

function travelAt(age: number): number {
  const flight = Math.min(1, Math.max(0, age / FLIGHT_FRAMES));
  const slide = Math.min(1, Math.max(0, (age - FLIGHT_FRAMES) / SLIDE_FRAMES));
  return 0.86 * (1 - (1 - flight) ** 1.35) + 0.14 * (1 - (1 - slide) ** 2);
}

export function knockdownPosition(path: KnockdownPath, pose: EnemyKnockdown, previousX: number): { x: number; y: number } {
  const flight = Math.min(1, pose.age / FLIGHT_FRAMES);
  const dx = pose.direction * path.distance * (travelAt(pose.age) - travelAt(pose.age - 1));
  const x = Math.min(ENEMY_RIGHT, Math.max(ENEMY_LEFT, previousX + dx));
  const y = path.fromY + (ENEMY_FLOOR - path.fromY) * flight - 4 * path.lift * flight * (1 - flight);
  return { x, y };
}
