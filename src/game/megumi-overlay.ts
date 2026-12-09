import { drawFourClawRends, drawInkSplatter, drawTotalityForeheadMark } from './megumi-ink';
import { decay, easeOut, unit, type Canvas } from './technique-brush';

export function drawSumiBorderFrame(c: Canvas, w: number, h: number, alpha: number, title: string, t: number, reduced: boolean): void {
  const power = unit(alpha);
  if (power <= 0.01) return;
  c.save();
  // Organic sumi-e ink brush top/bottom bands (distinct from Gojo's glowing frame!)
  const bandH = reduced ? 24 : 42;
  c.globalAlpha = power * 0.92;
  c.fillStyle = '#040508';
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(w, 0);
  c.lineTo(w, bandH);
  c.bezierCurveTo(w * 0.75, bandH + 10, w * 0.35, bandH - 8, 0, bandH + 4);
  c.closePath();
  c.fill();
  c.beginPath();
  c.moveTo(0, h);
  c.lineTo(w, h);
  c.lineTo(w, h - bandH - 4);
  c.bezierCurveTo(w * 0.68, h - bandH + 8, w * 0.28, h - bandH - 10, 0, h - bandH);
  c.closePath();
  c.fill();

  c.strokeStyle = '#dde4e278';
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(0, bandH + 4);
  c.bezierCurveTo(w * 0.35, bandH - 8, w * 0.75, bandH + 10, w, bandH);
  c.moveTo(0, h - bandH);
  c.bezierCurveTo(w * 0.28, h - bandH - 10, w * 0.68, h - bandH + 8, w, h - bandH - 4);
  c.stroke();

  // Calligraphy title + dynamically spaced traditional red Japanese hanko seal stamp
  const textFade = easeOut(unit((t - 0.1) / 0.18)) * decay(t, 0.8, 0.2);
  if (title.length > 0 && textFade > 0.02) {
    const cx = w * 0.5;
    const cy = h * 0.24;
    c.globalAlpha = power * textFade;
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
  // Stark Japanese washi-paper off-white base (totally different from Gojo's white radial speedlines!)
  c.globalAlpha = fade * (reduced ? 0.5 : 0.96);
  c.fillStyle = '#efeae0';
  c.fillRect(0, 0, w, h);

  // Heavy sumi-e black ink wave washes surging from bottom
  c.fillStyle = '#050609';
  c.beginPath();
  c.moveTo(0, h);
  c.lineTo(0, h * 0.56);
  c.bezierCurveTo(w * 0.24, h * 0.34, w * 0.38, h * 0.76, w * 0.56, h * 0.44);
  c.bezierCurveTo(w * 0.74, h * 0.16, w * 0.86, h * 0.64, w, h * 0.36);
  c.lineTo(w, h);
  c.closePath();
  c.fill();

  // Giant diagonal 4-claw werewolf laceration rips with crimson tear edges!
  c.save();
  c.translate(cx, cy);
  drawFourClawRends(c, w * 0.46, 0.45, reduced);
  c.restore();

  // Massive black wolf-head shadow wash + piercing golden eyes & crimson 6-dot seal
  c.save();
  c.translate(cx, cy + 12);
  c.fillStyle = '#050609';
  c.beginPath();
  c.moveTo(-98, 60);
  c.lineTo(-76, -24);
  c.lineTo(-56, -98);
  c.lineTo(-18, -48);
  c.lineTo(18, -48);
  c.lineTo(56, -98);
  c.lineTo(76, -24);
  c.lineTo(98, 60);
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
  drawTotalityForeheadMark(c, 0, -28, 1.55, 1);
  c.restore();

  if (!reduced) {
    drawInkSplatter(c, cx, cy, w * 0.4, seed, 24, '#050609', '#d92036');
  }
  c.restore();
}
