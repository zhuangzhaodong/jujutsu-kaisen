import { drawRikaUltimateStand } from './creature-sprites';
import { drawCrossStarburst, drawShockRing3D } from './limitless-sakuga';
import { crescent, decay, disc, easeOut, line, seed01, shard, TAU, unit, type Canvas } from './technique-brush';
import type { Effect, Player } from './types';
import { ultimatePlate } from './ultimate-cinematics';
import { drawAnimeKatana, drawYutaSwordRain, drawYutaSwordTempest } from './yuta-tempest';

const FLOOR = 448;

function drawCrystalBladeShard(c: Canvas, x: number, y: number, sz: number, rot: number, tint: string): void {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.beginPath();
  c.moveTo(-sz * 1.15, 0);
  c.lineTo(0, -sz * 0.48);
  c.lineTo(sz * 1.35, 0);
  c.lineTo(0, sz * 0.48);
  c.closePath();
  c.fillStyle = tint;
  c.fill();
  c.strokeStyle = '#ffffffeb';
  c.lineWidth = 1.3;
  c.stroke();
  c.restore();
}

export function drawYutaWindup(c: Canvas, player: Player, x: number, y: number, amount: number, reduced: boolean): void {
  const id = player.pose?.skill?.id ?? '';
  const build = easeOut(unit(amount * 1.15));
  const star = Math.sin(amount * Math.PI) ** 0.7;
  c.save();

  if (id === 'yuta-rika') {
    // Pitch-violet cursed ring fracture ripping open behind Yuta to summon Special Grade Curse Rika!
    const rx = player.x - player.facing * 28;
    const ry = player.y - 68;
    disc(c, rx, ry, 24 + build * 36, 42 + build * 46, '#180624cc');
    drawShockRing3D(c, rx, ry, 22 + build * 34, 38 + build * 42, -0.15, '#d85eff', '#ffd4f4', 3, build * 0.92);
    const eyeR = 4 + build * 7;
    disc(c, rx + player.facing * 6, ry - 18, eyeR * 2.1, eyeR * 1.35, '#ff48b088');
    disc(c, rx + player.facing * 6, ry - 18, eyeR, eyeR * 0.7, '#ffffff');
    drawCrossStarburst(c, x, y, (reduced ? 56 : 112) * star, (reduced ? 38 : 74) * star, 7 * star, '#d65cff', '#ffe2f8', 0.14, star, reduced);
  } else if (id === 'yuta-ice') {
    // Iaido Sky-Rending Flash (居合·断空斩): crouched hilt glint + contracting silver-cyan rings + forward dash aim rail!
    const hiltX = player.x + player.facing * 12;
    const hiltY = player.y - 44;
    const pull = 46 * (1 - build * 0.76);
    drawShockRing3D(c, hiltX, hiltY, pull, pull * 0.62, -0.25, '#6ae6ff', '#ffffff', 2.8, build * 0.94);

    // Razor-sharp luminous iaido trajectory line telegraphing the flash-step cut ahead!
    c.save();
    if (!reduced) c.globalCompositeOperation = 'lighter';
    c.globalAlpha = build * 0.85;
    const railLen = (reduced ? 180 : 285) * build;
    line(c, hiltX, hiltY, hiltX + player.facing * railLen, hiltY - 4, '#66e4ff99', 5.2);
    line(c, hiltX, hiltY, hiltX + player.facing * railLen, hiltY - 4, '#ffffff', 1.8);
    c.restore();

    drawCrossStarburst(c, hiltX, hiltY, (reduced ? 72 : 152) * star, (reduced ? 44 : 88) * star, 9 * star, '#58dcff', '#ffffff', -0.16, star, reduced);
  } else if (id === 'yuta-speech') {
    // Cursed Speech · Ten-Thousand Blade Judgement (咒言·万剑裁决): Snake & Fangs sigil + sky blade glints!
    const mouthX = player.x + player.facing * 22;
    const mouthY = y - 10;
    const pull = 46 * (1 - build * 0.72);
    drawShockRing3D(c, mouthX, mouthY, pull, pull * 0.82, 0, '#ff4cb8', '#fff0fa', 2.8, build * 0.92);
    c.strokeStyle = '#ff68c8';
    c.lineWidth = 2.6;
    c.beginPath();
    c.arc(mouthX, mouthY - 8, 8, Math.PI * 0.15, Math.PI * 0.85);
    c.stroke();
    drawCrossStarburst(c, mouthX, mouthY, (reduced ? 62 : 126) * star, (reduced ? 44 : 88) * star, 8 * star, '#eb3eb8', '#ffd8f4', 0, star, reduced);

    // Overhead spectral sword-array glints awakening high in the sky!
    if (!reduced) {
      for (let i = -2; i <= 2; i++) {
        const sx = player.x + i * 74;
        const sy = FLOOR - 292 - (2 - Math.abs(i)) * 18;
        drawCrossStarburst(c, sx, sy, 32 * build, 18 * build, 3 * build, i % 2 === 0 ? '#7ceeff' : '#ff68c4', '#ffffff', 0, build * 0.82, false);
      }
    }
  } else {
    // Authentic Mutual Love · Wild Sword-Tempest (真赝相爱·狂风剑岚) windup:
    // Full Manifestation Roaring Rika looms behind Yuta + swirling wild white-rose gale gathering onto his raised katana!
    const rikaX = player.x - player.facing * 36;
    const rikaY = player.y - 6;
    drawRikaUltimateStand(c, rikaX, rikaY, player.facing, 0.35 + build * 0.65, 1.22 + build * 0.16);

    // Rising embedded domain katanas flanking Yuta during the overhead cleave charge!
    for (const side of [-1, 1] as const) {
      const bx = player.x + side * (56 + build * 46);
      drawAnimeKatana(c, bx, FLOOR - (42 + build * 46), 54 + build * 46, side * 0.24, side === 1 ? '#ff72c877' : '#8ceeff77', build * 0.9, 1);
    }

    // Wild white-silver-rose gale vortices coiling rapidly into Yuta's raised blade!
    const tipX = x + player.facing * 12;
    const tipY = Math.min(y - 18, player.y - 96);
    const windR = 26 + build * (reduced ? 38 : 66);
    c.save();
    if (!reduced) c.globalCompositeOperation = 'lighter';
    drawShockRing3D(c, tipX, tipY, windR * 1.18, windR * 0.42, -0.3 + amount * 2.2, '#8ee8ff', '#ffffff', 3.4, build * 0.92);
    drawShockRing3D(c, tipX, tipY, windR * 0.86, windR * 0.34, 0.35 - amount * 2.6, '#ff68c4', '#ffffff', 2.8, build * 0.86);
    if (!reduced) {
      for (let i = 0; i < 14; i++) {
        const s = i * 27.3 + 11;
        const cyc = (amount * 2.8 + seed01(s)) % 1;
        const a = (i / 14) * TAU + amount * 3.2;
        const dist = (windR * 1.9 + 34) * (1 - cyc * 0.82);
        c.globalAlpha = Math.sin(cyc * Math.PI) * 0.88;
        shard(
          c,
          tipX + Math.cos(a) * dist,
          tipY + Math.sin(a) * dist * 0.72,
          -Math.cos(a) * 32,
          -Math.sin(a) * 24,
          0.18,
          i % 3 === 0 ? '#ff8ad4' : i % 2 === 0 ? '#ffffff' : '#96e8ff',
        );
      }
    }
    drawCrossStarburst(c, tipX, tipY, (reduced ? 78 : 168) * star, (reduced ? 52 : 114) * star, 12 * star, '#ff58ba', '#ffffff', amount * 0.35, star, reduced);
    c.restore();
  }
  c.restore();
}

export function drawYutaBackdrop(c: Canvas, fx: Effect, camera: number, width: number, height: number, reduced: boolean): void {
  const t = unit(fx.progress);
  const fade = easeOut(unit(t * 5.8)) * decay(t, 0.76, 0.24);
  if (fade <= 0.01) return;

  c.save();
  // Authentic Mutual Love moonlit sword-graveyard art plate + deep indigo-rose tempest sky!
  const plate = ultimatePlate('blades');
  if (!reduced && plate !== undefined && plate.naturalWidth > 0) {
    const scale = Math.max((width + 48) / plate.naturalWidth, (height + 32) / plate.naturalHeight) * (1.02 + t * 0.04);
    const pw = plate.naturalWidth * scale;
    const ph = plate.naturalHeight * scale;
    c.globalAlpha = fade * 0.78;
    c.drawImage(plate, camera + (width - pw) * 0.5, (height - ph) * 0.44, pw, ph);
  }

  const sky = c.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#0a081cd4');
  sky.addColorStop(0.5, '#1e103496');
  sky.addColorStop(0.84, '#3d123ea8');
  sky.addColorStop(1, '#10061ce6');
  c.globalAlpha = fade * (reduced ? 0.62 : 0.78);
  c.fillStyle = sky;
  c.fillRect(camera - 24, 0, width + 48, height);

  if (!reduced) {
    c.globalCompositeOperation = 'lighter';
    const focusX = fx.waveHead?.x ?? fx.waveContact?.x ?? fx.x + fx.w * 0.5;
    const horizon = c.createRadialGradient(focusX, FLOOR - 74, 24, focusX, FLOOR - 74, width * 0.58);
    horizon.addColorStop(0, '#bfe8ff58');
    horizon.addColorStop(0.42, '#ff7ec642');
    horizon.addColorStop(1, '#00000000');
    c.fillStyle = horizon;
    c.fillRect(camera - 24, 0, width + 48, height);
  }
  c.restore();
}

export function drawYutaRelease(c: Canvas, fx: Effect, reduced: boolean): void {
  const t = unit(fx.progress);
  const fade = decay(t, 0.22, 0.78) ** 1.18;
  if (fade <= 0.01) return;

  if (fx.skillId === 'yuta-ice') {
    // I Skill: Iaido Sky-Rending Flash (居合·断空斩) —
    // Phase 1 (0.00..0.30): Blazing flash-step slash ribbon + suspended criss-crossing black-white-cyan dimensional cut web!
    // Phase 2 (0.30..1.00): Sheathe detonation — all suspended cuts ignite and shatter into flying blade-crystal shards!
    const originX = fx.castOrigin?.x ?? (fx.facing === 1 ? fx.x : fx.x + fx.w);
    const cy = fx.y + fx.h * 0.52;
    const span = Math.max(240, fx.w);
    const echo = fx.echo === true;
    const detonateT = unit((t - 0.3) / 0.7);
    const detonateExpand = easeOut(detonateT);
    const slashFade = decay(t, 0.74, 0.26);

    c.save();
    c.translate(originX, cy);
    c.scale(fx.facing, 1);
    c.globalAlpha *= slashFade;

    if (echo) {
      // Focused sheath-shatter detonation flare synced to Hit 2!
      const b = easeOut(unit(t * 2.2));
      const ef = decay(t, 0.14, 0.86) ** 1.25;
      c.globalAlpha *= ef;
      for (const frac of [0.34, 0.62, 0.88] as const) {
        const nx = span * frac;
        drawShockRing3D(c, nx, (frac - 0.6) * 26, 16 + b * 36, 36 + b * 54, -0.22, '#6ceaff', '#ffffff', 3.6 * ef, ef * 0.92);
        drawCrossStarburst(c, nx, (frac - 0.6) * 26, (reduced ? 66 : 138) * ef, (reduced ? 42 : 86) * ef, 10 * ef, '#ff68c4', '#ffffff', 0.25, ef, reduced);
      }
      c.restore();
      return;
    }

    // 1. Blazing primary horizontal iaido dash-through katana ribbon!
    const rush = easeOut(unit(t * 5.8));
    const ribbonLen = span * rush;
    const ribbonAlpha = decay(t, 0.18, 0.55);
    if (ribbonAlpha > 0.02) {
      c.save();
      c.globalAlpha *= ribbonAlpha;
      // Pitch-black razor silhouette + ice-cyan edge + blinding pure-white blade core!
      c.fillStyle = '#090b18e8';
      c.beginPath();
      c.moveTo(-18, -3);
      c.quadraticCurveTo(ribbonLen * 0.52, -34, ribbonLen + 26, -2);
      c.quadraticCurveTo(ribbonLen * 0.52, 26, -18, 3);
      c.closePath();
      c.fill();

      if (!reduced) c.globalCompositeOperation = 'lighter';
      const bladeGrad = c.createLinearGradient(0, 0, ribbonLen + 26, 0);
      bladeGrad.addColorStop(0, '#ff72cc22');
      bladeGrad.addColorStop(0.38, '#72eaffd8');
      bladeGrad.addColorStop(0.82, '#e4fcfffa');
      bladeGrad.addColorStop(1, '#ffffff');
      c.fillStyle = bladeGrad;
      c.beginPath();
      c.moveTo(-10, -2);
      c.quadraticCurveTo(ribbonLen * 0.54, -22, ribbonLen + 24, -1);
      c.quadraticCurveTo(ribbonLen * 0.54, 16, -10, 2);
      c.closePath();
      c.fill();

      c.fillStyle = '#ffffff';
      c.beginPath();
      c.moveTo(0, -1);
      c.quadraticCurveTo(ribbonLen * 0.55, -8, ribbonLen + 18, 0);
      c.quadraticCurveTo(ribbonLen * 0.55, 7, 0, 1);
      c.closePath();
      c.fill();
      c.restore();
    }

    // 2. Suspended criss-crossing razor-tapered dimensional sword-cut web etched in thin air along the dash corridor!
    const cuts = reduced ? 4 : 7;
    const vibrate = detonateT <= 0 ? Math.sin(t * 95) * 2.2 : 0;
    const drawTaperedCut = (cx0: number, cy0: number, dx0: number, dy0: number, halfW: number, color: string): void => {
      const mag = Math.max(1, Math.hypot(dx0, dy0));
      const nx = (-dy0 / mag) * halfW;
      const ny = (dx0 / mag) * halfW;
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(cx0 - dx0, cy0 - dy0);
      c.lineTo(cx0 + nx, cy0 + ny);
      c.lineTo(cx0 + dx0, cy0 + dy0);
      c.lineTo(cx0 - nx, cy0 - ny);
      c.closePath();
      c.fill();
    };
    for (let i = 0; i < cuts; i++) {
      const s = fx.id * 19 + i * 29.7;
      const cxNode = span * (0.2 + (i / Math.max(1, cuts - 1)) * 0.72);
      const cyNode = (seed01(s) - 0.5) * 62 + vibrate;
      const ang = (i % 2 === 0 ? -0.58 : 0.52) + (seed01(s + 2) - 0.5) * 0.34;
      const len = (82 + seed01(s + 4) * 66) * (0.72 + 0.42 * detonateExpand);
      const dx = Math.cos(ang) * len;
      const dy = Math.sin(ang) * len;
      const cutFade = detonateT <= 0 ? 0.96 : (1 - detonateT) ** 0.95;
      const wScale = detonateT > 0 ? 1 - detonateT * 0.45 : 1;

      c.save();
      c.globalAlpha *= cutFade;
      // Needle-pointed pitch-black space tear + glowing ice-cyan/rose blade aura + blinding white razor spine!
      drawTaperedCut(cxNode, cyNode, dx, dy, 6.2 * wScale, '#060712f2');
      if (!reduced) c.globalCompositeOperation = 'lighter';
      drawTaperedCut(cxNode, cyNode, dx * 1.08, dy * 1.08, 3.8 * wScale, i % 3 === 0 ? '#ff6ec8' : '#70eaff');
      drawTaperedCut(cxNode, cyNode, dx * 0.96, dy * 0.96, 1.7 * wScale, '#ffffff');
      if (!reduced && i % 2 === 0) {
        drawCrossStarburst(
          c,
          cxNode,
          cyNode,
          26 * cutFade,
          16 * cutFade,
          3 * cutFade,
          i % 3 === 0 ? '#ff74cc' : '#7eeeff',
          '#ffffff',
          ang,
          cutFade * 0.85,
          false,
        );
      }
      c.restore();
    }

    // 3. Phase 2: Sheathe Detonation — exploding crystal-blade shards, shock rings & ground cut fissures!
    if (detonateT > 0.01) {
      const burstFade = (1 - detonateT) ** 1.15;
      const floorOff = FLOOR - cy;

      // Ground slash trench tearing under the corridor!
      c.save();
      c.globalAlpha *= burstFade * 0.9;
      line(c, span * 0.12, floorOff, span * 0.96, floorOff, '#0a0818e8', 5.4);
      line(c, span * 0.14, floorOff - 1, span * 0.94, floorOff - 1, '#84eeff', 2);
      c.restore();

      const shardCount = reduced ? 8 : 20;
      for (let i = 0; i < shardCount; i++) {
        const z = seed01(fx.id * 11 + i * 23.1);
        const nx = span * (0.18 + z * 0.76);
        const a = (i / shardCount) * TAU + z * 0.5;
        const dist = 16 + detonateExpand * (52 + z * 68);
        const sz = (7 + z * 11) * (1 - detonateT * 0.35);
        const tint = i % 3 === 0 ? '#eefcffeb' : i % 3 === 1 ? '#6ee6ffd0' : '#ff9ad6d6';
        drawCrystalBladeShard(c, nx + Math.cos(a) * dist, Math.sin(a) * dist * 0.85, sz, a + detonateT * 5 * (i % 2 === 0 ? 1 : -1), tint);
      }

      if (!reduced) c.globalCompositeOperation = 'lighter';
      for (const frac of [0.32, 0.64, 0.9] as const) {
        drawShockRing3D(
          c,
          span * frac,
          0,
          16 + detonateExpand * 38,
          42 + detonateExpand * 58,
          -0.2,
          frac === 0.64 ? '#ff64c4' : '#6ae8ff',
          '#ffffff',
          4 * burstFade,
          burstFade * 0.92,
        );
      }
      drawCrossStarburst(
        c,
        span * 0.66,
        -4,
        (reduced ? 94 : 205) * burstFade,
        (reduced ? 62 : 128) * burstFade,
        15 * burstFade,
        '#6ae8ff',
        '#ffffff',
        0.1,
        burstFade,
        reduced,
      );
    }

    c.restore();
    return;
  }

  if (fx.skillId === 'yuta-speech') {
    drawYutaSwordRain(c, fx, reduced);
    return;
  }

  // Ultimate P Skill: Authentic Mutual Love · Wild Anime Sword-Tempest (真赝相爱 · 狂风剑岚)!
  drawYutaSwordTempest(c, fx, reduced);
}

export function drawYutaSummonStrike(c: Canvas, fx: Effect, x: number, y: number, t: number, reduced: boolean): void {
  const reach = Math.min(138, fx.w * 0.58);
  const fade = decay(t, 0.2, 0.8);
  const style = fx.attackStyle ?? 0;

  c.save();
  c.translate(x, y + 8);
  c.scale(fx.facing, 1);
  c.globalAlpha *= fade;

  if (style === 0) {
    // Style 0: Rika Overhead Double-Claw Ground Smash (巨爪重锤砸地)!
    const floorOff = FLOOR - (y + 8);
    c.fillStyle = '#180624e8';
    c.fillRect(-reach * 0.85, floorOff - 8, reach * 1.7, 16);
    if (!reduced) c.globalCompositeOperation = 'lighter';
    for (let i = -2; i <= 2; i++) {
      const px = i * (reach * 0.34);
      const ph = (68 - Math.abs(i) * 14) * easeOut(unit(t * 4)) * fade;
      shard(c, px, floorOff, i * 12, -ph, 0.34, i % 2 === 0 ? '#ff64c4' : '#c05cff');
      shard(c, px, floorOff, i * 8, -ph * 0.72, 0.16, '#ffffff');
    }
    drawShockRing3D(c, 0, floorOff - 4, reach * 0.92, 22, 0, '#e85aff', '#ffffff', 4 * fade, fade * 0.92);
  } else if (style === 2) {
    // Style 2: Rika Screaming Cursed Roar Pressure Burst (过咒咆哮震爆)!
    if (!reduced) c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const r = reach * (0.36 + easeOut(unit((t - i * 0.08) * 2.5)) * (0.62 + i * 0.18));
      drawShockRing3D(c, 10, -16, r * 0.5, r * 0.88, 0, i % 2 === 0 ? '#ff52b8' : '#b85eff', '#ffffff', 3.8 * fade, fade * 0.9);
    }
    drawCrossStarburst(c, 16, -16, 118 * fade, 82 * fade, 11 * fade, '#ff48b0', '#ffffff', 0.1, fade, reduced);
  } else {
    // Style 1: Rika Twin Crossing Spectral Claw Gashes (怨灵横扫撕裂)!
    for (let i = 0; i < 3; i++) {
      c.save();
      c.translate(0, (i - 1) * 15);
      c.rotate(-0.36 + i * 0.16);
      crescent(c, reach * 1.32, 26, '#1a0624', 0.82);
      crescent(c, reach * 1.24, 21, i % 2 === 0 ? '#e85aff' : '#ff64b8', 0.46);
      crescent(c, reach * 1.14, 16, '#ffffff', 0.2);
      c.restore();
    }
    drawCrossStarburst(c, reach * 0.34, -8, 86 * fade, 58 * fade, 9 * fade, '#ff4ea4', '#ffffff', 0, fade, reduced);
  }
  c.restore();
}
