import { GOJO_DOMAIN_IMPACT_END } from './gojo-domain-field';
import { decay, disc, easeOut, seed01, shard, TAU, unit, type Canvas } from './technique-brush';
import type { BattleState, Effect } from './types';

export const LIMITLESS_SHIELD_RADIUS = 62;
export const LIMITLESS_SHIELD_OFFSET_Y = -56;

function drawGeodesicFacet(c: Canvas, cx: number, cy: number, radius: number, rot: number, alpha: number): void {
  c.save();
  c.translate(cx, cy);
  c.rotate(rot);
  c.globalAlpha *= alpha;
  c.strokeStyle = '#b8f3ff';
  c.lineWidth = 1.2;
  c.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    const px = Math.cos(a) * radius;
    const py = Math.sin(a) * radius;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
  c.stroke();
  c.restore();
}

/**
 * Draws Gojo's always-active Limitless spherical barrier (无下限球形护盾),
 * flaring vividly when deflecting incoming projectiles.
 */
export function drawInfinityShield(c: Canvas, state: BattleState, reduced: boolean): void {
  if (state.config.heroId !== 'gojo' || state.player.hp <= 0) return;
  const { player, frame, effects } = state;
  // Hide during warp streaks and active Unlimited Void slash/impact blitz; fade back cleanly during dismissal.
  if (player.movement?.kind === 'flyby') return;
  if (player.pose?.skill?.id === 'gojo-domain') {
    const domainAge = player.pose.frame - player.pose.startup;
    if (domainAge > 0 && domainAge < GOJO_DOMAIN_IMPACT_END) return;
  }

  const cx = player.x;
  const cy = player.y + LIMITLESS_SHIELD_OFFSET_Y;
  const guardFx = effects.find((fx) => fx.kind === 'guard' && fx.skillId === 'gojo-infinity');
  const flare = guardFx === undefined ? 0 : decay(guardFx.progress, 0.04, 0.96) ** 1.35;
  const activeGuard = player.guard > 0 ? 0.55 : 0;
  const boost = Math.max(flare, activeGuard);
  const pulse = reduced ? 0 : Math.sin(frame * 0.055);
  const r = LIMITLESS_SHIELD_RADIUS + boost * 4.5 + pulse * 1.1;

  c.save();
  if (!reduced) c.globalCompositeOperation = 'lighter';

  // 1. Subtle 3D Fresnel spherical shell (completely transparent center -> glowing ice-blue spherical rim).
  const shell = c.createRadialGradient(cx - r * 0.22, cy - r * 0.24, r * 0.14, cx, cy, r);
  shell.addColorStop(0, '#9cecff00');
  shell.addColorStop(0.62, '#62ccff08');
  shell.addColorStop(0.84, boost > 0.05 ? '#7ae4ff4c' : '#66cbff24');
  shell.addColorStop(0.95, boost > 0.05 ? '#dffaffc4' : '#b2eeff62');
  shell.addColorStop(1, '#4ea8ff00');
  disc(c, cx, cy, r, r, shell);

  // 2. Crisp spherical perimeter rim.
  c.globalAlpha = (reduced ? 0.3 : 0.44) + boost * 0.52;
  c.strokeStyle = boost > 0.15 ? '#e4fcff' : '#8ce4ff';
  c.lineWidth = 1.4 + boost * 2.1;
  c.beginPath();
  c.arc(cx, cy, r * 0.97, 0, TAU);
  c.stroke();

  // Outer faint refractive halo ring.
  c.globalAlpha = (reduced ? 0.16 : 0.24) + boost * 0.36;
  c.strokeStyle = '#47a6ff';
  c.lineWidth = 3.2 + boost * 3.4;
  c.beginPath();
  c.arc(cx, cy, r * 1.01, 0, TAU);
  c.stroke();

  // 3. 3D spherical meridian & specular glass reflections so it unmistakably reads as a 3D sphere.
  const drift = reduced ? 0.3 : frame * 0.018;
  c.globalAlpha = (reduced ? 0.2 : 0.34) + boost * 0.38;
  c.strokeStyle = '#d6f9ff';
  c.lineWidth = 1.15 + boost * 0.7;
  c.beginPath();
  c.arc(cx, cy, r * 0.89, -Math.PI * 0.82, -Math.PI * 0.36);
  c.stroke();
  c.beginPath();
  c.arc(cx, cy, r * 0.89, Math.PI * 0.12, Math.PI * 0.42);
  c.stroke();

  // Equatorial curved space-refraction latitude line.
  c.globalAlpha = (reduced ? 0.12 : 0.2) + boost * 0.32;
  c.strokeStyle = '#7ad8ff';
  c.lineWidth = 1.05;
  c.beginPath();
  c.ellipse(cx, cy, r * 0.96, r * 0.28, Math.sin(drift) * 0.22 - 0.18, 0, TAU);
  c.stroke();

  if (!reduced) {
    c.beginPath();
    c.ellipse(cx, cy, r * 0.32, r * 0.96, 0.22 + Math.cos(drift * 0.8) * 0.14, 0, TAU);
    c.stroke();

    // Subtle orbiting spatial distortion motes gliding along the spherical skin.
    for (let i = 0; i < 4; i++) {
      const a = drift * (i % 2 === 0 ? 1.4 : -1.1) + (i * TAU) / 4;
      const mx = cx + Math.cos(a) * r * 0.93;
      const my = cy + Math.sin(a) * r * 0.72;
      c.globalAlpha = 0.28 + boost * 0.45 + 0.15 * Math.sin(frame * 0.12 + i * 2);
      disc(c, mx, my, 1.8 + boost * 1.4, 1.8 + boost * 1.4, '#e6fcff');
    }
  }

  // 4. Geodesic lattice surge across the dome on deflection!
  if (flare > 0.05) {
    drawGeodesicFacet(c, cx, cy, r * 0.78, drift * 0.5, flare * 0.46);
    if (!reduced) drawGeodesicFacet(c, cx, cy, r * 0.56, -drift * 0.6 + 0.52, flare * 0.34);
  }

  c.restore();
}

/**
 * Draws the sharp directional spatial-deflection ripple right on the sphere surface where a projectile bounces off!
 */
export function drawInfinityDeflect(c: Canvas, fx: Effect, reduced: boolean): void {
  const t = unit(fx.progress);
  if (t >= 1) return;
  const expand = easeOut(t * 1.35);
  const fade = decay(t, 0.08, 0.92) ** 1.35;
  const cx = fx.x + fx.w * 0.5;
  const cy = fx.y + fx.h * 0.5;
  const px = fx.impactPoint?.x ?? cx + fx.facing * LIMITLESS_SHIELD_RADIUS;
  const py = fx.impactPoint?.y ?? cy;
  const normal = Math.atan2(py - cy, px - cx);

  c.save();
  if (!reduced) c.globalCompositeOperation = 'lighter';

  // Concentric tangential impact ripples blooming along the curved shield surface.
  c.save();
  c.translate(px, py);
  c.rotate(normal);

  const rx = 6 + expand * (reduced ? 18 : 28);
  const ry = 14 + expand * (reduced ? 34 : 52);
  c.globalAlpha = fade * (reduced ? 0.7 : 0.96);
  c.strokeStyle = '#62d0ff';
  c.lineWidth = 4.6 * (1 - t) + 1;
  c.beginPath();
  c.ellipse(0, 0, rx, ry, 0, 0, TAU);
  c.stroke();

  c.strokeStyle = '#ffffff';
  c.lineWidth = 2.1 * (1 - t) + 0.6;
  c.beginPath();
  c.ellipse(0, 0, rx * 0.78, ry * 0.82, 0, 0, TAU);
  c.stroke();

  // Blinding point flash at the contact surface.
  const flashR = (16 + expand * 28) * (1 - t * 0.5);
  const glare = c.createRadialGradient(0, 0, 1, 0, 0, flashR);
  glare.addColorStop(0, '#ffffff');
  glare.addColorStop(0.36, '#a8f2ffdd');
  glare.addColorStop(1, '#3c98ff00');
  disc(c, 0, 0, flashR, flashR * 1.3, glare);

  // Deflection energy sparks spraying outward along the rebound hemisphere.
  const count = reduced ? 4 : 11;
  for (let i = 0; i < count; i++) {
    const s = fx.id * 17 + i * 29.3;
    const spread = (seed01(s) - 0.5) * 2.1;
    const dist = 8 + expand * (26 + seed01(s + 3) * 48);
    const dx = Math.cos(spread) * dist;
    const dy = Math.sin(spread) * dist;
    c.globalAlpha = fade * (0.55 + seed01(s + 5) * 0.45);
    shard(c, dx * 0.55, dy * 0.55, dx * 0.65, dy * 0.65, 0.36, i % 2 === 0 ? '#ffffff' : '#7ae3ff');
  }

  c.restore();
  c.restore();
}
