type Canvas = CanvasRenderingContext2D;

/**
 * Yuta's katana normal attack: a thin, pale white steel trace (no saturated color, no thick crescent).
 * Each combo stage uses its own blade angle so the three cuts read differently.
 */
export function drawKatanaTrace(c: Canvas, x: number, y: number, facing: number, stage: number, swing: number, reduced: boolean): void {
  const fade = (1 - swing) ** 1.5;
  if (fade <= 0.02) return;
  const radius = 52 + stage * 8;
  const tilt = stage === 1 ? -0.42 : stage === 2 ? 0.34 : -0.08;
  const sweep = 0.35 + 0.65 * Math.min(1, swing * 1.8);
  const from = -1.05;
  const to = from + 2.0 * sweep;
  c.save();
  c.translate(x + facing * (20 + stage * 5), y - 56);
  c.scale(facing, 1);
  c.rotate(tilt);
  c.globalAlpha = fade * (reduced ? 0.5 : 0.85);
  c.lineCap = 'round';
  // Soft cold haze under the edge.
  c.strokeStyle = '#cbd6e448';
  c.lineWidth = reduced ? 2.2 : 3.2;
  c.beginPath();
  c.arc(0, 0, radius, from, to);
  c.stroke();
  // Thin steel-white edge.
  c.strokeStyle = '#f8fbff';
  c.lineWidth = 1.3;
  c.beginPath();
  c.arc(0, 0, radius, from + 0.08, to);
  c.stroke();
  // Hairline inner glint for the third cut.
  if (stage === 3 && !reduced) {
    c.strokeStyle = '#ffffffa8';
    c.lineWidth = 0.8;
    c.beginPath();
    c.arc(-6, 2, radius * 0.86, from + 0.3, to - 0.1);
    c.stroke();
  }
  c.restore();
}
