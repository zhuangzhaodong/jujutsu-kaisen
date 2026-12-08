import { disc, seed01, TAU, unit, type Canvas } from './technique-brush';

/**
 * Draws a razor-sharp anime 4-point anamorphic cross starburst glint (白蓝十字星芒闪光).
 */
export function drawCrossStarburst(
  c: Canvas,
  x: number,
  y: number,
  spanX: number,
  spanY: number,
  coreR: number,
  outerColor: string,
  midColor: string,
  tilt: number,
  alpha: number,
  reduced: boolean,
  coreColor = '#ffffff',
): void {
  const power = unit(alpha);
  if (power <= 0.01 || (spanX <= 1 && spanY <= 1)) return;

  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  if (!reduced) c.globalCompositeOperation = 'lighter';
  const baseAlpha = c.globalAlpha * power;

  // Atmospheric radial bloom behind the cross flare.
  const bloomR = Math.max(spanX, spanY) * 0.62;
  const halo = c.createRadialGradient(0, 0, coreR * 0.2, 0, 0, bloomR);
  halo.addColorStop(0, coreColor);
  halo.addColorStop(0.24, midColor + 'cc');
  halo.addColorStop(0.58, outerColor + '58');
  halo.addColorStop(1, outerColor + '00');
  c.globalAlpha = baseAlpha * (reduced ? 0.56 : 0.88);
  disc(c, 0, 0, bloomR, bloomR * 0.86, halo);

  const traceCross = (sx: number, sy: number, pinch: number): void => {
    c.beginPath();
    c.moveTo(-sx, 0);
    c.quadraticCurveTo(-pinch, -pinch * 0.28, 0, -sy);
    c.quadraticCurveTo(pinch, -pinch * 0.28, sx, 0);
    c.quadraticCurveTo(pinch, pinch * 0.28, 0, sy);
    c.quadraticCurveTo(-pinch, pinch * 0.28, -sx, 0);
    c.closePath();
  };

  // Outer blue/colored sharp flare silhouette.
  c.globalAlpha = baseAlpha * (reduced ? 0.62 : 0.92);
  c.fillStyle = outerColor;
  traceCross(spanX * 1.18, spanY * 1.18, Math.max(2.6, coreR * 0.55));
  c.fill();

  // Mid luminous cyan/ice layer.
  c.globalAlpha = baseAlpha * (reduced ? 0.78 : 0.96);
  c.fillStyle = midColor;
  traceCross(spanX * 1.02, spanY * 1.02, Math.max(2, coreR * 0.38));
  c.fill();

  // Incandescent pure-white razor needle cross.
  c.globalAlpha = baseAlpha;
  c.fillStyle = coreColor;
  traceCross(spanX * 0.88, spanY * 0.88, Math.max(1.4, coreR * 0.22));
  c.fill();

  // Secondary 45-degree micro-glint cross for rich optical diffraction.
  if (!reduced) {
    c.save();
    c.rotate(Math.PI * 0.25);
    c.globalAlpha = baseAlpha * 0.68;
    c.fillStyle = midColor;
    const diag = Math.min(spanX, spanY) * 0.44;
    traceCross(diag, diag, Math.max(1.2, coreR * 0.16));
    c.fill();
    c.restore();

    // Subtle crisp optical lens ring around the star core.
    c.globalAlpha = baseAlpha * 0.48;
    c.strokeStyle = midColor;
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(0, 0, coreR * 1.55, 0, TAU);
    c.stroke();
  }

  // Hot white pinpoint center.
  c.globalAlpha = baseAlpha;
  disc(c, 0, 0, coreR * 0.62, coreR * 0.62, coreColor);
  c.restore();
}

/**
 * Draws a tilted 3D-perspective shockwave / sonic-boom ring with inner incandescent rim.
 */
export function drawShockRing3D(
  c: Canvas,
  x: number,
  y: number,
  rx: number,
  ry: number,
  tilt: number,
  outerColor: string,
  innerColor: string,
  width: number,
  alpha: number,
): void {
  if (alpha <= 0.01 || rx <= 0.5 || ry <= 0.5) return;
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  const base = c.globalAlpha * unit(alpha);
  c.globalAlpha = base * 0.82;
  c.strokeStyle = outerColor;
  c.lineWidth = width * 2.1;
  c.beginPath();
  c.ellipse(0, 0, rx, ry, 0, 0, TAU);
  c.stroke();

  c.globalAlpha = base;
  c.strokeStyle = innerColor;
  c.lineWidth = Math.max(1, width * 0.72);
  c.beginPath();
  c.ellipse(0, 0, rx, ry, 0, 0, TAU);
  c.stroke();
  c.restore();
}

/**
 * Draws tapered anime manga concentration speedlines (集中线) radiating from (cx, cy).
 */
export function drawSpeedLines(
  c: Canvas,
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  count: number,
  color: string,
  seed: number,
  alpha: number,
  thickness = 1,
): void {
  if (alpha <= 0.01 || count <= 0) return;
  c.save();
  c.fillStyle = color;
  const base = c.globalAlpha * unit(alpha);
  for (let i = 0; i < count; i++) {
    const s = seed + i * 31.73;
    const angle = (i / count) * TAU + (seed01(s) - 0.5) * (TAU / count) * 0.72;
    const rIn = innerR * (0.72 + seed01(s + 3) * 0.62);
    const rOut = outerR * (0.95 + seed01(s + 5) * 0.28);
    const spread = (0.008 + seed01(s + 7) * 0.022) * thickness;
    const ax = cx + Math.cos(angle) * rIn;
    const ay = cy + Math.sin(angle) * rIn;
    const bx = cx + Math.cos(angle - spread) * rOut;
    const by = cy + Math.sin(angle - spread) * rOut;
    const dx = cx + Math.cos(angle + spread) * rOut;
    const dy = cy + Math.sin(angle + spread) * rOut;
    c.globalAlpha = base * (0.45 + seed01(s + 11) * 0.55);
    c.beginPath();
    c.moveTo(ax, ay);
    c.lineTo(bx, by);
    c.lineTo(dx, dy);
    c.closePath();
    c.fill();
  }
  c.restore();
}

/**
 * Draws the iconic Unlimited Void dark-corner vignette framed by a luminous electric-blue cinematic border (蓝框暗角).
 */
export function drawBlueFrameVignette(c: Canvas, w: number, h: number, alpha: number, pulse: number, reduced: boolean): void {
  const power = unit(alpha);
  if (power <= 0.01) return;
  c.save();

  // Deep indigo-black corner vignette.
  const outer = Math.hypot(w, h) * 0.62;
  const vignette = c.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * 0.24, w * 0.5, h * 0.48, outer);
  vignette.addColorStop(0, '#02081c00');
  vignette.addColorStop(0.55, '#030c2868');
  vignette.addColorStop(0.84, '#02071dd4');
  vignette.addColorStop(1, '#010310f4');
  c.globalAlpha = power * (reduced ? 0.76 : 0.96);
  c.fillStyle = vignette;
  c.fillRect(0, 0, w, h);

  // Luminous sapphire-cyan inner edge bleed along all four borders.
  const band = reduced ? 16 : 26;
  const topGrad = c.createLinearGradient(0, 0, 0, band);
  topGrad.addColorStop(0, '#2b92ffcc');
  topGrad.addColorStop(0.45, '#195eff44');
  topGrad.addColorStop(1, '#195eff00');
  c.globalAlpha = power * (0.62 + 0.18 * Math.sin(pulse * 8));
  c.fillStyle = topGrad;
  c.fillRect(0, 0, w, band);

  const botGrad = c.createLinearGradient(0, h, 0, h - band);
  botGrad.addColorStop(0, '#2b92ffcc');
  botGrad.addColorStop(0.45, '#195eff44');
  botGrad.addColorStop(1, '#195eff00');
  c.fillStyle = botGrad;
  c.fillRect(0, h - band, w, band);

  const leftGrad = c.createLinearGradient(0, 0, band * 1.15, 0);
  leftGrad.addColorStop(0, '#2b92ffbf');
  leftGrad.addColorStop(1, '#195eff00');
  c.fillStyle = leftGrad;
  c.fillRect(0, 0, band * 1.15, h);

  const rightGrad = c.createLinearGradient(w, 0, w - band * 1.15, 0);
  rightGrad.addColorStop(0, '#2b92ffbf');
  rightGrad.addColorStop(1, '#195eff00');
  c.fillStyle = rightGrad;
  c.fillRect(w - band * 1.15, 0, band * 1.15, h);

  // Crisp glowing electric-blue cinematic inner frame border.
  const inset = 9;
  if (!reduced) c.globalCompositeOperation = 'lighter';
  c.globalAlpha = power * (reduced ? 0.56 : 0.9);
  c.strokeStyle = '#3ca4ff';
  c.lineWidth = 4.5;
  c.strokeRect(inset, inset, w - inset * 2, h - inset * 2);

  c.strokeStyle = '#d4f6ff';
  c.lineWidth = 1.5;
  c.strokeRect(inset + 1, inset + 1, w - (inset + 1) * 2, h - (inset + 1) * 2);

  // Geometric L-bracket highlights in the four corners.
  const corner = 26;
  const ci = inset + 7;
  c.strokeStyle = '#ffffff';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(ci, ci + corner);
  c.lineTo(ci, ci);
  c.lineTo(ci + corner, ci);
  c.moveTo(w - ci - corner, ci);
  c.lineTo(w - ci, ci);
  c.lineTo(w - ci, ci + corner);
  c.moveTo(ci, h - ci - corner);
  c.lineTo(ci, h - ci);
  c.lineTo(ci + corner, h - ci);
  c.moveTo(w - ci - corner, h - ci);
  c.lineTo(w - ci, h - ci);
  c.lineTo(w - ci, h - ci - corner);
  c.stroke();

  c.restore();
}
