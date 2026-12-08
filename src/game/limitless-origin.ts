export const GOJO_BLUE_CHARGE = 26;
export const GOJO_BLUE_GATHER = 10;
export const GOJO_BLUE_HOLD = 58;
export const GOJO_BLUE_LAND = 20;

export const LIMITLESS_RELEASE_PALMS = {
  'gojo-blue': [35, -75],
  'gojo-red': [42, -80],
  'gojo-purple': [47, -74],
  'gojo-domain': [40, -81],
} as const;

export type LimitlessSkill = keyof typeof LIMITLESS_RELEASE_PALMS;

export function isLimitlessSkill(id: string | undefined): id is LimitlessSkill {
  return id !== undefined && Object.hasOwn(LIMITLESS_RELEASE_PALMS, id);
}
