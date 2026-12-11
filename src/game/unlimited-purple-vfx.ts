import { drawOrbitalBridge, drawPurpleExplosion } from './hollow-purple-burst';
import { drawSphereCrackle } from './hollow-purple-crackle';
import { drawCrossStarburst, drawShockRing3D, drawSpeedLines } from './limitless-sakuga';
import { drawGlowingSphere3D, SPHERE_3D_BLUE, SPHERE_3D_PURPLE, SPHERE_3D_RED } from './sphere-3d';
import { decay, disc, easeOut, seed01, shard, TAU, unit, type Canvas } from './technique-brush';
import type { BattleState, Effect } from './types';

export const GOJO_BLUE_ORB_LINGER = 175;
export const UNLIMITED_PURPLE_FUSION_FRAMES = 28;
export const UNLIMITED_PURPLE_TOTAL_FRAMES = 92;

const FLOOR = 448;

function orbCenter(fx: Effect): { cx: number; cy: number } {
  return {
    cx: fx.castOrigin?.x ?? fx.x + fx.w * 0.5,
    cy: fx.castOrigin?.y ?? fx.y + fx.h * 0.5,
  };
}

/**
 * Renders the lingering 3D Glowing Blue Sphere suspended in midair after Lapse Blue finishes pulling.
 * Casting Reversal Red toward this sphere triggers midair collision -> Unlimited Hollow Purple.
 */
export function drawHoveringBlueOrb(c: Canvas, fx: Effect, reduced: boolean): void {
  const t = unit(fx.progress);
  const { cx, cy } = orbCenter(fx);
  const enter = easeOut(t * 9);
  const exit = decay(t, 0.88, 0.12);
  if (exit <= 0.01) return;

  const locked = fx.enhanced === true;
  const bob = reduced ? 0 : Math.sin(t * TAU * 4.2) * 6;
  const pulse = reduced ? 1 : 1 + 0.08 * Math.sin(t * TAU * 10);
  const radius = (locked ? 40 : 33) * enter * exit * pulse;
  const age = t * GOJO_BLUE_ORB_LINGER;

  c.save();
  c.translate(cx, cy + bob);

  // Subtle inward gravity motes signaling the active Blue locus.
  if (!reduced) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 8; i++) {
      const cycle = (t * 4.5 + i / 8) % 1;
      const a = i * (TAU / 8) + age * 0.08;
      const rIn = radius * (2.6 - cycle * 1.75);
      c.globalAlpha = Math.sin(cycle * Math.PI) * exit * (locked ? 0.85 : 0.56);
      shard(c, Math.cos(a) * rIn, Math.sin(a) * rIn * 0.78, -Math.cos(a) * 14, -Math.sin(a) * 11, 0.24, locked && i % 2 === 0 ? '#ff6a86' : '#7aeaff');
    }
    c.restore();
  }

  // 3D Glowing Blue Energy Sphere suspended midair.
  drawGlowingSphere3D(c, {
    x: 0,
    y: 0,
    radius,
    phase: age * (locked ? -0.28 : -0.14),
    palette: SPHERE_3D_BLUE,
    reduced,
    rings: locked ? 4 : 3,
    sparks: locked ? 18 : 12,
    intensity: exit,
  });

  if (locked) {
    if (!reduced) c.globalCompositeOperation = 'lighter';
    drawShockRing3D(c, 0, 0, radius * 1.65, radius * 0.62, age * 0.09, '#ff4568', '#c6f6ff', 2.4, exit * 0.86);
    drawSphereCrackle(c, { x: 0, y: 0, radius: radius * 1.15, tick: age, seed: fx.id + 17, power: 0.9, reduced });
  }

  c.restore();
}

/**
 * World-layer backdrop for Unlimited Hollow Purple: dark gravity compression + full-map scorched earth blast.
 */
export function drawUnlimitedPurpleBackdrop(c: Canvas, fx: Effect, camera: number, w: number, h: number, reduced: boolean): void {
  const age = unit(fx.progress) * UNLIMITED_PURPLE_TOTAL_FRAMES;
  const { cx, cy } = orbCenter(fx);

  c.save();
  if (age <= UNLIMITED_PURPLE_FUSION_FRAMES) {
    // Sky dims into dramatic high-contrast singularity space around the colliding spheres.
    const t = easeOut(age / UNLIMITED_PURPLE_FUSION_FRAMES);
    const veil = c.createRadialGradient(cx, cy, 38, cx, cy, w * 0.95);
    veil.addColorStop(0, '#12032ecc');
    veil.addColorStop(0.55, '#070316d6');
    veil.addColorStop(1, '#04020ce8');
    c.globalAlpha = t * (reduced ? 0.56 : 0.84);
    c.fillStyle = veil;
    c.fillRect(camera - 40, -20, w + 80, h + 40);
    c.restore();
    return;
  }

  // Full-map apocalyptic violet-white explosion dome & scorched earth fissures!
  const bt = unit((age - UNLIMITED_PURPLE_FUSION_FRAMES) / (UNLIMITED_PURPLE_TOTAL_FRAMES - UNLIMITED_PURPLE_FUSION_FRAMES));
  const fade = decay(bt, 0.06, 0.94) ** 1.32;
  const domeR = 140 + easeOut(bt * 1.38) * (reduced ? 720 : 1280);

  if (!reduced) c.globalCompositeOperation = 'lighter';
  const dome = c.createRadialGradient(cx, cy, domeR * 0.08, cx, cy, domeR);
  dome.addColorStop(0, '#ffffff');
  dome.addColorStop(0.24, '#f8c8ffeb');
  dome.addColorStop(0.54, '#be36ffc8');
  dome.addColorStop(0.84, '#4c0ca86e');
  dome.addColorStop(1, '#1a044200');
  c.globalAlpha = fade * (reduced ? 0.44 : 0.86);
  disc(c, cx, cy, domeR, domeR * 0.92, dome);

  // Full-floor violet crack scars & blasted rock rubble across visible ground.
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = fade * (reduced ? 0.55 : 0.9);
  const startX = camera - 30;
  const count = reduced ? 8 : 22;
  const span = w + 60;
  for (let i = 0; i < count; i++) {
    const s = fx.id * 19 + i * 37.3;
    const gx = startX + (i / count) * span + seed01(s) * 28;
    const crackW = 24 + seed01(s + 2) * 34;
    c.strokeStyle = i % 2 === 0 ? '#16042ee0' : '#df6bffb0';
    c.lineWidth = i % 2 === 0 ? 3.2 : 1.5;
    c.beginPath();
    c.moveTo(gx, FLOOR + 2);
    c.lineTo(gx + crackW * 0.4, FLOOR - 6 - seed01(s + 4) * 10);
    c.lineTo(gx + crackW, FLOOR + 1);
    c.stroke();

    if (!reduced && i % 2 === 1) {
      const loft = (8 + seed01(s + 6) * 68) * easeOut(bt * 1.7) * (1 - bt * 0.35);
      const sz = 4 + seed01(s + 8) * 7;
      c.fillStyle = '#140624';
      c.fillRect(gx + 6, FLOOR - loft, sz, sz * 0.8);
    }
  }
  c.restore();
}

/**
 * World-layer 3D sphere VFX for Unlimited Hollow Purple:
 * Phase 1: Hovering Blue + Flying Red 3D orbs spiral-fuse into a blazing 3D Hollow Purple core.
 * Phase 2: Full-map expanding 3D Glowing Hollow Purple nuclear sphere explosion.
 */
export function drawUnlimitedPurpleWorld(c: Canvas, fx: Effect, reduced: boolean): void {
  const age = unit(fx.progress) * UNLIMITED_PURPLE_TOTAL_FRAMES;
  const { cx, cy } = orbCenter(fx);

  c.save();
  if (age <= UNLIMITED_PURPLE_FUSION_FRAMES) {
    const t = unit(age / UNLIMITED_PURPLE_FUSION_FRAMES);
    const collapse = easeOut(t);
    const orbitR = (1 - collapse) * (reduced ? 56 : 88);
    const angle = reduced ? 0.3 : t * Math.PI * 2.15;

    const blueX = cx - Math.cos(angle) * orbitR;
    const blueY = cy - Math.sin(angle) * orbitR * 0.56;
    const redX = cx + Math.cos(angle) * orbitR;
    const redY = cy + Math.sin(angle) * orbitR * 0.56;
    const orbFade = 1 - Math.max(0, (t - 0.65) / 0.35);

    if (orbFade > 0.04) {
      drawOrbitalBridge(c, blueX, blueY, redX, redY, orbFade, age * 1.4, reduced);
      c.save();
      c.globalAlpha *= orbFade;
      drawGlowingSphere3D(c, {
        x: blueX,
        y: blueY,
        radius: 34 * (1 - collapse * 0.25),
        phase: -age * 0.3,
        palette: SPHERE_3D_BLUE,
        reduced,
        rings: 3,
        sparks: 10,
      });
      drawGlowingSphere3D(c, {
        x: redX,
        y: redY,
        radius: 32 * (1 - collapse * 0.25),
        phase: age * 0.32,
        palette: SPHERE_3D_RED,
        reduced,
        rings: 3,
        sparks: 10,
      });
      c.restore();
    }

    // Swelling central 3D Hollow Purple singularity core born out of the collision!
    if (age >= 10) {
      const grow = easeOut((age - 10) / (UNLIMITED_PURPLE_FUSION_FRAMES - 10));
      const coreR = 24 + grow * (reduced ? 56 : 82);
      drawGlowingSphere3D(c, {
        x: cx,
        y: cy,
        radius: coreR,
        phase: age * 0.38,
        palette: SPHERE_3D_PURPLE,
        reduced,
        rings: 4,
        sparks: 20,
        singularity: true,
        intensity: Math.min(1, grow * 1.3),
      });
      drawSphereCrackle(c, { x: cx, y: cy, radius: coreR * 1.06, tick: age * 2, seed: fx.id + 53, power: 1, reduced });
      if (!reduced) {
        drawCrossStarburst(c, cx, cy, coreR * 3.1 * grow, coreR * 1.9 * grow, 16 * grow, '#d842ff', '#ffffff', age * 0.06, grow, reduced);
      }
    }
    c.restore();
    return;
  }

  // PHASE 2: FULL-MAP 3D SPHERICAL NUCLEAR EXPLOSION (全图爆炸 3D 光球)!
  const bt = unit((age - UNLIMITED_PURPLE_FUSION_FRAMES) / (UNLIMITED_PURPLE_TOTAL_FRAMES - UNLIMITED_PURPLE_FUSION_FRAMES));
  const expand = easeOut(bt * 1.38);
  const fade = decay(bt, 0.08, 0.92) ** 1.35;
  if (fade <= 0.01) {
    c.restore();
    return;
  }

  const giantR = 96 + expand * (reduced ? 560 : 1060);

  // 1. Massive full-map 3D glowing purple energy sphere engulfing the arena!
  drawGlowingSphere3D(c, {
    x: cx,
    y: cy,
    radius: giantR,
    phase: age * 0.16,
    palette: SPHERE_3D_PURPLE,
    reduced,
    rings: reduced ? 2 : 5,
    sparks: reduced ? 12 : 34,
    singularity: true,
    intensity: fade * (reduced ? 0.68 : 0.92),
  });

  // 2. Electric-flint arcs crawling across the expanding 3D sphere shell!
  if (bt < 0.72) {
    drawSphereCrackle(c, {
      x: cx,
      y: cy,
      radius: Math.min(480, giantR * 0.85),
      tick: age * 1.8,
      seed: fx.id + 97,
      power: fade,
      reduced,
    });
  }

  // 3. Epic multi-layer explosion particles + 3D sonic blast rings!
  drawPurpleExplosion(c, cx, cy, bt, fx.id + 311, reduced);
  if (!reduced) {
    c.globalCompositeOperation = 'lighter';
    drawShockRing3D(c, cx, cy, giantR * 0.96, giantR * 0.34, 0.28, '#d44aff', '#ffffff', 7.5 * fade + 1, fade * 0.9);
    drawShockRing3D(c, cx, cy, giantR * 0.88, giantR * 0.32, -0.32, '#5ad6ff', '#ffb8d8', 5.2 * fade + 0.8, fade * 0.8);
  }
  c.restore();
}

/**
 * Post-world screen-space overlay for Unlimited Hollow Purple:
 * Fusion calligraphy banner, 2-frame negative impact flash, blinding violet-white full-map wash & sumi-ink cracks.
 */
export function drawUnlimitedPurpleOverlay(c: Canvas, state: BattleState, camera: number, w: number, h: number, reduced: boolean): void {
  const fx = state.effects.find((item) => item.skillId === 'gojo-unlimited-purple');
  if (fx === undefined) return;
  const age = unit(fx.progress) * UNLIMITED_PURPLE_TOTAL_FRAMES;
  const { cx, cy } = orbCenter(fx);
  const sx = Math.max(40, Math.min(w - 40, cx - camera));
  const sy = Math.max(40, Math.min(h - 40, cy));

  c.save();

  // Fusion buildup phase: dramatic border tension + "无限制 · 虚式「茈」" calligraphy title.
  if (age <= UNLIMITED_PURPLE_FUSION_FRAMES) {
    const t = unit(age / UNLIMITED_PURPLE_FUSION_FRAMES);
    const fade = easeOut(t * 2.5);
    c.globalAlpha = fade * (reduced ? 0.42 : 0.78);
    const vig = c.createRadialGradient(sx, sy, w * 0.14, sx, sy, w * 0.86);
    vig.addColorStop(0, '#00000000');
    vig.addColorStop(0.65, '#2b066468');
    vig.addColorStop(1, '#090218d6');
    c.fillStyle = vig;
    c.fillRect(0, 0, w, h);

    c.globalAlpha = Math.min(1, fade * 1.15);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'bold 31px "Songti SC", "Noto Serif CJK SC", serif';
    c.strokeStyle = '#0c031ce8';
    c.lineWidth = 6;
    c.strokeText('无限制 · 虚式「茈」', w * 0.5, h * 0.21);
    c.fillStyle = '#fae8ff';
    c.fillText('无限制 · 虚式「茈」', w * 0.5, h * 0.21);
    c.strokeStyle = '#d45eff';
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(w * 0.5 - 110 - t * 48, h * 0.21 + 24);
    c.lineTo(w * 0.5 + 110 + t * 48, h * 0.21 + 24);
    c.stroke();
    c.restore();
    return;
  }

  // Detonation negative impact snap & blinding full-screen nuclear wash!
  const local = age - UNLIMITED_PURPLE_FUSION_FRAMES;
  const bt = unit(local / (UNLIMITED_PURPLE_TOTAL_FRAMES - UNLIMITED_PURPLE_FUSION_FRAMES));

  if (!reduced && local < 2.2) {
    c.fillStyle = '#070112';
    c.fillRect(0, 0, w, h);
    drawSpeedLines(c, sx, sy, 52, w * 1.15, 62, '#ffffff', fx.id + Math.floor(local) * 31, 0.98, 1.55);
    drawCrossStarburst(c, sx, sy, w * 1.05, h * 0.72, 22, '#e26eff', '#ffffff', 0.14, 1, false);
    c.restore();
    return;
  }

  if (bt < 0.34) {
    const washFade = decay(bt / 0.34, 0.04, 0.96) ** 1.45;
    c.globalAlpha = washFade * (reduced ? 0.32 : 0.9);
    const wash = c.createRadialGradient(sx, sy, 14, sx, sy, Math.hypot(w, h) * 0.95);
    wash.addColorStop(0, '#ffffff');
    wash.addColorStop(0.32, '#fce2fff2');
    wash.addColorStop(0.68, '#d44affb8');
    wash.addColorStop(1, '#3c077a66');
    c.fillStyle = wash;
    c.fillRect(0, 0, w, h);

    if (!reduced && bt < 0.18) {
      drawSpeedLines(c, sx, sy, 90, w * 1.05, 44, '#0c021c', fx.id * 43, washFade * 0.85, 1.35);
    }
  } else {
    const afterFade = decay(bt, 0.34, 0.66) ** 1.6;
    c.globalAlpha = afterFade * (reduced ? 0.16 : 0.36);
    c.fillStyle = '#6c18b8';
    c.fillRect(0, 0, w, h);
  }

  c.restore();
}
