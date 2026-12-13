import { drawRikaUltimateStand } from './creature-sprites';
import { drawCrossStarburst, drawShockRing3D } from './limitless-sakuga';
import { drawGlowingSphere3D, type Sphere3DPalette } from './sphere-3d';
import { crescent, decay, disc, easeOut, line, seed01, shard, TAU, unit, type Canvas } from './technique-brush';
import type { Effect, Player } from './types';

const FLOOR = 448;

const PURE_LOVE_PALETTE: Sphere3DPalette = {
  core: '#ffffff',
  mid: '#e63e9c',
  rim: '#ffe0f4',
  glow: '#ff64bc',
  deep: '#560b44',
  haze: '#2b052400',
  spark: '#ffb4e4',
  sparkAlt: '#9cecff',
};

function drawThinIceShard(c: Canvas, x: number, y: number, sz: number, rot: number, tint: string): void {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.beginPath();
  c.moveTo(-sz * 0.9, -sz * 0.2);
  c.lineTo(0, -sz * 0.85);
  c.lineTo(sz * 1.15, -sz * 0.08);
  c.lineTo(sz * 0.28, sz * 0.72);
  c.lineTo(-sz * 0.72, sz * 0.45);
  c.closePath();
  c.fillStyle = tint;
  c.fill();
  c.strokeStyle = '#ffffffeb';
  c.lineWidth = 1.4;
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
    // Glowing cyclops Rika eye awakening inside the dark rift!
    const eyeR = 4 + build * 7;
    disc(c, rx + player.facing * 6, ry - 18, eyeR * 2.1, eyeR * 1.35, '#ff48b088');
    disc(c, rx + player.facing * 6, ry - 18, eyeR, eyeR * 0.7, '#ffffff');
    drawCrossStarburst(c, x, y, (reduced ? 56 : 112) * star, (reduced ? 38 : 74) * star, 7 * star, '#d65cff', '#ffe2f8', 0.14, star, reduced);
  } else if (id === 'yuta-ice') {
    // Sky Manipulation (Thin Ice Breaker): grabbing and warping translucent glass space ahead!
    const gx = x + player.facing * (34 + build * 20);
    const gy = y - 6;
    c.save();
    c.translate(gx, gy);
    c.scale(player.facing, 1);
    c.globalAlpha = build * 0.75;
    c.fillStyle = '#8ceeff48';
    c.strokeStyle = '#e0fbff';
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(-18, -46 * build);
    c.quadraticCurveTo(22, -14, 16, 44 * build);
    c.quadraticCurveTo(-10, 12, -18, -46 * build);
    c.closePath();
    c.fill();
    c.stroke();
    // Fracture cracks spreading across the pinched sky surface!
    line(c, -10, -24 * build, 18, 4, '#ffffff', 1.8);
    line(c, 18, 4, -8, 28 * build, '#a8f2ff', 1.5);
    c.restore();
    drawCrossStarburst(c, gx, gy, (reduced ? 58 : 118) * star, (reduced ? 38 : 76) * star, 7 * star, '#56d8ff', '#ffffff', -0.2, star, reduced);
  } else if (id === 'yuta-speech') {
    // Snake & Fangs cursed speech sigil flaring around Yuta's cheek/mouth!
    const mouthX = player.x + player.facing * 26;
    const mouthY = y - 10;
    const pull = 44 * (1 - build * 0.72);
    drawShockRing3D(c, mouthX, mouthY, pull, pull * 0.82, 0, '#ff4cb8', '#fff0fa', 2.8, build * 0.92);
    // Stylized Snake & Fangs marks.
    c.strokeStyle = '#ff68c8';
    c.lineWidth = 2.6;
    c.beginPath();
    c.arc(mouthX, mouthY - 8, 8, Math.PI * 0.15, Math.PI * 0.85);
    c.stroke();
    drawCrossStarburst(c, mouthX, mouthY, (reduced ? 58 : 118) * star, (reduced ? 44 : 86) * star, 7 * star, '#eb3eb8', '#ffd8f4', 0, star, reduced);
  } else {
    // Pure Love Beam · Authentic Mutual Love windup: Full Manifestation Rika looms behind Yuta charging the Pure Love 3D Orb!
    const rikaX = player.x - player.facing * 36;
    const rikaY = player.y - 6;
    drawRikaUltimateStand(c, rikaX, rikaY, player.facing, 0.35 + build * 0.65, 1.2 + build * 0.16);

    const orbX = x + player.facing * 34;
    const orbY = y - 12;
    const orbR = 14 + build * (reduced ? 26 : 38);
    drawGlowingSphere3D(c, { x: orbX, y: orbY, radius: orbR, phase: amount * 8, palette: PURE_LOVE_PALETTE, reduced, intensity: 1.15 });
    drawCrossStarburst(c, orbX, orbY, (reduced ? 72 : 158) * star, (reduced ? 48 : 106) * star, 11 * star, '#ff48a4', '#ffffff', amount * 0.3, star, reduced);

    if (!reduced) {
      for (const side of [-1, 1] as const) {
        const bx = player.x + side * (48 + build * 46);
        line(c, bx, player.y - 2, bx + side * 8, player.y - 36 - build * 44, '#ffd4ec', 2.8);
      }
    }
  }
  c.restore();
}

export function drawYutaBackdrop(c: Canvas, fx: Effect, camera: number, width: number, height: number, reduced: boolean): void {
  const t = unit(fx.progress);
  const fade = easeOut(unit(t * 5.2)) * decay(t, 0.72, 0.28);
  if (fade <= 0.01) return;

  c.save();
  // Authentic Mutual Love twilight rose-indigo sword-graveyard horizon!
  const sky = c.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#0c061ae6');
  sky.addColorStop(0.5, '#290e38d8');
  sky.addColorStop(0.84, '#4c1444cc');
  sky.addColorStop(1, '#14061cf2');
  c.globalAlpha = fade * (reduced ? 0.56 : 0.92);
  c.fillStyle = sky;
  c.fillRect(camera - 24, 0, width + 48, height);

  if (!reduced) {
    c.globalCompositeOperation = 'lighter';
    const horizon = c.createRadialGradient(fx.x + fx.w * 0.5, FLOOR - 46, 24, fx.x + fx.w * 0.5, FLOOR - 46, width * 0.62);
    horizon.addColorStop(0, '#ff88cc68');
    horizon.addColorStop(0.45, '#ffd88438');
    horizon.addColorStop(1, '#00000000');
    c.fillStyle = horizon;
    c.fillRect(camera - 24, 0, width + 48, height);
  }
  c.restore();
}

export function drawYutaRelease(c: Canvas, fx: Effect, reduced: boolean): void {
  const t = unit(fx.progress);
  const fade = decay(t, 0.22, 0.78) ** 1.22;
  if (fade <= 0.01) return;

  if (fx.skillId === 'yuta-ice') {
    // Copied Sky Manipulation: Thin Ice Breaker (薄冰破) — Phase 1 cracks spread across warped glass space, Phase 2 shatters into shards!
    const originX = fx.facing === 1 ? fx.x : fx.x + fx.w;
    const cx = originX + fx.facing * fx.w * 0.54;
    const cy = fx.y + fx.h * 0.5;
    const crackGrow = easeOut(unit(t * 2.8));
    const shatterT = unit((t - 0.28) / 0.72);
    const shatterExpand = easeOut(shatterT);
    const echo = fx.echo === true;
    const radius = Math.max(96, fx.w * (echo ? 0.58 : 0.48)) * (0.42 + 0.68 * crackGrow);

    c.save();
    c.translate(cx, cy);
    c.scale(fx.facing, 1);
    c.globalAlpha *= decay(t, 0.62, 0.38);

    // 0. Translucent pinched glass-sky pane visible before it shatters!
    if (shatterT < 0.45) {
      const paneAlpha = (1 - shatterT / 0.45) * 0.55;
      c.save();
      c.globalAlpha *= paneAlpha;
      c.fillStyle = '#9cf4ff44';
      c.strokeStyle = '#e8fcff';
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(-radius * 0.58, -radius * 0.62);
      c.lineTo(radius * 0.48, -radius * 0.48);
      c.lineTo(radius * 0.62, radius * 0.52);
      c.lineTo(-radius * 0.44, radius * 0.64);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    }

    // 1. Pitch-black jagged dimensional shatter spiderweb ripped in thin air!
    c.strokeStyle = '#090b18f0';
    c.lineWidth = reduced ? 3 : 4.8;
    const rays = reduced ? 6 : 11;
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * TAU + (echo ? 0.24 : 0) + (seed01(fx.id + i * 17) - 0.5) * 0.22;
      const len = radius * (0.65 + seed01(fx.id + i * 31) * 0.55);
      const midX = Math.cos(a) * len * 0.52 + Math.sin(a) * 10;
      const midY = Math.sin(a) * len * 0.42 - Math.cos(a) * 8;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(midX, midY);
      c.lineTo(Math.cos(a) * len, Math.sin(a) * len * 0.78);
      c.stroke();
    }

    // 2. Luminous crystalline ice-blue crack highlights!
    if (!reduced) c.globalCompositeOperation = 'lighter';
    c.strokeStyle = echo ? '#ffffff' : '#96f2ff';
    c.lineWidth = 2.2;
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * TAU + (echo ? 0.24 : 0) + (seed01(fx.id + i * 17) - 0.5) * 0.22;
      const len = radius * (0.6 + seed01(fx.id + i * 31) * 0.5);
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(Math.cos(a) * len, Math.sin(a) * len * 0.74);
      c.stroke();
    }

    // 3. Flying faceted thin-ice glass shards exploding outward in Phase 2!
    if (shatterT > 0.01) {
      c.globalCompositeOperation = 'source-over';
      const shardCount = reduced ? 6 : 16;
      for (let i = 0; i < shardCount; i++) {
        const z = seed01(fx.id * 7 + i * 23.1);
        const a = (i / shardCount) * TAU + z * 0.4;
        const dist = radius * (0.18 + shatterExpand * (0.62 + z * 0.58));
        const sz = (8 + z * 12) * (1 - shatterT * 0.35);
        const tint = i % 3 === 0 ? '#e6fbffe0' : i % 3 === 1 ? '#6cd8ffc8' : '#b8c8ffd4';
        drawThinIceShard(c, Math.cos(a) * dist, Math.sin(a) * dist * 0.78, sz, a + shatterT * 4.2 * (i % 2 === 0 ? 1 : -1), tint);
      }
      drawCrossStarburst(
        c,
        0,
        0,
        (reduced ? 72 : 168) * (1 - shatterT * 0.7),
        (reduced ? 54 : 118) * (1 - shatterT * 0.7),
        13 * (1 - shatterT * 0.7),
        '#54d4ff',
        '#ffffff',
        0.12,
        1 - shatterT * 0.7,
        reduced,
      );
    }
    c.restore();
    return;
  }

  if (fx.skillId === 'yuta-speech') {
    // Full-screen bilateral Cursed Speech sonic-boom shockwaves + bold 「别动」 calligraphy!
    const cx = fx.x + fx.w * 0.5 + fx.facing * 14;
    const cy = fx.y + fx.h * 0.44;
    const reach = fx.w * 0.54;
    c.save();
    c.translate(cx, cy);
    c.globalAlpha *= fade;
    if (!reduced) c.globalCompositeOperation = 'lighter';
    drawCrossStarburst(c, 0, 0, (reduced ? 86 : 188) * fade, (reduced ? 56 : 118) * fade, 14 * fade, '#eb3eb8', '#ffe4f8', 0, fade, reduced);
    for (const side of [-1, 1] as const) {
      for (let i = 0; i < (reduced ? 3 : 5); i++) {
        const pulse = easeOut(unit((t - i * 0.09) * 1.95));
        if (pulse <= 0.01) continue;
        const dist = side * (24 + reach * (0.16 + pulse * 0.82));
        const ry = 26 + pulse * 68 + i * 10;
        const rx = 12 + pulse * 24;
        drawShockRing3D(c, dist, 0, rx, ry, 0, i % 2 === 0 ? '#ff4cb8' : '#b268ff', '#ffffff', (5.2 - i * 0.7) * fade, fade * 0.92);
      }
    }
    // Bold glowing Cursed Speech calligraphy 「别动」 floating over the resonance center!
    c.globalCompositeOperation = 'source-over';
    const scalePop = 0.85 + easeOut(unit(t * 4)) * 0.35;
    c.scale(scalePop, scalePop);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '900 38px "Songti SC","Noto Serif CJK SC",serif';
    c.lineWidth = 6;
    c.strokeStyle = '#18051ef0';
    c.strokeText('别动', 0, -28);
    c.fillStyle = '#ffe8fa';
    c.fillText('别动', 0, -28);
    c.restore();
    return;
  }

  // Ultimate: Pure Love Beam · Authentic Mutual Love (纯爱炮 · 真赝相爱 + 邪去侮之梯)!
  const originX = fx.facing === 1 ? fx.x : fx.x + fx.w;
  const cy = fx.y + fx.h * 0.5;
  const surge = easeOut(unit(t * 5.2));
  const length = Math.max(220, fx.w * (0.3 + 0.76 * surge));
  const beamR = (reduced ? 44 : 60) * (0.45 + 0.65 * surge) * (0.4 + 0.6 * fade);

  c.save();

  // 1. Embedded glowing Authentic Mutual Love katanas erupting along the beam floor!
  const bladeCount = reduced ? 5 : 12;
  for (let i = 0; i < bladeCount; i++) {
    const z = seed01(fx.id + i * 13.7);
    const rise = easeOut(unit((t - z * 0.12) * 8));
    const h = (36 + z * 60) * rise;
    const bx = originX + fx.facing * ((i + 0.5) / bladeCount) * length;
    const by = FLOOR - z * 10;
    c.save();
    c.translate(bx, by);
    c.rotate((z - 0.5) * 0.5);
    c.globalAlpha = fade * 0.92;
    line(c, 0, 2, 0, -h, '#0c061a', 6.8);
    line(c, 0, 0, 0, -h * 0.78, i % 2 === 0 ? '#ffb0dc' : '#b6eeff', 2.6);
    line(c, 0, 0, 0, -h * 0.72, '#ffffff', 1.2);
    line(c, -7, -h * 0.78, 7, -h * 0.78, '#ffe6a8', 3);
    c.restore();
  }

  // 2. Full Manifestation Roaring Rika looming behind the Pure Love launch point!
  drawRikaUltimateStand(c, originX - fx.facing * 24, FLOOR - 6, fx.facing, fade * 0.95, 1.32);

  c.translate(originX, cy);
  c.scale(fx.facing, 1);

  // 3. Incandescent 3D Pure Love Sphere + Colossal Pure Love Plasma Beam (纯爱炮)!
  drawGlowingSphere3D(c, { x: 22, y: 0, radius: beamR * 0.98, phase: t * 14, palette: PURE_LOVE_PALETTE, reduced, intensity: 1.25 });

  c.globalAlpha = fade * 0.94;
  c.fillStyle = '#180522e8';
  c.fillRect(16, -beamR * 1.28, length, beamR * 2.56);

  if (!reduced) c.globalCompositeOperation = 'lighter';
  const beamGrad = c.createLinearGradient(0, -beamR * 1.15, 0, beamR * 1.15);
  beamGrad.addColorStop(0, '#ff48a400');
  beamGrad.addColorStop(0.18, '#d438ffdd');
  beamGrad.addColorStop(0.4, '#ff7ec6f2');
  beamGrad.addColorStop(0.5, '#ffffff');
  beamGrad.addColorStop(0.6, '#ff7ec6f2');
  beamGrad.addColorStop(0.82, '#d438ffdd');
  beamGrad.addColorStop(1, '#ff48a400');
  c.fillStyle = beamGrad;
  c.fillRect(18, -beamR * 1.15, length + 32, beamR * 2.3);

  // Double-helix rose-white & violet love-curse energy ribbons twisting down the cannon!
  c.lineWidth = reduced ? 3 : 4.8;
  for (let helix = 0; helix < 2; helix++) {
    c.strokeStyle = helix === 0 ? '#ffe0f4' : '#d66aff';
    c.beginPath();
    for (let s = 0; s <= 18; s++) {
      const u = s / 18;
      const hx = 20 + u * length;
      const hy = Math.sin(u * 13 - t * 24 + helix * Math.PI) * beamR * 0.9;
      if (s === 0) c.moveTo(hx, hy);
      else c.lineTo(hx, hy);
    }
    c.stroke();
  }

  // Supersonic shock rings along the Pure Love cannon.
  const rings = reduced ? 3 : 6;
  for (let i = 0; i < rings; i++) {
    const f = (i + 0.18 + (reduced ? 0 : (t * 2.5) % 0.2)) / rings;
    if (f > 1) continue;
    drawShockRing3D(c, 20 + f * length, 0, beamR * (0.28 + f * 0.3), beamR * (1.08 + f * 0.95), 0, '#ff5cb4', '#ffffff', 4 * fade, fade * 0.88);
  }

  // 4. Descending Angel's Jacob's Ladder (邪去侮之梯) radiant golden-white sky pillar near blast impact!
  if (t > 0.28) {
    const ladT = unit((t - 0.28) / 0.72);
    const ladAlpha = easeOut(unit(ladT * 4)) * decay(ladT, 0.45, 0.55);
    const ladX = length * 0.68;
    const ladW = (reduced ? 72 : 112) * (0.65 + 0.35 * ladAlpha);
    c.save();
    c.globalAlpha = ladAlpha * (reduced ? 0.55 : 0.92);
    const colGrad = c.createLinearGradient(ladX - ladW, 0, ladX + ladW, 0);
    colGrad.addColorStop(0, '#ffe48a00');
    colGrad.addColorStop(0.28, '#ffd478aa');
    colGrad.addColorStop(0.5, '#ffffff');
    colGrad.addColorStop(0.72, '#ffd478aa');
    colGrad.addColorStop(1, '#ffe48a00');
    c.fillStyle = colGrad;
    c.fillRect(ladX - ladW, -FLOOR, ladW * 2, FLOOR + 120);
    drawShockRing3D(c, ladX, -140, ladW * 1.1, 22, 0, '#ffe082', '#ffffff', 3.4, ladAlpha * 0.9);
    drawShockRing3D(c, ladX, FLOOR - cy - 6, ladW * 1.35, 24, 0, '#ffd478', '#ffffff', 4, ladAlpha * 0.92);
    c.restore();
  }

  drawCrossStarburst(c, length + 16, 0, (reduced ? 105 : 210) * fade, (reduced ? 78 : 155) * fade, 16 * fade, '#ff4ea6', '#ffffff', t * 3, fade, reduced);
  c.restore();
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
