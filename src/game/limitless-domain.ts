import {
  GOJO_DOMAIN_ACTIVE_FRAMES,
  GOJO_DOMAIN_BLITZ_START,
  GOJO_DOMAIN_FLASH_END,
  GOJO_DOMAIN_IMPACT_END,
  GOJO_DOMAIN_IMPACT_START,
  GOJO_DOMAIN_VISUAL_FRAMES,
} from './gojo-domain-field';
import { drawCrossStarburst, drawShockRing3D } from './limitless-sakuga';
import { decay, disc, easeOut, seed01, shard, TAU, unit, type Canvas } from './technique-brush';
import type { DomainSlash, Effect, Facing } from './types';

const FLOOR = 448;

/**
 * Draws the luminous cosmic seal aura spiraling around Gojo's crossed two-finger seal (结印).
 */
export function drawGojoDomainCharge(c: Canvas, t: number, reduced: boolean): void {
  const gather = easeOut((t - 0.1) / 0.85);
  if (gather <= 0.01) return;

  c.save();
  if (!reduced) c.globalCompositeOperation = 'lighter';

  // Swirling sapphire-white infinite information threads converging into Gojo's crossed fingers.
  const count = reduced ? 4 : 10;
  for (let i = 0; i < count; i++) {
    const s = i * 23.7 + 11;
    const cycle = (t * 2.4 + seed01(s)) % 1;
    const a = (i / count) * TAU + t * (reduced ? 0.5 : 4.2);
    const reach = (18 + seed01(s + 3) * (reduced ? 32 : 58)) * (1 - cycle * 0.85);
    const px = Math.cos(a) * reach;
    const py = Math.sin(a) * reach * 0.85;
    c.globalAlpha = gather * Math.sin(cycle * Math.PI) * 0.85;
    shard(c, px, py, -Math.cos(a) * (10 + cycle * 16), -Math.sin(a) * (10 + cycle * 16), 0.16, i % 2 === 0 ? '#ffffff' : '#58beff');
  }

  // Miniature spinning dark-void pupil + white-blue ring right at the crossed fingers.
  const sealR = 5 + gather * 9;
  drawShockRing3D(c, 0, 0, sealR * 1.9, sealR * 0.72, -0.35 + t * 2.4, '#2a8aff', '#d8f8ff', 1.8, gather * 0.9);
  disc(c, 0, 0, sealR * 0.45, sealR * 0.45, '#ffffff');

  // Starlight surge right as the seal finishes (t 0.78..1.00 -> 蓝白星光闪白 buildup!).
  if (t > 0.76) {
    const surge = unit((t - 0.76) / 0.24);
    drawCrossStarburst(c, 0, 0, 48 + surge * 135, 34 + surge * 92, 6 + surge * 10, '#2a8cff', '#c4f4ff', 0, surge, reduced);
  }
  c.restore();
}

function drawMonochromeSingularity(c: Canvas, cx: number, cy: number, age: number, alpha: number, reduced: boolean): void {
  const pulse = reduced ? 1 : 0.97 + 0.04 * Math.sin(age * 0.18);
  const coreR = (reduced ? 58 : 74) * pulse;
  const spin = reduced ? 0.2 : age * 0.032;

  c.save();
  c.translate(cx, cy);
  c.globalAlpha *= alpha;

  // Blinding white gravitational accretion bloom behind the black hole.
  if (!reduced) c.globalCompositeOperation = 'lighter';
  const bloom = c.createRadialGradient(0, 0, coreR * 0.78, 0, 0, coreR * 3.4);
  bloom.addColorStop(0, '#ffffff');
  bloom.addColorStop(0.24, '#e8f4ffe0');
  bloom.addColorStop(0.52, '#78b8ff52');
  bloom.addColorStop(0.8, '#2048aa1c');
  bloom.addColorStop(1, '#00000000');
  disc(c, 0, 0, coreR * 3.4, coreR * 2.5, bloom);

  // Tilted stark monochrome accretion rings & infinite starlight rays.
  drawShockRing3D(c, 0, 0, coreR * 2.85, coreR * 0.62, -0.22 + Math.sin(spin) * 0.05, '#a8cfff', '#ffffff', 3.4, 0.92);
  drawShockRing3D(c, 0, 0, coreR * 2.05, coreR * 0.44, 0.34 - Math.cos(spin) * 0.04, '#d8eaff', '#ffffff', 2.1, 0.78);
  if (!reduced) {
    drawShockRing3D(c, 0, 0, coreR * 3.6, coreR * 0.92, -0.08, '#ffffff', '#c8e4ff', 1.4, 0.42);
  }

  // Stark pitch-black event horizon disc with razor-bright pure-white rim!
  c.globalCompositeOperation = 'source-over';
  disc(c, 0, 0, coreR, coreR, '#020205');
  c.strokeStyle = '#ffffff';
  c.lineWidth = reduced ? 2.4 : 3.8;
  c.beginPath();
  c.arc(0, 0, coreR * 1.01, 0, TAU);
  c.stroke();

  // Sharp horizontal accretion crescent flare slicing across the event horizon.
  if (!reduced) c.globalCompositeOperation = 'lighter';
  drawCrossStarburst(c, 0, 0, coreR * 3.8, coreR * 1.45, coreR * 0.14, '#88c4ff', '#ffffff', -0.14, 0.85, reduced);
  c.restore();
}

function drawSpatialRiftCracks(c: Canvas, left: number, width: number, height: number, age: number, alpha: number, seed: number, reduced: boolean): void {
  const count = reduced ? 6 : 15;
  const cx = left + width * 0.5;
  const cy = height * 0.44;

  c.save();
  c.globalAlpha *= alpha;

  for (let i = 0; i < count; i++) {
    const s = seed + i * 43.1;
    const angle = (i / count) * TAU + (seed01(s) - 0.5) * 0.3;
    const startR = 86 + seed01(s + 2) * 58;
    const reach = 220 + seed01(s + 4) * 390;
    const jitterScale = 16 + seed01(s + 6) * 26;
    const vx = Math.cos(angle);
    const vy = Math.sin(angle) * 0.72;
    const nx = -vy;
    const ny = vx;
    const step = reduced ? 0 : Math.floor(age * 0.08);
    const pts: Array<readonly [number, number]> = [[cx + vx * startR, cy + vy * startR]];
    for (let seg = 1; seg <= 5; seg++) {
      const u = seg / 5;
      const dist = startR + (reach - startR) * u;
      const jag = (seed01(s + seg * 11 + step) - 0.5) * jitterScale * (0.45 + u * 0.9);
      pts.push([cx + vx * dist + nx * jag, cy + vy * dist + ny * jag]);
    }

    const traceTaperedRift = (widthScale: number): void => {
      const first = pts[0];
      const last = pts[pts.length - 1];
      if (first === undefined || last === undefined) return;
      c.beginPath();
      c.moveTo(first[0], first[1]);
      for (let k = 1; k < pts.length - 1; k++) {
        const pt = pts[k];
        if (pt === undefined) continue;
        const t = k / (pts.length - 1);
        const w = Math.sin(t * Math.PI) * widthScale;
        c.lineTo(pt[0] + nx * w, pt[1] + ny * w);
      }
      c.lineTo(last[0], last[1]);
      for (let k = pts.length - 2; k >= 1; k--) {
        const pt = pts[k];
        if (pt === undefined) continue;
        const t = k / (pts.length - 1);
        const w = Math.sin(t * Math.PI) * widthScale;
        c.lineTo(pt[0] - nx * w, pt[1] - ny * w);
      }
      c.closePath();
    };

    // Soft glowing electric-ice atmospheric aura around each organic spatial tear.
    if (!reduced) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = alpha * 0.36;
      c.fillStyle = i % 3 === 0 ? '#5ec0ff' : '#d6eeff';
      traceTaperedRift(8 + seed01(s + 9) * 7);
      c.fill();
      c.restore();
    }

    // Tapered pitch-black spatial fracture + razor incandescent white fissure core!
    c.globalAlpha = alpha * 0.94;
    c.fillStyle = '#020205';
    traceTaperedRift(5.2 + seed01(s + 9) * 4.5);
    c.fill();

    if (!reduced) c.globalCompositeOperation = 'lighter';
    c.globalAlpha = alpha * 0.96;
    c.fillStyle = i % 3 === 0 ? '#bfe6ff' : '#ffffff';
    traceTaperedRift(1.9 + seed01(s + 13) * 1.8);
    c.fill();
    c.globalCompositeOperation = 'source-over';

    // Sharp micro-fork splinter tearing off mid-rift!
    const mid = pts[2];
    if (!reduced && mid !== undefined && i % 2 === 0) {
      const forkLen = 36 + seed01(s + 19) * 62;
      const side = i % 4 === 0 ? 1 : -1;
      shard(c, mid[0], mid[1], (vx * 0.65 + nx * side * 0.75) * forkLen, (vy * 0.65 + ny * side * 0.75) * forkLen, 0.14, '#e6f5ff');
    }
  }

  // Drifting monochrome starlight dust streaks across the void.
  if (!reduced) {
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 40; i++) {
      const s = seed + 301 + i * 19.7;
      const sx = left + ((seed01(s) * width + age * (0.9 + seed01(s + 2) * 1.7)) % width);
      const sy = 54 + seed01(s + 3) * (FLOOR - 58);
      const len = 8 + seed01(s + 5) * 30;
      c.globalAlpha = alpha * (0.25 + 0.55 * Math.abs(Math.sin(age * 0.08 + i)));
      shard(c, sx, sy, len, -len * 0.14, 0.12, i % 4 === 0 ? '#9cdbff' : '#ffffff');
    }
  }
  c.restore();
}

/**
 * Draws the Unlimited Void world backdrop:
 * Black-and-White Rift Singularity Space (黑白裂隙奇点空间) with giant white-rimmed black-hole singularity,
 * stark monochrome spatial rifts, minimalist reflective void floor line, and fading dissolution during dismissal.
 */
export function drawGojoDomainBackdrop(c: Canvas, fx: Effect, camera: number, width: number, height: number, reduced: boolean): void {
  const age = Math.round(unit(fx.progress) * GOJO_DOMAIN_VISUAL_FRAMES);
  if (age >= GOJO_DOMAIN_VISUAL_FRAMES || age < 4) return;

  // Fade in through starlight flash (4..14), hold stark during blitz (14..102), fade smoothly out during dismissal (116..146).
  let alpha = 1;
  if (age < GOJO_DOMAIN_FLASH_END) {
    alpha = unit((age - 4) / (GOJO_DOMAIN_FLASH_END - 4));
  } else if (age >= GOJO_DOMAIN_IMPACT_START && age < GOJO_DOMAIN_IMPACT_END) {
    alpha = 0.25;
  } else if (age >= GOJO_DOMAIN_IMPACT_END) {
    alpha = decay(age, GOJO_DOMAIN_IMPACT_END, GOJO_DOMAIN_ACTIVE_FRAMES - GOJO_DOMAIN_IMPACT_END) ** 1.25;
  }
  if (alpha <= 0.01) return;

  const left = camera - 70;
  const spanW = width + 140;
  const cx = camera + width * 0.5;
  const cy = height * 0.44;

  c.save();

  // 1. Pitch-black Unlimited Void abyss covering the entire arena backdrop.
  c.globalAlpha = alpha * (reduced ? 0.92 : 0.98);
  const bg = c.createRadialGradient(cx, cy, 40, cx, cy, width * 0.85);
  bg.addColorStop(0, '#0f1422');
  bg.addColorStop(0.38, '#05060c');
  bg.addColorStop(1, '#020206');
  c.fillStyle = bg;
  c.fillRect(left, -50, spanW, height + 100);

  // 2. Jagged Black-and-White Spatial Rift Cracks (黑白裂隙).
  drawSpatialRiftCracks(c, left, spanW, height, age, alpha * (reduced ? 0.68 : 0.95), fx.id * 17, reduced);

  // 3. Giant Iconic White-Rimmed Black-Hole Singularity centered behind the arena horizon (clear of top HUD!).
  drawMonochromeSingularity(c, cx, cy, age, alpha, reduced);

  // Top-edge dark cosmic gradient strip so the top HUD wave/boss header remains razor-legible.
  const hudShade = c.createLinearGradient(0, 0, 0, 96);
  hudShade.addColorStop(0, '#020309e0');
  hudShade.addColorStop(0.65, '#02030966');
  hudShade.addColorStop(1, '#02030900');
  c.globalAlpha = alpha;
  c.fillStyle = hudShade;
  c.fillRect(left, -20, spanW, 116);

  // 4. Stark minimalist white-on-black void floor plane so combat footing remains crystal-clear.
  c.globalAlpha = alpha * 0.9;
  const floorGrad = c.createLinearGradient(0, FLOOR, 0, height + 40);
  floorGrad.addColorStop(0, '#090b14');
  floorGrad.addColorStop(1, '#020206');
  c.fillStyle = floorGrad;
  c.fillRect(left, FLOOR, spanW, height - FLOOR + 60);

  c.strokeStyle = '#ffffffcc';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(left, FLOOR + 1);
  c.lineTo(left + spanW, FLOOR + 1);
  c.stroke();

  // Subtle perspective infinity lines radiating across the black void floor.
  if (!reduced) {
    c.strokeStyle = '#ffffff26';
    c.lineWidth = 1;
    for (let i = -6; i <= 6; i++) {
      c.beginPath();
      c.moveTo(cx + i * 56, FLOOR + 1);
      c.lineTo(cx + i * 165, height + 30);
      c.stroke();
    }
  }

  c.restore();
}

function drawSingleDomainSlash(c: Canvas, slash: DomainSlash, age: number, reduced: boolean): void {
  const localAge = age - slash.born;
  if (localAge < 0 || localAge > 36) return;
  const t = localAge / 36;
  const fade = decay(t, 0.08, 0.92) ** 1.35;
  const snap = easeOut(unit(t * 7));

  c.save();

  // 1. High-speed monochrome teleport flash-step streak connecting Gojo's previous blink -> new blink!
  const dashFade = decay(t, 0, 0.45);
  if (dashFade > 0.02) {
    if (!reduced) c.globalCompositeOperation = 'lighter';
    const streak = c.createLinearGradient(slash.fromX, slash.fromY - 46, slash.toX, slash.toY - 46);
    streak.addColorStop(0, '#ffffff00');
    streak.addColorStop(0.55, '#9ce4ff88');
    streak.addColorStop(1, '#ffffffea');
    c.globalAlpha = dashFade * (reduced ? 0.55 : 0.9);
    c.strokeStyle = streak;
    c.lineWidth = (reduced ? 3 : 7) * dashFade;
    c.beginPath();
    c.moveTo(slash.fromX, slash.fromY - 46);
    c.lineTo(slash.toX, slash.toY - 46);
    c.stroke();

    // Stark ghost afterimage silhouette flare at departure point!
    const ghostR = 26 * dashFade;
    disc(c, slash.fromX, slash.fromY - 46, ghostR * 0.6, ghostR * 1.4, '#dff6ff55');
  }

  // 2. Razor-sharp Black-and-White Spatial Rift Slash cutting straight through the target!
  const len = slash.length * (0.45 + 0.55 * snap);
  const thickness = (reduced ? 5 : 10.5) * (1 - t * 0.65) + 1.2;

  c.translate(slash.x, slash.y);
  c.rotate(slash.angle);

  // Savage pitch-black spatial tear rim behind the pure-white blade slash!
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = fade * 0.94;
  c.fillStyle = '#030308';
  c.beginPath();
  c.moveTo(-len * 0.58, 0);
  c.quadraticCurveTo(0, -thickness * 1.45, len * 0.58, 0);
  c.quadraticCurveTo(0, thickness * 1.45, -len * 0.58, 0);
  c.closePath();
  c.fill();

  // Blinding pure-white spatial slash core + cyan edge glow!
  if (!reduced) c.globalCompositeOperation = 'lighter';
  c.globalAlpha = fade;
  c.fillStyle = '#7ad4ff';
  c.beginPath();
  c.moveTo(-len * 0.54, 0);
  c.quadraticCurveTo(0, -thickness * 0.95, len * 0.54, 0);
  c.quadraticCurveTo(0, thickness * 0.95, -len * 0.54, 0);
  c.closePath();
  c.fill();

  c.fillStyle = '#ffffff';
  c.beginPath();
  c.moveTo(-len * 0.5, 0);
  c.quadraticCurveTo(0, -thickness * 0.44, len * 0.5, 0);
  c.quadraticCurveTo(0, thickness * 0.44, -len * 0.5, 0);
  c.closePath();
  c.fill();

  // Sharp white-cyan cross glint right at the slash intersection center!
  if (t < 0.42) {
    const p = 1 - t / 0.42;
    drawCrossStarburst(c, 0, 0, (reduced ? 38 : 78) * p, (reduced ? 22 : 44) * p, 5, '#4db4ff', '#ffffff', -slash.angle, p, reduced);
  }

  c.restore();
}

/**
 * Renders Unlimited Void's world-space instant-blink multi-slash barrage (黑白裂隙奇点空间瞬身连斩).
 */
export function drawGojoDomainRelease(c: Canvas, fx: Effect, reduced: boolean): void {
  const age = Math.round(unit(fx.progress) * GOJO_DOMAIN_VISUAL_FRAMES);
  if (age < GOJO_DOMAIN_BLITZ_START || age >= GOJO_DOMAIN_IMPACT_START) return;
  const slashes = fx.domainSlashes;
  if (slashes === undefined || slashes.length === 0) return;

  for (const slash of slashes) {
    drawSingleDomainSlash(c, slash, age, reduced);
  }
}

export function drawGojoDomainImpact(c: Canvas, x: number, y: number, progress: number, direction: Facing, reduced: boolean): void {
  const t = unit(progress);
  if (t >= 1) return;
  const spread = easeOut(t * 1.45);
  const fade = (1 - t) ** 1.35;
  const size = (26 + 44 * spread) * (reduced ? 0.72 : 1);

  c.save();
  c.translate(x, y);
  c.scale(direction, 1);

  // High-contrast monochrome spatial cross-slash impact!
  c.globalAlpha = fade * 0.92;
  shard(c, -size * 0.7, -size * 0.52, size * 1.5, size * 1.05, 0.34, '#05050a');
  shard(c, -size * 0.6, size * 0.48, size * 1.3, -size * 0.98, 0.28, '#05050a');

  if (!reduced) c.globalCompositeOperation = 'lighter';
  c.globalAlpha = fade;
  shard(c, -size * 0.62, -size * 0.46, size * 1.34, size * 0.94, 0.16, '#ffffff');
  shard(c, -size * 0.52, size * 0.42, size * 1.15, -size * 0.86, 0.14, '#9ce4ff');
  drawCrossStarburst(c, 0, 0, size * 1.1, size * 0.72, 6, '#3ca0ff', '#ffffff', 0.22, fade, reduced);
  c.restore();
}
