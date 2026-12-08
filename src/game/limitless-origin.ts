export const GOJO_BLUE_CHARGE = 34;
export const GOJO_BLUE_GATHER = 34;
export const GOJO_BLUE_HOLD = 120;
export const GOJO_BLUE_LAND = 34;

export const LIMITLESS_RELEASE_PALMS = {
  'gojo-blue': [35, -75],
  'gojo-red': [42, -71],
  'gojo-purple': [47, -74],
  'gojo-domain': [40, -81],
} as const;

export type LimitlessSkill = keyof typeof LIMITLESS_RELEASE_PALMS;

export function isLimitlessSkill(id: string | undefined): id is LimitlessSkill {
  return id !== undefined && Object.hasOwn(LIMITLESS_RELEASE_PALMS, id);
}
