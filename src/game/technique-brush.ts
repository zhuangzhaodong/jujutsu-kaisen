export type Canvas = CanvasRenderingContext2D;

export const TAU = Math.PI * 2;

export function unit(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export function easeOut(value: number): number {
  return 1 - (1 - unit(value)) ** 3;
}

export function decay(progress: number, through: number, duration: number): number {
  return 1 - unit((progress - through) / duration);
}

export function seed01(seed: number): number {
  const value = Math.sin(seed * 11.37 + 42.8) * 3247.1;
  return value - Math.floor(value);
}

export function line(c: Canvas, x: number, y: number, toX: number, toY: number, color: string, width: number): void {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(toX, toY);
  c.stroke();
}

export function ring(c: Canvas, x: number, y: number, rx: number, ry: number, start: number, end: number, color: string, width: number): void {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, start, end);
  c.stroke();
}

export function coil(c: Canvas, outer: number, inner: number, angle: number, sweep: number, flatten: number, color: string, width: number): void {
  c.beginPath();
  c.moveTo(outer * Math.cos(angle), outer * Math.sin(angle) * flatten);
  for (let i = 1; i <= 12; i++) {
    const t = i / 12;
    const r = outer + (inner - outer) * t;
    const theta = angle + sweep * t;
    c.lineTo(r * Math.cos(theta), r * Math.sin(theta) * flatten);
  }
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

export function disc(c: Canvas, x: number, y: number, rx: number, ry: number, color: string | CanvasGradient): void {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fill();
}

export function shard(c: Canvas, x: number, y: number, dx: number, dy: number, width: number, color: string): void {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x - 0.17 * dy * width, y + 0.17 * dx * width);
  c.lineTo(x + dx, y + dy);
  c.lineTo(x + dy * width * 0.1, y - dx * width * 0.1);
  c.lineTo(x - dx * 0.28, y - dy * 0.28);
  c.fill();
}

export function crescent(c: Canvas, span: number, rise: number, color: string, thickness: number): void {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(-span * 0.5, rise * 0.4);
  c.bezierCurveTo(-span * 0.18, -rise, span * 0.26, -rise * 0.98, span * 0.54, -rise * 0.02);
  c.bezierCurveTo(span * 0.16, (-0.91 + thickness) * rise, -span * 0.23, (-0.75 + thickness) * rise, -span * 0.5, rise * 0.4);
  c.fill();
}

export function bolt(c: Canvas, x: number, y: number, dx: number, dy: number, seed: number, color: string, core: string): void {
  const sway = Math.min(16, Math.abs(dy) * 0.17 + Math.abs(dx) * 0.14);
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x + dx * 0.24 - sway * seed01(seed), y + dy * 0.28);
  c.lineTo(x + dx * 0.33 + sway, y + dy * 0.37);
  c.lineTo(x + dx * 0.52 - sway * 0.64, y + dy * 0.66);
  c.lineTo(x + dx * 0.73 + sway * 0.19, y + dy * 0.7);
  c.lineTo(x + dx, y + dy);
  c.strokeStyle = color;
  c.lineWidth = 6;
  c.stroke();
  c.strokeStyle = core;
  c.lineWidth = 2.2;
  c.stroke();
}
