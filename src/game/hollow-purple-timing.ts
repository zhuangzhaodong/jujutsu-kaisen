export const GOJO_PURPLE_STARTUP = 125;

export const hollowPurpleChargeFrames = {
  blue: 6,
  red: 22,
  fuse: 90,
  violet: 104,
} as const;

export const GOJO_PURPLE_BURST_FRAME = 56;
export const GOJO_PURPLE_CONTACT_FRAMES = 84;

export function hollowPurpleChargeCues(startup: number): { blue: number; red: number; fusion: number } {
  const scale = startup / GOJO_PURPLE_STARTUP;
  return {
    blue: Math.max(1, Math.ceil(hollowPurpleChargeFrames.blue * scale)),
    red: Math.max(1, Math.ceil(hollowPurpleChargeFrames.red * scale)),
    fusion: Math.max(1, Math.ceil(hollowPurpleChargeFrames.fuse * scale)),
  };
}
