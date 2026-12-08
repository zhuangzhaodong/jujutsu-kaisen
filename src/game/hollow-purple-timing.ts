// Slow deliberate Hollow Purple startup (148 frames ≈ 2.47s) so gojo-purple.wav (0.673s ≈ 40.4f)
// begins at fusion (frame 104) and completes right as the purple singularity fires at frame 148!
export const GOJO_PURPLE_STARTUP = 148;

export const hollowPurpleChargeFrames = {
  blue: 8,
  red: 40,
  fuse: 104,
  violet: 128,
} as const;

export const GOJO_PURPLE_BURST_FRAME = 58;
export const GOJO_PURPLE_CONTACT_FRAMES = 92;

export function hollowPurpleChargeCues(startup: number): { blue: number; red: number; fusion: number } {
  const scale = startup / GOJO_PURPLE_STARTUP;
  return {
    blue: Math.max(1, Math.ceil(hollowPurpleChargeFrames.blue * scale)),
    red: Math.max(1, Math.ceil(hollowPurpleChargeFrames.red * scale)),
    fusion: Math.max(1, Math.ceil(hollowPurpleChargeFrames.fuse * scale)),
  };
}
