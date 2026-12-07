export type AppOrientation = 'portrait' | 'landscape';

const VALID_ORIENTATIONS = new Set<string>(['portrait', 'landscape']);

export function isAppOrientation(value: unknown): value is AppOrientation {
  return typeof value === 'string' && VALID_ORIENTATIONS.has(value);
}
