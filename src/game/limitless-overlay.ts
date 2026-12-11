import {
  GOJO_DOMAIN_ACTIVE_FRAMES,
  GOJO_DOMAIN_BLITZ_END,
  GOJO_DOMAIN_FLASH_END,
  GOJO_DOMAIN_IMPACT_END,
  GOJO_DOMAIN_IMPACT_START,
  GOJO_DOMAIN_VISUAL_FRAMES,
} from './gojo-domain-field';
import { GOJO_PURPLE_BURST_FRAME, GOJO_PURPLE_CONTACT_FRAMES, GOJO_PURPLE_STARTUP, hollowPurpleChargeFrames } from './hollow-purple-timing';
import { drawBlueFrameVignette, drawCrossStarburst, drawShockRing3D, drawSpeedLines } from './limitless-sakuga';
import { decay, disc, easeOut, seed01, shard, TAU, unit, type Canvas } from './technique-brush';
import type { BattleState, Effect } from './types';
import { drawUnlimitedPurpleOverlay } from './unlimited-purple-vfx';

function drawRedScreenOverlay(c: Canvas, state: BattleState, camera: number, w: number, h: number, reduced: boolean): void {
  const pose = state.player.pose;
  // Subtle dramatic contrast vignette while Reversal Red charges (Stage 1 white-blue glint -> Stage 3 crimson focus).
  if (pose?.skill?.id === 'gojo-red' && pose.frame <= pose.startup) {
    const t = unit(pose.frame / Math.max(1, pose.startup));
    const vig = c.createRadialGradient(w * 0.5, h * 0.5, w * 0.2, w * 0.5, h * 0.5, w * 0.72);
    vig.addColorStop(0, '#00000000');
    vig.addColorStop(1, t > 0.5 ? '#26030a88' : '#050b2478');
    c.save();
    c.globalAlpha = Math.sin(t * Math.PI) * (reduced ? 0.35 : 0.72);
    c.fillStyle = vig;
    c.fillRect(0, 0, w, h);
    c.restore();
  }

  // Release: skip white-out flash when homing into Blue orb so the 3D sphere collision stays crystal-clear.
  const redFx = state.effects.find((fx) => fx.skillId === 'gojo-red' && fx.kind === 'orb');
  if (redFx === undefined || redFx.enhanced === true) return;
  const p = unit(redFx.progress);
  if (p > 0.55) return;

  const originX = (redFx.castOrigin?.x ?? state.player.x) - camera;
  const originY = redFx.castOrigin?.y ?? state.player.y - 80;
  const flashFade = decay(p, 0.04, 0.36) ** 1.55;

  c.save();

  // 1. Blistering 过曝白闪 (Overexposed Pure-White Impact Flash on release frames!)
  if (p < 0.28) {
    const overExpose = decay(p, 0.02, 0.26) ** 1.65;
    if (!reduced && p < 0.06) {
      // 1-2 frame brutal crimson-black-white contrast snap right on ignition!
      c.globalAlpha = 0.88;
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, w, h);
      drawSpeedLines(c, originX, originY, 45, w * 1.15, 36, '#ff1228', redFx.id * 17, 0.65, 1.4);
    } else {
      c.globalAlpha = overExpose * (reduced ? 0.24 : 0.84);
      const wash = c.createRadialGradient(originX, originY, 10, originX, originY, w * 0.95);
      wash.addColorStop(0, '#ffffff');
      wash.addColorStop(0.45, '#fff0f3f0');
      wash.addColorStop(0.85, '#ff687c99');
      wash.addColorStop(1, '#ff183044');
      c.fillStyle = wash;
      c.fillRect(0, 0, w, h);
    }
  }

  // 2. Full-screen anamorphic red-white horizontal flare & radial action speedlines!
  if (flashFade > 0.02) {
    if (!reduced) c.globalCompositeOperation = 'lighter';
    const bandH = (reduced ? 18 : 42) * flashFade;
    const flare = c.createLinearGradient(0, originY - bandH, 0, originY + bandH);
    flare.addColorStop(0, '#ff183200');
    flare.addColorStop(0.42, '#ff3a54cc');
    flare.addColorStop(0.5, '#ffffff');
    flare.addColorStop(0.58, '#ff3a54cc');
    flare.addColorStop(1, '#ff183200');
    c.globalAlpha = flashFade * (reduced ? 0.45 : 0.9);
    c.fillStyle = flare;
    c.fillRect(0, originY - bandH, w, bandH * 2);

    if (!reduced) {
      drawSpeedLines(c, originX, originY, 120, w * 1.1, 28, '#ffd4dc', redFx.id * 29, flashFade * 0.56, 0.95);
    }
  }
  c.restore();
}

function drawPurpleScreenOverlay(c: Canvas, state: BattleState, camera: number, w: number, h: number, reduced: boolean): void {
  const pose = state.player.pose;
  if (pose?.skill?.id === 'gojo-purple' && pose.frame <= pose.startup) {
    const scale = pose.startup / GOJO_PURPLE_STARTUP;
    const age = pose.frame / Math.max(0.01, scale);
    const { flash: flashAt } = hollowPurpleChargeFrames;

    // 融合紫白强闪 (Blinding Purple-White Intense Flash on Left Blue + Right Red fusion!)
    if (age >= flashAt - 2 && age <= flashAt + 24) {
      const t = unit((age - (flashAt - 2)) / 26);
      const peak = t < 0.18 ? easeOut(t / 0.18) : decay(t, 0.18, 0.82) ** 1.5;
      const sx = Math.max(80, Math.min(w - 80, state.player.x + state.player.facing * 24 - camera));
      const sy = state.player.y - 78;

      c.save();
      c.globalAlpha = peak * (reduced ? 0.26 : 0.84);
      const wash = c.createRadialGradient(sx, sy, 12, sx, sy, w * 0.88);
      wash.addColorStop(0, '#ffffff');
      wash.addColorStop(0.32, '#f9dcffeb');
      wash.addColorStop(0.68, '#b53dff88');
      wash.addColorStop(1, '#26065440');
      c.fillStyle = wash;
      c.fillRect(0, 0, w, h);

      if (!reduced) {
        c.globalCompositeOperation = 'lighter';
        drawCrossStarburst(c, sx, sy, w * 0.88 * peak, h * 0.54 * peak, 22, '#c842ff', '#fae0ff', 0, peak, false);
        drawSpeedLines(c, sx, sy, 90, w * 0.95, 24, '#f0b8ff', 881, peak * 0.48, 0.9);
      }
      c.restore();
    }
  }

  // Hollow Purple detonation burst flash!
  const purpleFx = state.effects.find((fx) => fx.skillId === 'gojo-purple' && fx.waveContact !== undefined);
  const burstAt = GOJO_PURPLE_BURST_FRAME / GOJO_PURPLE_CONTACT_FRAMES;
  if (purpleFx?.waveContact !== undefined && purpleFx.waveContact.progress >= burstAt) {
    const bt = unit((purpleFx.waveContact.progress - burstAt) / (1 - burstAt));
    if (bt < 0.32) {
      const fade = decay(bt, 0, 0.32) ** 1.6;
      const sx = purpleFx.waveContact.x - camera;
      const sy = purpleFx.waveContact.y;
      c.save();
      c.globalAlpha = fade * (reduced ? 0.24 : 0.72);
      const flash = c.createRadialGradient(sx, sy, 10, sx, sy, w * 0.78);
      flash.addColorStop(0, '#ffffff');
      flash.addColorStop(0.35, '#f4c0ffe0');
      flash.addColorStop(1, '#6812c400');
      c.fillStyle = flash;
      c.fillRect(0, 0, w, h);
      c.restore();
    }
  }
}

function drawDomainPureWhiteInkImpact(c: Canvas, w: number, h: number, age: number, seed: number, reduced: boolean): void {
  const local = age - GOJO_DOMAIN_IMPACT_START;
  const total = GOJO_DOMAIN_IMPACT_END - GOJO_DOMAIN_IMPACT_START;
  const t = unit(local / total);
  const cx = w * 0.5;
  const cy = h * 0.48;

  c.save();

  // Frames 0..1 (when !reduced): 2-frame pitch-black negative inversion flash with stark white cracks!
  if (!reduced && local < 2) {
    c.fillStyle = '#030307';
    c.fillRect(0, 0, w, h);
    drawSpeedLines(c, cx, cy, 48, w * 0.92, 54, '#ffffff', seed + local * 31, 0.96, 1.35);
    drawCrossStarburst(c, cx, cy, w * 0.82, h * 0.62, 18, '#a0d8ff', '#ffffff', 0.1, 1, false);
    c.restore();
    return;
  }

  // Frames 2..13: ICONIC PURE-WHITE + PITCH-BLACK SUMI-INK IMPACT FRAME (纯白黑墨冲击帧)!
  const fade = t > 0.78 ? decay(t, 0.78, 0.22) : 1;
  const cel = reduced ? 0 : Math.floor(local / 2);

  // 1. Blinding pure paper-white canvas (or gentle frosted white in reduced motion).
  c.globalAlpha = fade * (reduced ? 0.76 : 0.98);
  c.fillStyle = reduced ? '#e8eef8' : '#ffffff';
  c.fillRect(0, 0, w, h);

  // 2. Ferocious pitch-black sumi-ink concentration speedlines (黑墨集中线)!
  drawSpeedLines(c, cx, cy, 78, Math.hypot(w, h) * 0.75, reduced ? 28 : 68, '#050509', seed + cel * 47, fade * 0.96, 1.45);

  // 3. Brutal jagged black-ink spatial shatter cracks & sweeping cross-slashes!
  c.globalAlpha = fade;
  c.strokeStyle = '#040408';
  c.lineJoin = 'bevel';
  c.lineCap = 'round';
  const crackCount = reduced ? 6 : 14;
  for (let i = 0; i < crackCount; i++) {
    const s = seed + cel * 23 + i * 37.9;
    const angle = (i / crackCount) * TAU + (seed01(s) - 0.5) * 0.28;
    const vx = Math.cos(angle);
    const vy = Math.sin(angle);
    const nx = -vy;
    const ny = vx;
    const start = 22 + seed01(s + 2) * 34;
    const reach = 210 + seed01(s + 4) * 360;
    c.beginPath();
    c.moveTo(cx + vx * start, cy + vy * start);
    for (let seg = 1; seg <= 4; seg++) {
      const u = seg / 4;
      const d = start + (reach - start) * u;
      const jag = (seed01(s + seg * 13) - 0.5) * 42 * (0.5 + u);
      c.lineTo(cx + vx * d + nx * jag, cy + vy * d + ny * jag);
    }
    c.lineWidth = (reduced ? 3.5 : 6.5) * (1 - i * 0.03) + 2;
    c.stroke();
  }

  // Sweeping bold black-ink X-slash arcs cutting diagonally across the entire white screen!
  c.fillStyle = '#040408';
  for (const angle of [-0.36, 0.34, -0.08] as const) {
    c.save();
    c.translate(cx, cy);
    c.rotate(angle);
    const span = w * 0.62;
    const thick = reduced ? 12 : 22;
    c.beginPath();
    c.moveTo(-span, 0);
    c.quadraticCurveTo(0, -thick, span, 0);
    c.quadraticCurveTo(0, thick, -span, 0);
    c.closePath();
    c.fill();
    c.restore();
  }

  // Shattered black-ink singularity ring & scattered ink-splatter shards!
  c.strokeStyle = '#05050a';
  c.lineWidth = reduced ? 7 : 13;
  c.beginPath();
  c.arc(cx, cy, 86 + easeOut(t) * 68, 0, TAU);
  c.stroke();

  if (!reduced) {
    for (let i = 0; i < 30; i++) {
      const s = seed + 511 + cel * 19 + i * 29;
      const a = seed01(s) * TAU;
      const dist = 48 + seed01(s + 2) * 340;
      const px = cx + Math.cos(a) * dist;
      const py = cy + Math.sin(a) * dist * 0.72;
      const r = 2.5 + seed01(s + 4) * 9.5;
      if (i % 3 === 0) disc(c, px, py, r, r * 0.75, '#05050a');
      else shard(c, px, py, Math.cos(a) * (18 + r * 4), Math.sin(a) * (14 + r * 3), 0.34, '#05050a');
    }
  }

  // Stark blinding white negative pinpoint center inside the black-ink devastation!
  disc(c, cx, cy, 34 * (1 - t * 0.4), 34 * (1 - t * 0.4), '#ffffff');
  c.restore();
}

function drawDomainShatterDismissal(c: Canvas, w: number, h: number, age: number, seed: number, reduced: boolean): void {
  const local = age - GOJO_DOMAIN_IMPACT_END;
  const total = GOJO_DOMAIN_ACTIVE_FRAMES - GOJO_DOMAIN_IMPACT_END;
  const t = unit(local / total);
  if (t >= 1) return;

  const expand = easeOut(t * 1.15);
  const fade = decay(t, 0.14, 0.86) ** 1.3;
  const cx = w * 0.5;
  const cy = h * 0.48;
  const count = reduced ? 12 : 28;

  c.save();
  for (let i = 0; i < count; i++) {
    const s = seed + i * 47.3;
    const baseA = (i / count) * TAU + (seed01(s) - 0.5) * 0.25;
    const startR = 30 + seed01(s + 2) * (w * 0.34);
    const fly = expand * (110 + seed01(s + 4) * 260);
    const px = cx + Math.cos(baseA) * (startR + fly);
    const py = cy + Math.sin(baseA) * (startR * 0.65 + fly * 0.72) + t * t * 48;
    const sz = (14 + seed01(s + 6) * 28) * (1 - t * 0.45);
    const spin = seed01(s + 8) * TAU + t * (2.6 + seed01(s + 10) * 4) * (i % 2 === 0 ? 1 : -1);

    c.save();
    c.translate(px, py);
    c.rotate(spin);
    c.globalAlpha = fade * (0.58 + seed01(s + 12) * 0.34);
    c.fillStyle = i % 3 === 0 ? '#060914e6' : i % 3 === 1 ? '#121d38d6' : '#c8ebff99';
    c.strokeStyle = '#d6f4ff';
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(0, -sz);
    c.lineTo(sz * 0.78, -sz * 0.18);
    c.lineTo(sz * 0.34, sz * 0.88);
    c.lineTo(-sz * 0.72, sz * 0.34);
    c.closePath();
    c.fill();
    c.stroke();
    c.restore();
  }

  // Rising blue-white residual star motes as Unlimited Void dissipates cleanly!
  if (!reduced) {
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 20; i++) {
      const s = seed + 907 + i * 23.1;
      const mx = seed01(s) * w;
      const my = seed01(s + 2) * h - t * (35 + seed01(s + 4) * 70);
      const r = 1.6 + seed01(s + 6) * 2.8;
      c.globalAlpha = fade * 0.85;
      disc(c, mx, my, r * 2.1, r * 2.1, '#4caeff55');
      disc(c, mx, my, r, r, '#ffffff');
    }
  }
  c.restore();
}

function drawDomainScreenOverlay(c: Canvas, state: BattleState, w: number, h: number, reduced: boolean): void {
  const pose = state.player.pose;

  // PHASE 1 & 2 & 3A (Startup 1..74): 中心奇点闪光 + 蓝框暗角 -> 结印 -> 蓝白星光闪白 buildup!
  if (pose?.skill?.id === 'gojo-domain' && pose.frame <= pose.startup) {
    const t = unit(pose.frame / Math.max(1, pose.startup));
    const frameAlpha = easeOut(unit(t * 4.2));
    drawBlueFrameVignette(c, w, h, frameAlpha, t, reduced);

    const cx = w * 0.5;
    const cy = h * 0.44;

    // 中心奇点闪光 (Center Singularity Glint & Event Horizon Pupil!)
    const singIn = easeOut(unit(t * 3.6));
    const pupilR = (10 + singIn * 20) * (t > 0.8 ? 1 + ((t - 0.8) / 0.2) * 1.4 : 1);
    c.save();
    c.globalAlpha = singIn * 0.92;
    disc(c, cx, cy, pupilR, pupilR, '#02040d');
    if (!reduced) c.globalCompositeOperation = 'lighter';
    drawShockRing3D(c, cx, cy, pupilR * 2.4, pupilR * 0.82, -0.18 + t * 0.9, '#2b94ff', '#d6f8ff', 2.4, singIn * 0.9);
    const starBoost = t < 0.36 ? Math.sin((t / 0.36) * Math.PI) * 1.15 : t > 0.8 ? 0.5 + ((t - 0.8) / 0.2) * 2.8 : 0.48;
    drawCrossStarburst(
      c,
      cx,
      cy,
      (reduced ? 72 : 165) * starBoost,
      (reduced ? 48 : 112) * starBoost,
      8 + 8 * starBoost,
      '#2486ff',
      '#b4f2ff',
      t * 0.2,
      Math.min(1, starBoost),
      reduced,
    );

    // Calligraphy domain title during 结印 (t 0.28..0.88).
    if (t >= 0.24 && t <= 0.92) {
      const titleFade = easeOut(unit((t - 0.24) / 0.14)) * decay(t, 0.78, 0.14);
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = titleFade * 0.95;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = 'bold 30px "Songti SC", "Noto Serif CJK SC", serif';
      c.strokeStyle = '#03081ae6';
      c.lineWidth = 5.5;
      c.strokeText('领域展开 · 无量空处', cx, h * 0.24);
      c.fillStyle = '#e8f8ff';
      c.fillText('领域展开 · 无量空处', cx, h * 0.24);
      c.strokeStyle = '#6ec8ff';
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(cx - 88 - t * 44, h * 0.24 + 22);
      c.lineTo(cx + 88 + t * 44, h * 0.24 + 22);
      c.stroke();
    }

    // 蓝白星光闪白 crescendo right into release (t 0.82..1.00)!
    if (t > 0.82) {
      const surge = unit((t - 0.82) / 0.18);
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = surge ** 1.4 * (reduced ? 0.28 : 0.92);
      c.fillStyle = '#edf8ff';
      c.fillRect(0, 0, w, h);
    }
    c.restore();
    return;
  }

  // Active Unlimited Void Phases!
  const domainFx: Effect | undefined = state.effects.find((fx) => fx.skillId === 'gojo-domain');
  if (domainFx === undefined) return;
  const age = Math.round(unit(domainFx.progress) * GOJO_DOMAIN_VISUAL_FRAMES);

  // PHASE 3B (age 0..14): 蓝白星光闪白 (Blinding Blue-White Starlight White-Out Flash!)
  if (age < GOJO_DOMAIN_FLASH_END) {
    const t = unit(age / GOJO_DOMAIN_FLASH_END);
    const fade = decay(t, 0.08, 0.92) ** 1.4;
    const cx = w * 0.5;
    const cy = h * 0.44;
    c.save();
    c.globalAlpha = fade * (reduced ? 0.34 : 0.96);
    const wash = c.createRadialGradient(cx, cy, 18, cx, cy, w * 0.85);
    wash.addColorStop(0, '#ffffff');
    wash.addColorStop(0.45, '#d8f4ffeb');
    wash.addColorStop(1, '#3290ff94');
    c.fillStyle = wash;
    c.fillRect(0, 0, w, h);

    if (!reduced) {
      c.globalCompositeOperation = 'lighter';
      drawCrossStarburst(c, cx, cy, w * 0.85 * fade, h * 0.65 * fade, 24 * fade, '#2e90ff', '#ffffff', t * 0.35, fade, false);
      drawCrossStarburst(c, cx, cy, w * 0.52 * fade, h * 0.45 * fade, 14 * fade, '#84d8ff', '#ffffff', Math.PI * 0.25 - t * 0.25, fade * 0.85, false);
    }
    c.restore();
    return;
  }

  // PHASE 4 (age 14..102): Sleek monochrome-blue Void screen edge framing during Instant-Blink Multi-Slash!
  if (age < GOJO_DOMAIN_BLITZ_END) {
    drawBlueFrameVignette(c, w, h, reduced ? 0.32 : 0.54, age * 0.04, reduced);
    return;
  }

  // PHASE 5 (age 102..116): 纯白黑墨冲击帧 (PURE-WHITE BLACK-INK IMPACT FRAME!)
  if (age < GOJO_DOMAIN_IMPACT_END) {
    drawDomainPureWhiteInkImpact(c, w, h, age, domainFx.id * 19, reduced);
    return;
  }

  // PHASE 6 (age 116..146): 领域解除 (Domain Shatter / Dismissal!)
  drawDomainShatterDismissal(c, w, h, age, domainFx.id * 31, reduced);
}

/**
 * Post-world screen-space sakuga VFX pass for Gojo's Limitless techniques:
 * Red overexposed white flash, Purple fusion flash, and Unlimited Void full-screen phases.
 */
export function drawLimitlessScreenOverlay(c: Canvas, state: BattleState, camera: number, w: number, h: number, reduced: boolean): void {
  if (state.config.heroId !== 'gojo') return;
  drawRedScreenOverlay(c, state, camera, w, h, reduced);
  drawPurpleScreenOverlay(c, state, camera, w, h, reduced);
  drawUnlimitedPurpleOverlay(c, state, camera, w, h, reduced);
  drawDomainScreenOverlay(c, state, w, h, reduced);
}
