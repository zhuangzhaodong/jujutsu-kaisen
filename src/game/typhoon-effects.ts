import { drawCrossStarburst, drawShockRing3D } from './limitless-sakuga';
import { drawGlowingSphere3D, SPHERE_3D_RED } from './sphere-3d';
import { decay, easeOut, seed01, shard, unit, type Canvas } from './technique-brush';
import type { Effect } from './types';

const FLOOR = 448;

function drawHomingRedSphere(c: Canvas, origin: { x: number; y: number }, head: { x: number; y: number }, t: number, reduced: boolean): void {
  const dx = head.x - origin.x;
  const dy = head.y - origin.y;
  const dist = Math.max(12, Math.hypot(dx, dy));
  const angle = Math.atan2(dy, dx);
  const fade = decay(t, 0.4, 0.6);

  c.save();
  // 1. Directional propulsion corridor connecting palm origin -> homing 3D Red orb.
  c.translate(origin.x, origin.y);
  c.rotate(angle);
  if (!reduced) c.globalCompositeOperation = 'lighter';
  const beam = c.createLinearGradient(0, 0, dist, 0);
  beam.addColorStop(0, '#ff183000');
  beam.addColorStop(0.35, '#ff183299');
  beam.addColorStop(0.85, '#ff6880eb');
  beam.addColorStop(1, '#ffffff');
  c.globalAlpha = fade * (reduced ? 0.65 : 0.92);
  c.fillStyle = beam;
  c.beginPath();
  c.moveTo(0, -10);
  c.lineTo(dist, -26);
  c.lineTo(dist + 18, 0);
  c.lineTo(dist, 26);
  c.lineTo(0, 10);
  c.closePath();
  c.fill();

  c.fillStyle = '#ffffff';
  c.beginPath();
  c.moveTo(8, -4);
  c.lineTo(dist, -11);
  c.lineTo(dist + 8, 0);
  c.lineTo(dist, 11);
  c.lineTo(8, 4);
  c.closePath();
  c.fill();

  const rings = reduced ? 2 : 4;
  for (let i = 0; i < rings; i++) {
    const frac = (i + 0.35) / rings;
    drawShockRing3D(c, dist * frac, 0, 12 + frac * 14, 24 + frac * 22, 0, '#ff1c36', '#ffffff', 3.2 * (1 - frac * 0.4), fade * 0.85);
  }
  c.restore();

  // 2. Blazing 3D Glowing Red Sphere streaking straight toward Blue!
  drawGlowingSphere3D(c, {
    x: head.x,
    y: head.y,
    radius: reduced ? 22 : 28,
    phase: t * 18,
    palette: SPHERE_3D_RED,
    reduced,
    rings: 4,
    sparks: 16,
    intensity: fade,
  });
}

function drawScorchedTrench(c: Canvas, startX: number, endX: number, fade: number, seed: number, reduced: boolean): void {
  const span = Math.abs(endX - startX);
  if (span < 18 || fade <= 0.02) return;
  const dir = endX >= startX ? 1 : -1;
  const segments = Math.min(24, Math.max(5, Math.ceil(span / 36)));

  c.save();
  c.translate(startX, FLOOR);
  c.scale(dir, 1);
  c.globalAlpha *= fade * (reduced ? 0.62 : 0.95);
  c.lineCap = 'round';
  c.lineJoin = 'round';

  // Glowing crimson-scorched earth corridor seared under the shockwave.
  const heat = c.createLinearGradient(0, -14, 0, 12);
  heat.addColorStop(0, '#ff183200');
  heat.addColorStop(0.5, '#ff264072');
  heat.addColorStop(1, '#32040c00');
  c.fillStyle = heat;
  c.fillRect(-10, -14, span + 28, 26);

  for (let i = 0; i < segments; i++) {
    const s = seed + i * 41.3;
    const x = (i / segments) * span;
    const w = 22 + seed01(s) * 28;
    const dip = 4 + seed01(s + 2) * 9;

    // Pitch-black shattered earth fissure + glowing scarlet crack highlight.
    c.strokeStyle = '#0c0408e8';
    c.lineWidth = 3.2 + seed01(s + 4) * 2.4;
    c.beginPath();
    c.moveTo(x - 6, 1);
    c.lineTo(x + w * 0.34, -dip * 0.52);
    c.lineTo(x + w * 0.68, dip * 0.72);
    c.lineTo(x + w, -1);
    c.moveTo(x + w * 0.34, -dip * 0.52);
    c.lineTo(x + w * 0.55, -dip * 1.45);
    c.stroke();

    c.strokeStyle = '#ff364ea8';
    c.lineWidth = 1.2;
    c.stroke();

    // High-velocity rock chunks & crimson embers blasted up from the ground!
    if (!reduced && i % 2 === 0) {
      const loft = 10 + seed01(s + 7) * 44 * (1 - fade * 0.35);
      const sz = 3 + seed01(s + 9) * 5.2;
      c.fillStyle = '#140912e8';
      c.strokeStyle = '#ff4b64aa';
      c.lineWidth = 0.9;
      c.beginPath();
      c.moveTo(x + w * 0.4, -loft);
      c.lineTo(x + w * 0.4 + sz * 1.1, -loft - sz * 0.75);
      c.lineTo(x + w * 0.4 + sz * 1.8, -loft + sz * 0.25);
      c.lineTo(x + w * 0.4 + sz * 0.5, -loft + sz * 0.95);
      c.closePath();
      c.fill();
      c.stroke();
    }
  }
  c.restore();
}

/**
 * Draws Gojo's Cursed Technique Reversal: Red — Full-Screen Crimson-White Repulsion Shockwave (全屏红白冲击波)
 * or homing 3D glowing Red sphere locking onto an active Blue orb to trigger Unlimited Hollow Purple.
 */
export function drawTyphoon(c: Canvas, fx: Effect, reduced: boolean): void {
  const t = unit(fx.progress);
  const fade = decay(t, 0.22, 0.78) ** 1.35;
  if (fade <= 0.01) return;

  const origin = fx.castOrigin ?? { x: fx.facing === 1 ? fx.x : fx.x + fx.w, y: fx.y + fx.h * 0.5 };
  if (fx.enhanced === true && fx.waveHead !== undefined) {
    drawHomingRedSphere(c, origin, fx.waveHead, t, reduced);
    return;
  }
  const leadX = fx.waveHead?.x ?? fx.waveContact?.x ?? (fx.facing === 1 ? fx.x + fx.w : fx.x);
  const length = Math.max(120, Math.abs(leadX - origin.x));
  const enhanced = fx.enhanced === true;
  const surge = easeOut(unit(t * 7.5));
  const pulse = reduced ? 1 : 0.92 + 0.14 * Math.sin(t * 92);
  const baseRadius = (enhanced ? 58 : 48) * (0.45 + 0.65 * surge) * (0.38 + 0.62 * fade) * pulse;
  const cel = reduced ? 0 : Math.floor(t * 36);

  // 1. Scorched shattered ground trench torn under the full-screen shockwave!
  drawScorchedTrench(c, origin.x - fx.facing * 20, leadX + fx.facing * 45, fade * 0.94, fx.id * 13, reduced);

  c.save();
  c.translate(origin.x, origin.y);
  c.scale(fx.facing, 1);

  // 2. Deep dark-crimson outer atmosphere shear corridor for fierce high-contrast combat weight.
  const outerH = baseRadius * 2.45;
  const atmos = c.createLinearGradient(0, -outerH, 0, outerH);
  atmos.addColorStop(0, '#5a001000');
  atmos.addColorStop(0.24, '#9e001872');
  atmos.addColorStop(0.5, '#ff142cc8');
  atmos.addColorStop(0.76, '#9e001872');
  atmos.addColorStop(1, '#5a001000');
  c.globalAlpha = fade * (reduced ? 0.65 : 0.94);
  c.fillStyle = atmos;
  c.fillRect(-16, -outerH, length + 86, outerH * 2);

  // 3. Pitch-black high-contrast anime manga ink-shear outline streaks flanking the crimson beam!
  if (!reduced) {
    c.globalAlpha = fade * 0.72;
    c.strokeStyle = '#120206';
    c.lineWidth = 3.2;
    for (const side of [-1, 1] as const) {
      c.beginPath();
      c.moveTo(-6, side * baseRadius * 0.52);
      const steps = 10;
      for (let i = 1; i <= steps; i++) {
        const u = i / steps;
        const jitter = (seed01(fx.id + cel * 19 + i * 7 + (side > 0 ? 100 : 0)) - 0.5) * baseRadius * 0.44;
        const flare = 0.75 + u * 0.62;
        c.lineTo(length * u + 22, side * (baseRadius * 1.18 * flare + jitter));
      }
      c.stroke();
    }
  }

  if (!reduced) c.globalCompositeOperation = 'lighter';

  // 4. Jagged roaring vermilion-crimson shockwave envelope tearing across the whole screen!
  const traceShockBeam = (halfH: number, jagScale: number, tipExt: number): void => {
    const steps = 14;
    c.beginPath();
    c.moveTo(-10, -halfH * 0.34);
    for (let i = 1; i <= steps; i++) {
      const u = i / steps;
      const spread = 0.72 + Math.sin(u * Math.PI * 0.65) * 0.58 + u * 0.36;
      const jag = (seed01(fx.id * 7 + cel * 23 + i * 13) - 0.45) * halfH * jagScale;
      c.lineTo(u * length, -(halfH * spread + jag));
    }
    // Blistering spearhead Mach shock nose!
    c.quadraticCurveTo(length + tipExt * 0.72, -halfH * 0.68, length + tipExt, 0);
    c.quadraticCurveTo(length + tipExt * 0.72, halfH * 0.68, length, halfH * 1.2);
    for (let i = steps - 1; i >= 1; i--) {
      const u = i / steps;
      const spread = 0.72 + Math.sin(u * Math.PI * 0.65) * 0.58 + u * 0.36;
      const jag = (seed01(fx.id * 11 + cel * 29 + i * 17) - 0.45) * halfH * jagScale;
      c.lineTo(u * length, halfH * spread + jag);
    }
    c.lineTo(-10, halfH * 0.34);
    c.closePath();
  };

  // Outer crimson energy torrent.
  const redGrad = c.createLinearGradient(0, 0, length + 80, 0);
  redGrad.addColorStop(0, '#ff4862');
  redGrad.addColorStop(0.28, '#ff122a');
  redGrad.addColorStop(0.75, '#e80b24');
  redGrad.addColorStop(1, '#ff526800');
  c.globalAlpha = fade * (reduced ? 0.78 : 0.96);
  c.fillStyle = redGrad;
  traceShockBeam(baseRadius * 1.18, reduced ? 0.14 : 0.38, 72);
  c.fill();

  // Mid rose-scarlet superheated sheath.
  c.globalAlpha = fade * (reduced ? 0.82 : 0.98);
  c.fillStyle = '#ff6b80';
  traceShockBeam(baseRadius * 0.78, reduced ? 0.08 : 0.24, 54);
  c.fill();

  // Blinding pure-white incandescent core torrent (红白冲击波的核心白光!).
  c.globalAlpha = fade;
  c.fillStyle = '#ffffff';
  traceShockBeam(baseRadius * 0.48, reduced ? 0.04 : 0.14, 38);
  c.fill();

  // 5. Supersonic 3D elliptical Mach-cone & sonic-boom shock rings blasting down the entire corridor!
  const ringCount = reduced ? 3 : 7;
  for (let i = 0; i < ringCount; i++) {
    const frac = (i + 0.18 + (reduced ? 0 : (t * 2.4) % 0.18)) / ringCount;
    if (frac > 1.02) continue;
    const rx = baseRadius * (0.26 + frac * 0.48);
    const ry = baseRadius * (1.05 + frac * 1.48);
    const xPos = frac * length;
    const ringAlpha = fade * (1 - frac * 0.45) * (reduced ? 0.65 : 0.92);
    drawShockRing3D(c, xPos, 0, rx, ry, 0, '#ff1832', '#ffffff', (4.6 - frac * 2.1) * fade + 0.9, ringAlpha);
  }

  // 6. High-velocity horizontal crimson & pure-white kinetic blast needles ripping across the full screen!
  const streakCount = reduced ? 6 : 24;
  for (let i = 0; i < streakCount; i++) {
    const s = fx.id * 19 + cel * 37 + i * 29.1;
    const sx = seed01(s) * (length + 40);
    const sy = (seed01(s + 3) * 2 - 1) * baseRadius * 2.15;
    const len = 56 + seed01(s + 5) * 145;
    c.globalAlpha = fade * (0.4 + seed01(s + 7) * 0.58);
    shard(c, sx, sy, len, (seed01(s + 9) - 0.5) * 10, 0.16 + seed01(s + 11) * 0.14, i % 2 === 0 ? '#ffffff' : '#ff2842');
  }

  // 7. Blinding fingertip muzzle starburst detonation at Gojo's hand!
  const muzzleFade = decay(t, 0, 0.52);
  if (muzzleFade > 0.02) {
    drawCrossStarburst(
      c,
      6,
      0,
      (reduced ? 90 : 190) * muzzleFade,
      (reduced ? 72 : 148) * muzzleFade,
      16 * muzzleFade,
      '#ff142c',
      '#ff9aa8',
      0,
      muzzleFade,
      reduced,
    );
    drawShockRing3D(c, 8, 0, 22 + (1 - muzzleFade) * 58, 48 + (1 - muzzleFade) * 116, 0, '#ff1832', '#ffffff', 5.5 * muzzleFade, muzzleFade);
  }

  // 8. Leading shockwave impact detonation wave!
  if (fx.waveContact !== undefined) {
    const cp = unit(fx.waveContact.progress);
    const burstFade = decay(cp, 0.05, 0.95) ** 1.35;
    const impactLocalX = (fx.waveContact.x - origin.x) * fx.facing;
    if (burstFade > 0.02) {
      const r = 34 + easeOut(cp * 1.4) * (reduced ? 90 : 165);
      drawShockRing3D(c, impactLocalX, 0, r * 0.65, r * 1.18, 0, '#ff142c', '#ffffff', 7.5 * burstFade, burstFade);
      drawCrossStarburst(c, impactLocalX, 0, r * 1.35, r * 0.95, 14, '#ff1830', '#ffb0bc', cp * 0.4, burstFade * 0.92, reduced);
    }
  }

  // Crackling jagged crimson-white repulsion arcs snapping along the core!
  if (!reduced) {
    c.strokeStyle = '#ffffff';
    c.lineWidth = 2.2;
    c.globalAlpha = fade * 0.85;
    for (let a = 0; a < 2; a++) {
      c.beginPath();
      c.moveTo(0, (a === 0 ? -1 : 1) * baseRadius * 0.25);
      for (let s = 1; s <= 10; s++) {
        const u = s / 10;
        const j = (seed01(fx.id + cel * 17 + a * 53 + s * 11) - 0.5) * baseRadius * 1.85;
        c.lineTo(length * u, j);
      }
      c.stroke();
    }
  }

  // Blazing 3D Glowing Red Sphere spearhead tearing forward down the shock corridor.
  const orbAlpha = fade * decay(t, 0.35, 0.48);
  if (orbAlpha > 0.03) {
    c.globalCompositeOperation = 'source-over';
    drawGlowingSphere3D(c, {
      x: Math.min(length, origin.x === leadX ? 64 : length),
      y: 0,
      radius: Math.max(16, baseRadius * 0.48),
      phase: t * 20,
      palette: SPHERE_3D_RED,
      reduced,
      rings: 3,
      sparks: 12,
      intensity: orbAlpha,
    });
  }

  c.restore();
}
