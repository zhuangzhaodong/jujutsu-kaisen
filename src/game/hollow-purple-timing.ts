// Deliberate Hollow Purple startup (148 frames ≈ 2.47s):
// 2..26: White-blue cross starburst charge
// 24..96: Left Blue flame + Right Red flame erupt & crackle
// 96..120: Convergence -> blinding Purple-White fusion flash (gojo-purple.wav starts at 104, ends at ~144.4)
// 120..148: Giant Purple singularity expands -> fires plowing across the ground at 148!
export const GOJO_PURPLE_STARTUP = 148;

export const hollowPurpleChargeFrames = {
  star: 2,
  blue: 24,
  red: 46,
  fuse: 96,
  flash: 104,
  violet: 120,
} as const;

export const GOJO_PURPLE_BURST_FRAME = 22;
export const GOJO_PURPLE_CONTACT_FRAMES = 68;

export function hollowPurpleChargeCues(startup: number): { blue: number; red: number; fusion: number } {
  const scale = startup / GOJO_PURPLE_STARTUP;
  return {
    blue: Math.max(1, Math.ceil(hollowPurpleChargeFrames.blue * scale)),
    red: Math.max(1, Math.ceil(hollowPurpleChargeFrames.red * scale)),
    fusion: Math.max(1, Math.ceil(hollowPurpleChargeFrames.flash * scale)),
  };
}
