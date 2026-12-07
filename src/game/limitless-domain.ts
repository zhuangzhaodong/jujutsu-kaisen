import { GOJO_DOMAIN_ACTIVE_FRAMES, GOJO_DOMAIN_VISUAL_FRAMES, gojoDomainSize } from './gojo-domain-field';
import { LIMITLESS_RELEASE_PALMS } from './limitless-origin';
import { skillTexture } from './skill-textures';
import { decay, disc, easeOut, seed01, shard, TAU, unit, type Canvas } from './technique-brush';
import type { Effect, Facing } from './types';

const atlasCell = 416;
const ice = '#c5edff';
const blue = '#73b5ff';
const white = '#f7fdff';

function atlasFrame(c: Canvas, image: HTMLImageElement, frame: number, width: number, height: number): void {
  c.drawImage(image, frame * atlasCell, 0, atlasCell, atlasCell, -width / 2, -height / 2, width, height);
}

function cloudShell(
  c: Canvas,
  film: HTMLImageElement | undefined,
  x: number,
  y: number,
  width: number,
  height: number,
  turbulence: number,
  reduced: boolean,
): void {
  c.save();
  c.translate(x, y);
  if (film !== undefined) {
    const opacity = c.globalAlpha;
    const drift = reduced ? 0 : Math.sin(turbulence * 4.7) * 0.11;
    c.rotate(drift);
    atlasFrame(c, film, 0, width, height);
    c.translate(width * (0.018 + drift * 0.11), -height * 0.019);
    c.rotate(-0.25 + drift * 1.14);
    c.globalAlpha = opacity * (reduced ? 0.43 : 0.62 + Math.sin(turbulence * 12.3) * 0.09);
    atlasFrame(c, film, 1, width * 0.93, height * 0.97);
  } else {
    c.scale(width * 0.5, height * 0.5);
    const mist = c.createRadialGradient(-0.07, 0.014, 0.35, 0, 0, 1);
    mist.addColorStop(0, '#70afff00');
    mist.addColorStop(0.46, '#71b9ff25');
    mist.addColorStop(0.68, '#9cddffc0');
    mist.addColorStop(0.82, '#7fc8ff78');
    mist.addColorStop(1, '#78c5ff00');
    disc(c, 0, 0, 1, 1, mist);
  }
  c.restore();
}

function pressureSheet(
  c: Canvas,
  film: HTMLImageElement | undefined,
  x: number,
  y: number,
  width: number,
  height: number,
  direction: Facing,
  phase: number,
  reduced: boolean,
): void {
  c.save();
  c.translate(x, y);
  c.scale(direction, 1);
  if (film !== undefined) {
    if (!reduced) {
      c.save();
      c.globalAlpha *= 0.31;
      c.translate(-width * (0.13 + 0.13 * phase), 4);
      atlasFrame(c, film, 2, width * 1.33, height * 1.045);
      c.restore();
    }
    c.translate(width * 0.17, 0);
    atlasFrame(c, film, 2, width, height);
  } else {
    const rim = c.createLinearGradient(-width * 0.5, 0, width * 0.45, 0);
    rim.addColorStop(0, '#7cc7ff00');
    rim.addColorStop(0.34, '#c0ebffa8');
    rim.addColorStop(0.49, '#f7fcffff');
    rim.addColorStop(0.7, '#aadbff72');
    rim.addColorStop(1, '#76adff00');
    c.fillStyle = rim;
    const v = height * 0.5;
    const h = width * 0.52;
    c.beginPath();
    c.moveTo(-h * 0.32, -v);
    c.bezierCurveTo(h * 0.66, -v * 0.82, h * 0.68, -v * 0.3, h, -v * 0.12);
    c.bezierCurveTo(h * 0.86, v * 0.52, h * 0.52, v * 0.87, -h * 0.04, v);
    c.bezierCurveTo(-h * 0.81, v * 0.55, -h, -v * 0.38, -h * 0.32, -v);
    c.fill();
  }
  c.restore();
}

function fieldLight(c: Canvas, x: number, y: number, width: number, height: number): void {
  c.save();
  c.translate(x, y);
  c.scale(width, height);
  const light = c.createRadialGradient(0.05, -0.04, 0.08, 0, 0, 1.12);
  light.addColorStop(0, '#66b1ff00');
  light.addColorStop(0.52, '#76c4ff26');
  light.addColorStop(0.81, '#68c9ff7d');
  light.addColorStop(1, '#9be3ff00');
  disc(c, 0, 0, 1.12, 1.12, light);
  c.restore();
}

function suspendedMotes(c: Canvas, x: number, y: number, reach: number, t: number, fade: number, seed: number, reduced: boolean): void {
  const age = easeOut(t / 0.56);
  const count = reduced ? 12 : 40;
  c.save();
  const opacity = c.globalAlpha;
  for (let i = 0; i < count; i++) {
    const random = seed01(seed + i * 29);
    const angle = (i / count) * TAU + random * 0.38;
    const ring = 0.29 + seed01(seed + i * 19 + 3) * 0.71;
    const reachX = (39 + age * reach) * ring;
    const reachY = (39 + age * 230) * ring;
    const px = x + Math.cos(angle) * reachX;
    const py = y + Math.sin(angle) * reachY;
    const shimmer = reduced ? 0.63 : 0.42 + 0.58 * Math.abs(Math.sin(t * (20 + random * 19) + i * 1.44));
    c.globalAlpha = opacity * fade * shimmer;
    if (i % 4 === 0) shard(c, px, py, Math.cos(angle) * (7 + age * 23), Math.sin(angle) * 8, 0.18, ice);
    else disc(c, px, py, 1 + random * 2.2, 0.8 + random, i % 3 === 0 ? white : blue);
  }
  c.restore();
}

function whiteWind(c: Canvas, x: number, y: number, length: number, height: number, direction: Facing, bend: number): void {
  c.save();
  c.translate(x, y);
  c.scale(direction, 1);
  c.rotate(bend);
  const stream = c.createLinearGradient(-length * 0.88, 0, length * 0.56, 0);
  stream.addColorStop(0, '#a5d6ff00');
  stream.addColorStop(0.26, '#c7edff32');
  stream.addColorStop(0.57, '#e7f8ff91');
  stream.addColorStop(0.82, '#fafdff');
  stream.addColorStop(1, '#ffffff00');
  c.fillStyle = stream;
  c.beginPath();
  c.moveTo(-length * 0.9, height * 1.05);
  c.bezierCurveTo(-length * 0.41, height * 0.61, -length * 0.25, -height * 0.76, length * 0.56, -height * 0.48);
  c.bezierCurveTo(length * 0.18, -height * 0.13, length * 0.08, height * 0.76, -length * 0.9, height * 1.05);
  c.fill();
  c.beginPath();
  c.moveTo(-length * 0.76, -height * 0.32);
  c.bezierCurveTo(-length * 0.41, -height * 1.4, -length * 0.1, -height * 1.04, length * 0.41, -height * 0.88);
  c.bezierCurveTo(length * 0.02, -height * 0.77, -length * 0.33, -height * 1.12, -length * 0.76, -height * 0.32);
  c.fill();
  c.restore();
}

export function drawGojoDomainCharge(c: Canvas, t: number, reduced: boolean): void {
  const gather = easeOut((t - 0.12) / 0.84);
  if (gather <= 0) return;
  c.save();
  const opacity = c.globalAlpha;
  const count = reduced ? 4 : 8;
  for (let index = 0; index < count; index++) {
    const start = 0.14 + (index % 4) * 0.103;
    const flow = unit((t - start) / (0.88 - start + (index % 3) * 0.047));
    if (flow <= 0 || flow >= 1) continue;
    const side: Facing = index % 2 === 0 ? 1 : -1;
    const direction: Facing = side === 1 ? -1 : 1;
    const source = (170 + seed01(index * 19 + 7) * 282) * (reduced ? 0.73 : 1);
    const rise = ((index % 4) - 1.5) * 53;
    const remaining = (1 - flow) ** 1.22;
    c.globalAlpha = opacity * easeOut(flow * 5.4) * decay(flow, 0.77, 0.23) * (reduced ? 0.52 : 0.86);
    whiteWind(
      c,
      source * remaining * side,
      rise * remaining + Math.sin(flow * Math.PI) * ((index % 3) - 1) * 16,
      37 + 178 * remaining,
      4 + 11 * remaining,
      direction,
      (-rise / source) * 0.8,
    );
  }
  const focus = easeOut((t - 0.42) / 0.58);
  c.globalAlpha = opacity * gather * (reduced ? 0.32 : 0.5);
  cloudShell(c, skillTexture('gojo-domain'), 0, 0, 23 + 67 * focus, 21 + 57 * focus, t, reduced);
  c.globalAlpha = opacity * focus * 0.68;
  disc(c, 0, 0, 2.7 + 5.7 * gather, 3 + 7 * gather, white);
  c.restore();
}

function windBoundary(c: Canvas, x: number, y: number, rx: number, ry: number): void {
  c.save();
  c.translate(x, y);
  c.scale(rx, ry);
  const rim = c.createRadialGradient(0, 0, 0.79, 0, 0, 1.036);
  rim.addColorStop(0, '#91e3ff00');
  rim.addColorStop(0.53, '#a1deff21');
  rim.addColorStop(0.77, '#8acbff79');
  rim.addColorStop(0.85, '#cbf3ffaf');
  rim.addColorStop(0.92, '#9adfff56');
  rim.addColorStop(1, '#90d4ff00');
  disc(c, 0, 0, 1.036, 1.036, rim);
  c.restore();
}

function releaseShock(
  c: Canvas,
  film: HTMLImageElement | undefined,
  fx: Effect,
  x: number,
  y: number,
  age: number,
  screenReach: number,
  height: number,
  reduced: boolean,
): void {
  const burst = unit(age / 28);
  if (burst >= 1) return;
  const travel = easeOut(burst);
  const opacity = c.globalAlpha;
  const power = (0.42 + 0.58 * easeOut(burst * 11)) * decay(burst, 0.18, 0.82);
  for (const direction of [-1, 1] as const) {
    const lead = direction === fx.facing;
    const sweep = screenReach * travel * (lead ? 1.07 : 1.01);
    c.globalAlpha = opacity * power * (reduced ? 0.48 : 0.88) * (lead ? 1 : 0.75);
    pressureSheet(c, film, x + direction * sweep, y - 25 * travel, 38 + 132 * travel, 106 + height * 0.56 * travel, direction, burst, reduced);
    if (!reduced) {
      c.globalAlpha *= 0.63;
      for (let i = 0; i < 4; i++) {
        const offset = (i - 1.5) * (25 + travel * 66);
        whiteWind(c, x + direction * sweep * (0.81 + i * 0.04), y + offset, 54 + 232 * travel, 5 + travel * 10, direction, (-offset / screenReach) * 0.6);
      }
    }
  }
  c.globalAlpha = opacity * decay(age, 0, 10) * (reduced ? 0.42 : 0.89);
  disc(c, x, y, 9 + 14 * travel, 11 + 24 * travel, white);
  c.globalAlpha = opacity;
}

export function drawGojoDomainBackdrop(c: Canvas, fx: Effect, camera: number, width: number, height: number, reduced: boolean): void {
  const age = Math.round(unit(fx.progress) * GOJO_DOMAIN_VISUAL_FRAMES);
  if (age >= GOJO_DOMAIN_VISUAL_FRAMES) return;
  const [palmX, palmY] = LIMITLESS_RELEASE_PALMS['gojo-domain'];
  const x = fx.castOrigin?.x ?? fx.x + fx.w / 2 + fx.facing * palmX;
  const y = fx.castOrigin?.y ?? fx.y + 150 + palmY;
  const film = skillTexture('gojo-domain');
  const { rx, ry } = gojoDomainSize(fx.w / 2, age);
  const fade = decay(age, GOJO_DOMAIN_ACTIVE_FRAMES, GOJO_DOMAIN_VISUAL_FRAMES - GOJO_DOMAIN_ACTIVE_FRAMES);
  const t = age / GOJO_DOMAIN_VISUAL_FRAMES;
  c.save();
  const opacity = c.globalAlpha;
  c.globalAlpha = opacity * fade * (reduced ? 0.32 : 0.57);
  fieldLight(c, x, y, rx * 0.93, ry * 0.93);
  c.globalAlpha = opacity * fade * (reduced ? 0.56 : 0.9);
  cloudShell(c, film, x, y, rx * 2.57, ry * 2.57, t, reduced);
  c.globalAlpha = opacity * fade * (reduced ? 0.68 : 0.88);
  windBoundary(c, x, y, rx, ry);
  c.globalAlpha = opacity;
  suspendedMotes(c, x, y, rx * 0.91, t + 0.1, fade * 0.64, fx.id, reduced);

  // The opening gust travels farther than the lasting wind shell. Hits use the shell geometry only.
  releaseShock(c, film, fx, x, y, age, Math.max(210, x - camera, camera + width - x), height, reduced);
  c.restore();
}

function crackle(c: Canvas, dx: number, dy: number, curve: number, thickness: number): void {
  const mx = dx * 0.35 - dy * curve;
  const my = dy * 0.35 + dx * curve;
  const bx = dx * 0.62 + dy * curve * 0.57;
  const by = dy * 0.62 - dx * curve * 0.57;
  c.beginPath();
  c.moveTo(dx * 0.11, dy * 0.11);
  c.lineTo(mx, my);
  c.lineTo(bx, by);
  c.lineTo(dx, dy);
  c.moveTo(bx, by);
  c.lineTo(dx * 0.79 - dy * curve * 0.48, dy * 0.79 + dx * curve * 0.79);
  c.lineWidth = thickness * 3.2;
  c.strokeStyle = blue;
  c.stroke();
  c.lineWidth = thickness;
  c.strokeStyle = white;
  c.stroke();
}

export function drawGojoDomainImpact(c: Canvas, x: number, y: number, progress: number, direction: Facing, reduced: boolean): void {
  const t = unit(progress);
  if (t >= 1) return;
  const spread = easeOut(t * 1.3);
  const persistence = (1 - t) ** 0.78;
  const peak = decay(t, 0.06, 0.36);
  const size = (20 + 31 * spread) * (reduced ? 0.77 : 1);
  c.save();
  c.translate(x, y);
  c.scale(direction, 1);
  const opacity = c.globalAlpha;
  const glow = c.createRadialGradient(0, 0, 0, 0, 0, size * 1.38);
  glow.addColorStop(0, '#f6feffed');
  glow.addColorStop(0.24, '#effcffea');
  glow.addColorStop(0.53, '#addfff83');
  glow.addColorStop(0.85, '#6eb9ff32');
  glow.addColorStop(1, '#68a0ff00');
  c.globalAlpha = opacity * (peak * 0.61 + 0.23 * persistence) * (reduced ? 0.64 : 1);
  disc(c, 0, 0, size * 1.22, size * 1.38, glow);
  c.lineJoin = 'round';
  const count = reduced ? 7 : 19;
  const seed = Math.round(x * 0.43 + y * 1.1);
  for (let i = 0; i < count; i++) {
    const jitter = seed01(seed + i * 17);
    const angle = (i * TAU) / count + jitter * 0.4 + (reduced ? 0 : spread * 0.66);
    const breath = reduced ? 0.82 : 0.74 + 0.26 * Math.sin(t * (22 + jitter * 13) + i * 2.3);
    const ray = size * (0.48 + 0.72 * jitter) * breath;
    const dx = Math.cos(angle) * ray;
    const dy = Math.sin(angle) * ray;
    c.globalAlpha = opacity * persistence * (0.43 + jitter * 0.48) * (reduced ? 0.8 : 1);
    crackle(c, dx, dy, (seed01(seed + i * 17 + 3) - 0.5) * 0.71, 0.76 + peak * 1.31 + jitter * 0.68);
    if (!reduced && i % 2 === 0) {
      c.globalAlpha = opacity * persistence * (0.28 + jitter * 0.34);
      shard(c, dx * (0.8 + spread * 0.31), dy * (0.8 + spread * 0.38), dx * 0.36, dy * 0.36, 0.48, i % 4 === 0 ? white : ice);
    }
  }
  if (peak > 0.1) {
    c.globalAlpha = opacity * peak * (reduced ? 0.56 : 0.89);
    disc(c, 0, 0, size * 0.43, size * 0.63, white);
  }
  c.restore();
}
