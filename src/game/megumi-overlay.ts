import { drawInkBillowCloud, drawInkSplatter, drawPainterlySlash, drawTotalityForeheadMark } from './megumi-ink';
import { decay, easeOut, unit, type Canvas } from './technique-brush';

export function drawSumiBorderFrame(c: Canvas, w: number, h: number, alpha: number, title: string, t: number, reduced: boolean): void {
  const power = unit(alpha);
  if (power <= 0.01) return;
  c.save();
  // Soft painterly ink-wash vignette bleeding gently from top & bottom (zero hard stroke lines!)
  const bandH = reduced ? 46 : 74;
  c.globalAlpha = power * 0.92;
  const topGrad = c.createLinearGradient(0, 0, 0, bandH);
  topGrad.addColorStop(0, '#040508f4');
  topGrad.addColorStop(0.58, '#05070ca8');
  topGrad.addColorStop(1, '#04050800');
  c.fillStyle = topGrad;
  c.fillRect(0, 0, w, bandH);

  const botGrad = c.createLinearGradient(0, h - bandH, 0, h);
  botGrad.addColorStop(0, '#04050800');
  botGrad.addColorStop(0.42, '#05070ca8');
  botGrad.addColorStop(1, '#040508f4');
  c.fillStyle = botGrad;
  c.fillRect(0, h - bandH, w, bandH);

  // Brush calligraphy title + dynamically spaced traditional red Japanese hanko stamp
  const textFade = easeOut(unit((t - 0.1) / 0.18)) * decay(t, 0.8, 0.2);
  if (title.length > 0 && textFade > 0.02) {
    const cx = w * 0.5;
    const cy = h * 0.24;
    c.globalAlpha = power * textFade;
    drawInkBillowCloud(c, cx, cy, 188, 34, 0.65, '#04060ad8', '#0a101855');
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'bold 28px "Songti SC", "Noto Serif CJK SC", serif';
    const halfW = c.measureText(title).width * 0.5;
    c.strokeStyle = '#050609ee';
    c.lineWidth = 6;
    c.strokeText(title, cx, cy);
    c.fillStyle = '#f2efe6';
    c.fillText(title, cx, cy);
    const sx = cx + halfW + 14;
    const sy = cy - 11;
    c.fillStyle = '#08060acc';
    c.fillRect(sx, sy, 22, 22);
    c.strokeStyle = '#df2036';
    c.lineWidth = 2;
    c.strokeRect(sx, sy, 22, 22);
    c.fillStyle = '#df2036';
    c.font = 'bold 12px "Songti SC", serif';
    c.fillText('影', sx + 11, sy + 12);
  }
  c.restore();
}

export function drawMegumiWoodblockImpact(c: Canvas, w: number, h: number, t: number, seed: number, reduced: boolean): void {
  const fade = t > 0.72 ? decay(t, 0.72, 0.28) : 1;
  if (fade <= 0.02) return;
  const cx = w * 0.5;
  const cy = h * 0.48;
  c.save();
  // Pure Japanese washi-paper vs heavy sumi-e ink mass woodblock impact frame (zero thin wireframes!)
  c.globalAlpha = fade * (reduced ? 0.5 : 0.96);
  c.fillStyle = '#efeae0';
  c.fillRect(0, 0, w, h);

  // Rolling painterly black ink tidal surge flooding the lower half
  c.fillStyle = '#050609';
  c.beginPath();
  c.moveTo(0, h);
  c.lineTo(0, h * 0.54);
  c.bezierCurveTo(w * 0.22, h * 0.32, w * 0.38, h * 0.74, w * 0.56, h * 0.42);
  c.bezierCurveTo(w * 0.74, h * 0.14, w * 0.86, h * 0.62, w, h * 0.34);
  c.lineTo(w, h);
  c.closePath();
  c.fill();

  // Wide painterly crossing wolf-claw brush smears across the frame
  c.save();
  c.translate(cx, cy);
  drawPainterlySlash(c, w * 0.86, 26, 46, -0.42, '#050609', '#dc1c34', '#f4f0e8', 0.96);
  drawPainterlySlash(c, w * 0.78, 20, -38, 0.32, '#050609', '#dc1c34', '#f4f0e8', 0.9);
  c.restore();

  // Bold solid wolf-head sumi silhouette + blazing amber eyes & crimson 6-dot Ten Shadows seal
  c.save();
  c.translate(cx, cy + 12);
  drawInkBillowCloud(c, 0, -10, 150, 115, 0.55, '#050609dd', '#05060900');
  c.fillStyle = '#050609';
  c.beginPath();
  c.moveTo(-104, 64);
  c.lineTo(-78, -24);
  c.lineTo(-56, -100);
  c.lineTo(-18, -48);
  c.lineTo(18, -48);
  c.lineTo(56, -100);
  c.lineTo(78, -24);
  c.lineTo(104, 64);
  c.closePath();
  c.fill();
  c.fillStyle = '#ffe04a';
  c.beginPath();
  c.moveTo(-48, -14);
  c.lineTo(-16, -2);
  c.lineTo(-42, 4);
  c.closePath();
  c.fill();
  c.beginPath();
  c.moveTo(48, -14);
  c.lineTo(16, -2);
  c.lineTo(42, 4);
  c.closePath();
  c.fill();
  drawTotalityForeheadMark(c, 0, -28, 1.58, 1);
  c.restore();

  if (!reduced) {
    drawInkSplatter(c, cx, cy, w * 0.4, seed, 24, '#050609', '#d92036');
  }
  c.restore();
}
