import { drawInkBillowCloud } from './megumi-ink';
import { disc, easeOut, seed01, shard, TAU, type Canvas } from './technique-brush';

export interface WolfBiteOptions {
  x: number;
  y: number;
  scale: number;
  angle: number;
  progress: number;
  jawDark: string;
  fangLight: string;
  accent: string;
  reduced: boolean;
}

function drawJawTeeth(c: Canvas, sign: -1 | 1, openGap: number, jawDark: string, fangLight: string): void {
  const reach = 74;
  // Curved muscular wolf muzzle/jaw silhouette
  c.fillStyle = jawDark;
  c.beginPath();
  c.moveTo(-reach * 0.62, sign * (openGap + 18));
  c.quadraticCurveTo(0, sign * (openGap + 30), reach * 0.68, sign * (openGap + 12));
  c.quadraticCurveTo(reach * 0.44, sign * (openGap + 4), -reach * 0.62, sign * (openGap + 6));
  c.closePath();
  c.fill();

  // Sharp jagged canine & molar fangs protruding inward toward the bite line
  const fangs: ReadonlyArray<readonly [number, number, number]> = [
    [-34, 10, 14],
    [-16, 11, 16],
    [4, 13, 19],
    [26, 16, 26], // primary lethal canine fang
    [43, 11, 18],
  ];
  for (const [fx, baseHalf, fangLen] of fangs) {
    const baseY = sign * (openGap + 8);
    const tipY = sign * Math.max(0, openGap + 8 - fangLen);
    // Dark ink border around each fang so white/ivory teeth pop against any backdrop
    c.fillStyle = jawDark;
    c.beginPath();
    c.moveTo(fx - baseHalf * 0.62, baseY);
    c.lineTo(fx + 1.5, tipY - sign * 2.5);
    c.lineTo(fx + baseHalf * 0.62, baseY);
    c.closePath();
    c.fill();

    c.fillStyle = fangLight;
    c.beginPath();
    c.moveTo(fx - baseHalf * 0.42, baseY - sign * 0.5);
    c.lineTo(fx + 1, tipY);
    c.lineTo(fx + baseHalf * 0.42, baseY - sign * 0.5);
    c.closePath();
    c.fill();
  }
}

/**
 * Opposing shadow-wolf upper & lower jaws with jagged fangs that snap shut (0..0.35)
 * and lock/tear (0.35..1) with crimson bite flash & ink-splatter spray.
 */
export function drawWolfBiteSnap(c: Canvas, { x, y, scale, angle, progress, jawDark, fangLight, accent, reduced }: WolfBiteOptions): void {
  const t = Math.min(1, Math.max(0, progress));
  const snapT = Math.min(1, t / 0.34);
  const clamped = t >= 0.34;
  const openGap = clamped ? 2 * (1 - Math.min(1, (t - 0.34) / 0.4)) : 32 * (1 - easeOut(snapT) ** 1.35) + 2;
  const chompFade = t < 0.72 ? 1 : Math.max(0, 1 - (t - 0.72) / 0.28);
  if (chompFade <= 0.02) return;

  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(scale, scale);
  c.globalAlpha *= chompFade;

  // Voluminous dark shadow mist behind the snapping muzzle
  drawInkBillowCloud(c, -4, 0, 86, 46, 0.72, jawDark, accent + '38');

  // Subtle jaw slam smear lines during snap closure
  if (!reduced && t < 0.42) {
    const clampImpact = 1 - Math.abs(t - 0.22) / 0.22;
    if (clampImpact > 0) {
      c.save();
      c.globalAlpha *= clampImpact * 0.7;
      for (const s of [-1, 1] as const) {
        c.beginPath();
        c.strokeStyle = accent;
        c.lineWidth = 3.2;
        c.arc(8, s * 6, 62, s > 0 ? -0.95 : 0.2, s > 0 ? -0.2 : 0.95);
        c.stroke();
      }
      c.restore();
    }
  }

  // Draw interlocking upper and lower jaws
  drawJawTeeth(c, -1, openGap, jawDark, fangLight);
  drawJawTeeth(c, 1, openGap, jawDark, fangLight);

  // Crimson puncture flash & ink-blood burst right as fangs lock together!
  if (clamped) {
    const burst = Math.min(1, (t - 0.34) / 0.24);
    const fade = Math.max(0, 1 - (t - 0.34) / 0.58);
    if (fade > 0.02) {
      c.save();
      c.globalAlpha *= fade;
      disc(c, 22, 0, 26 * (0.4 + burst * 0.8), 11 * (0.5 + burst * 0.5), accent);
      disc(c, 22, 0, 14 * (1 - burst * 0.35), 4.5, '#ffffff');
      const shards = reduced ? 3 : 7;
      for (let i = 0; i < shards; i++) {
        const s = 47 + i * 19.1;
        const a = (seed01(s) - 0.5) * TAU;
        const dist = 16 + burst * (26 + seed01(s + 2) * 24);
        const vx = Math.cos(a);
        const vy = Math.sin(a);
        shard(c, 20 + vx * dist * 0.45, vy * dist * 0.38, vx * dist * 0.72, vy * dist * 0.6, 0.24, i % 2 === 0 ? accent : jawDark);
      }
      c.restore();
    }
  }
  c.restore();
}
