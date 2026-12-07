import { decay, disc, easeOut, seed01, shard, unit, type Canvas } from './technique-brush';

export const TYPHOON_FLASH_PROGRESS = 0.43;

export function drawMistCharge(c: Canvas, amount: number, reduced: boolean): void {
  const rise = easeOut((amount - 0.1) / (TYPHOON_FLASH_PROGRESS - 0.1));
  const fade = decay(amount, TYPHOON_FLASH_PROGRESS, 0.53);
  const glare = rise * fade ** 0.92;
  if (glare < 0.04) return;
  const length = (reduced ? 25 : 59) * rise * (0.22 + fade * 0.78);
  const waist = 0.7 + 5.5 * glare;
  const glow = (reduced ? 21 : 33) * glare + 3;

  c.save();
  c.globalAlpha *= glare * (reduced ? 0.66 : 0.92);
  const halo = c.createRadialGradient(0, 0, 1, 0, 0, glow);
  halo.addColorStop(0, '#fcffff');
  halo.addColorStop(0.26, '#d8f1ffae');
  halo.addColorStop(0.57, '#b4d0e452');
  halo.addColorStop(1, '#8daabc00');
  disc(c, 0, 0, glow, glow * 0.7, halo);

  c.rotate(0.19);
  const metal = c.createLinearGradient(0, -length, 0, length * 1.11);
  metal.addColorStop(0, '#d7edf924');
  metal.addColorStop(0.34, '#eef9ffd8');
  metal.addColorStop(0.53, '#fcffff');
  metal.addColorStop(0.71, '#ebf9ff');
  metal.addColorStop(1, '#bacfe624');
  c.fillStyle = metal;
  c.beginPath();
  c.moveTo(waist * 0.22, -length);
  c.bezierCurveTo(waist * 0.55, -length * 0.61, waist * 0.08, -length * 0.17, waist, 1);
  c.bezierCurveTo(waist * 0.21, length * 0.25, waist * 0.69, length * 0.56, -waist * 0.56, length * 1.12);
  c.bezierCurveTo(-waist * 0.89, length * 0.53, -waist * 0.3, length * 0.15, -waist * 1.06, -1);
  c.bezierCurveTo(-waist * 0.23, -length * 0.16, -waist * 0.18, -length * 0.57, waist * 0.22, -length);
  c.fill();
  disc(c, 0, 0, 4 + waist * 0.47, 2.5 + waist * 0.51, '#fcffff');

  if (!reduced) {
    const disperse = unit((amount - 0.26) / 0.47);
    c.globalAlpha *= 1 - disperse * 0.84;
    for (let i = 0; i < 4; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = seed01(i * 23 + 55);
      const x = side * (8 + disperse * (7 + 22 * z));
      const y = (z - 0.51) * length * 1.33;
      shard(c, x, y, side * (7 + 9 * z) * glare, (z - 0.73) * 13, 0.22, '#e6f6ff');
    }
  }
  c.restore();
}
