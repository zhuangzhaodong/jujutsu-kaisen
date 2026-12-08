import { decay, disc, easeOut, seed01, TAU, unit, type Canvas } from './technique-brush';

export const TYPHOON_FLASH_PROGRESS = 0.43;

export function drawMistCharge(c: Canvas, amount: number, reduced: boolean): void {
  const rise = easeOut((amount - 0.08) / (TYPHOON_FLASH_PROGRESS - 0.08));
  const fade = decay(amount, TYPHOON_FLASH_PROGRESS, 0.56);
  const strength = rise * fade ** 0.85;
  if (strength < 0.03) return;

  const pull = 1 - easeOut(unit((amount - 0.08) / 0.72));
  const coreRadius = (reduced ? 14 : 21) * (0.65 + 0.45 * strength);

  c.save();
  c.globalAlpha *= strength * (reduced ? 0.64 : 0.88);

  // Soft compressed air halo gathering at the cocked fist.
  const halo = c.createRadialGradient(0, 0, 2, 0, 0, coreRadius * 2.1);
  halo.addColorStop(0, '#f8feffe0');
  halo.addColorStop(0.42, '#cce9fa8c');
  halo.addColorStop(0.76, '#96c4e436');
  halo.addColorStop(1, '#84b2d400');
  disc(c, 0, 0, coreRadius * 2.1, coreRadius * 1.4, halo);

  // Clean aerodynamic air-draft streaks pulling horizontally/radially inward into the fist.
  const count = reduced ? 4 : 8;
  c.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * TAU + (seed01(i * 19 + 7) - 0.5) * 0.25;
    const outer = (reduced ? 28 : 48) * (0.42 + 0.58 * pull) + seed01(i * 31 + 3) * 14;
    const inner = 7 + 10 * pull;
    const sx = Math.cos(angle) * outer;
    const sy = Math.sin(angle) * outer * 0.66;
    const ex = Math.cos(angle) * inner;
    const ey = Math.sin(angle) * inner * 0.66;
    const cx = (sx + ex) * 0.5 - Math.sin(angle) * 6;
    const cy = (sy + ey) * 0.5 + Math.cos(angle) * 4;
    c.strokeStyle = i % 2 === 0 ? '#f0faffd0' : '#b7ddf594';
    c.lineWidth = i % 2 === 0 ? 2.4 : 1.6;
    c.beginPath();
    c.moveTo(sx, sy);
    c.quadraticCurveTo(cx, cy, ex, ey);
    c.stroke();
  }

  // Compressing air-pressure ring right before punch release.
  const ringR = coreRadius * (0.68 + 0.92 * pull);
  c.strokeStyle = '#e8f7ffba';
  c.lineWidth = 2.2 * strength + 0.7;
  c.beginPath();
  c.ellipse(0, 0, ringR, ringR * 0.64, 0, 0, TAU);
  c.stroke();

  disc(c, 0, 0, 4.5 + 3.5 * strength, 3.8 + 2.8 * strength, '#ffffffdc');
  c.restore();
}
