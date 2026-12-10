export const GOJO_BLUE_CHARGE = 26;
export const GOJO_BLUE_GATHER = 10;
export const GOJO_BLUE_HOLD = 58;
export const GOJO_BLUE_LAND = 20;

export const LIMITLESS_RELEASE_PALMS = {
  'gojo-blue': [43, -92],
  'gojo-red': [52, -98],
  'gojo-purple': [58, -91],
  'gojo-domain': [49, -100],
} as const;

export type LimitlessSkill = keyof typeof LIMITLESS_RELEASE_PALMS;

export function isLimitlessSkill(id: string | undefined): id is LimitlessSkill {
  return id !== undefined && Object.hasOwn(LIMITLESS_RELEASE_PALMS, id);
}
