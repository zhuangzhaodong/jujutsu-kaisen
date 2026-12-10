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

function drawCurvedFang(
  c: Canvas,
  baseX: number,
  baseY: number,
  tipX: number,
  tipY: number,
  baseHalf: number,
  curveX: number,
  jawDark: string,
  fangLight: string,
): void {
  // Subtle dark ink outline behind the curved canine
  c.fillStyle = jawDark;
  c.beginPath();
  c.moveTo(baseX - baseHalf * 1.15, baseY);
  c.quadraticCurveTo((baseX + tipX) * 0.5 + curveX, (baseY + tipY) * 0.5, tipX, tipY + Math.sign(tipY - baseY) * 2.5);
  c.quadraticCurveTo((baseX + tipX) * 0.5 + curveX * 0.35 + baseHalf * 0.7, (baseY + tipY) * 0.5, baseX + baseHalf * 1.15, baseY);
  c.closePath();
  c.fill();

  // Razor-sharp curved ivory/white canine interior
  c.fillStyle = fangLight;
  c.beginPath();
  c.moveTo(baseX - baseHalf * 0.72, baseY);
  c.quadraticCurveTo((baseX + tipX) * 0.5 + curveX * 0.85, (baseY + tipY) * 0.5, tipX, tipY);
  c.quadraticCurveTo((baseX + tipX) * 0.5 + curveX * 0.25 + baseHalf * 0.45, (baseY + tipY) * 0.5, baseX + baseHalf * 0.72, baseY);
  c.closePath();
  c.fill();
}

function drawCurvedJaw(c: Canvas, sign: -1 | 1, openGap: number, jawDark: string, fangLight: string, accent: string, fade: number): void {
  const gap = openGap + 3;
  c.save();
  // Tapered organic crescent jaw ridge (no blunt rectangular block)
  c.globalAlpha *= fade;
  c.fillStyle = jawDark;
  c.beginPath();
  c.moveTo(-48, sign * (gap + 1));
  c.quadraticCurveTo(-8, sign * (gap + 19), 52, sign * (gap + 2));
  c.quadraticCurveTo(18, sign * (gap + 7), -48, sign * (gap + 1));
  c.closePath();
  c.fill();

  // Crimson-accent inner bite rim along the jaw curve
  c.strokeStyle = accent;
  c.lineWidth = 2.1;
  c.beginPath();
  c.moveTo(-36, sign * (gap + 5));
  c.quadraticCurveTo(6, sign * (gap + 13), 46, sign * (gap + 3));
  c.stroke();

  // Interlocking curved predatory wolf canines (offset between upper and lower jaws)
  if (sign === -1) {
    drawCurvedFang(c, 22, -(gap + 5), 25, -(gap - 13), 5.4, 3.8, jawDark, fangLight);
    drawCurvedFang(c, 37, -(gap + 3), 40, -(gap - 7), 3.6, 2.2, jawDark, fangLight);
    drawCurvedFang(c, -6, -(gap + 8), -9, -(gap - 4), 4.8, -2.5, jawDark, fangLight);
    drawCurvedFang(c, -23, -(gap + 6), -26, -(gap - 2), 3.8, -2.0, jawDark, fangLight);
  } else {
    drawCurvedFang(c, 13, gap + 6, 15, gap - 13, 5.4, 3.2, jawDark, fangLight);
    drawCurvedFang(c, 31, gap + 4, 34, gap - 7, 3.8, 2.0, jawDark, fangLight);
    drawCurvedFang(c, -15, gap + 8, -18, gap - 3, 4.6, -2.4, jawDark, fangLight);
  }
  c.restore();
}

/**
 * Ferocious curved shadow-wolf jaws with interlocking curved canines that snap shut
 * and tear across the target with dark ink mist & crimson bite flare.
 */
export function drawWolfBiteSnap(c: Canvas, { x, y, scale, angle, progress, jawDark, fangLight, accent, reduced }: WolfBiteOptions): void {
  const t = Math.min(1, Math.max(0, progress));
  const snapT = Math.min(1, t / 0.34);
  const clamped = t >= 0.34;
  const openGap = clamped ? 0 : 19 * (1 - easeOut(snapT) ** 1.45);
  const chompFade = t < 0.72 ? 1 : Math.max(0, 1 - (t - 0.72) / 0.28);
  if (chompFade <= 0.02) return;

  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(scale, scale);

  // Soft billowing shadow-ink mist behind the snapping bite (no hard edges)
  drawInkBillowCloud(c, 0, 0, 74, 38, chompFade * 0.68, jawDark, accent + '2e');

  // Sweeping outer bite speed arcs as the jaws slam shut
  if (!reduced && t < 0.44) {
    const slam = Math.max(0, 1 - Math.abs(t - 0.2) / 0.24);
    if (slam > 0.02) {
      c.save();
      c.globalAlpha *= chompFade * slam * 0.75;
      c.lineCap = 'round';
      for (const s of [-1, 1] as const) {
        c.strokeStyle = accent;
        c.lineWidth = 2.6;
        c.beginPath();
        c.arc(2, s * 4, 48, s > 0 ? -0.78 : 0.16, s > 0 ? -0.16 : 0.78);
        c.stroke();
      }
      c.restore();
    }
  }

  drawCurvedJaw(c, -1, openGap, jawDark, fangLight, accent, chompFade);
  drawCurvedJaw(c, 1, openGap, jawDark, fangLight, accent, chompFade);

  // Crimson bite slash & droplet burst upon fang lock
  if (clamped) {
    const burst = Math.min(1, (t - 0.34) / 0.24);
    const fade = chompFade * Math.max(0, 1 - (t - 0.34) / 0.56);
    if (fade > 0.02) {
      c.save();
      c.globalAlpha *= fade;
      disc(c, 16, 0, 24 * (0.4 + burst * 0.7), 6.5, accent);
      disc(c, 16, 0, 13 * (1 - burst * 0.4), 3, '#ffffff');
      const shards = reduced ? 3 : 6;
      for (let i = 0; i < shards; i++) {
        const s = 47 + i * 19.1;
        const a = (seed01(s) - 0.5) * TAU;
        const dist = 14 + burst * (22 + seed01(s + 2) * 18);
        const vx = Math.cos(a);
        const vy = Math.sin(a);
        shard(c, 16 + vx * dist * 0.42, vy * dist * 0.32, vx * dist * 0.62, vy * dist * 0.48, 0.2, i % 2 === 0 ? accent : jawDark);
      }
      c.restore();
    }
  }
  c.restore();
}
