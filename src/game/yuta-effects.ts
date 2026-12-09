import { drawCrossStarburst, drawShockRing3D } from './limitless-sakuga';
import { crescent, decay, disc, easeOut, line, seed01, shard, unit, type Canvas } from './technique-brush';
import type { Effect, Player } from './types';

const FLOOR = 448;

export function drawYutaWindup(c: Canvas, player: Player, x: number, y: number, amount: number, reduced: boolean): void {
  const id = player.pose?.skill?.id ?? '';
  const build = easeOut(unit(amount * 1.15));
  const star = Math.sin(amount * Math.PI) ** 0.7;
  c.save();

  if (id === 'yuta-sweep') {
    // Ice-cyan pure-white Iai draw glint pulsing at katana tip!
    const tipX = player.x - player.facing * (30 + 20 * build);
    const tipY = y + 12;
    drawCrossStarburst(c, tipX, tipY, (reduced ? 56 : 114) * star, (reduced ? 34 : 68) * star, 6 + 5 * star, '#38a8ff', '#d8faff', -0.18, star, reduced);
    drawShockRing3D(c, player.x, player.y - 44, 24 + build * 36, 12 + build * 10, -0.1, '#68d4ff', '#ffffff', 2.2, build * 0.85);
  } else if (id === 'yuta-dash') {
    // Blazing rose-pink cursed energy igniting along the blade + forward thrust glint!
    const tipX = x + player.facing * (20 + 18 * build);
    const tipY = y - 6;
    drawShockRing3D(c, player.x, player.y - 6, 18 + build * 38, 6 + build * 6, 0, '#ff5ca8', '#ffe4f2', 2.6, build * 0.9);
    drawCrossStarburst(c, tipX, tipY, (reduced ? 66 : 132) * star, (reduced ? 36 : 72) * star, 7 + 5 * star, '#ff4898', '#ffd8ec', 0.08, star, reduced);
  } else if (id === 'yuta-speech') {
    // Snake & Fangs cursed speech sigil + inward-compressing sonic pressure rings!
    const mouthX = player.x + player.facing * 24;
    const mouthY = y - 10;
    const pull = 44 * (1 - build * 0.72);
    drawShockRing3D(c, mouthX, mouthY, pull, pull * 0.82, 0, '#ff4cb8', '#fff0fa', 2.6, build * 0.9);
    drawCrossStarburst(c, mouthX, mouthY, (reduced ? 58 : 118) * star, (reduced ? 44 : 86) * star, 7 * star, '#eb3eb8', '#ffd8f4', 0, star, reduced);
  } else {
    // Authentic Mutual Love domain seal: twin pink/ice rings + emerging spectral katana tips!
    drawShockRing3D(c, player.x, player.y - 4, 30 + build * 72, 10 + build * 10, 0, '#ff68b4', '#e0f8ff', 2.8, build * 0.92);
    drawCrossStarburst(c, x, y - 10, (reduced ? 64 : 130) * star, (reduced ? 46 : 94) * star, 8 * star, '#ff5aa8', '#d4f6ff', amount * 0.25, star, reduced);
    if (!reduced) {
      for (const side of [-1, 1] as const) {
        const bx = player.x + side * (36 + build * 36);
        line(c, bx, player.y - 2, bx + side * 8, player.y - 34 - build * 38, '#ffd4ec', 2.6);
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
  // Authentic Mutual Love twilight rose-indigo celestial sword-graveyard sky!
  const sky = c.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#0a081ae6');
  sky.addColorStop(0.52, '#221034d4');
  sky.addColorStop(0.86, '#3e143ecc');
  sky.addColorStop(1, '#12071cf2');
  c.globalAlpha = fade * (reduced ? 0.56 : 0.92);
  c.fillStyle = sky;
  c.fillRect(camera - 24, 0, width + 48, height);

  // Horizon rose-cyan luminous aurora glow + distant silhouette katanas!
  if (!reduced) {
    c.globalCompositeOperation = 'lighter';
    const horizon = c.createRadialGradient(fx.x + fx.w * 0.5, FLOOR - 40, 20, fx.x + fx.w * 0.5, FLOOR - 40, width * 0.58);
    horizon.addColorStop(0, '#ff88c860');
    horizon.addColorStop(0.45, '#72c8ff34');
    horizon.addColorStop(1, '#00000000');
    c.fillStyle = horizon;
    c.fillRect(camera - 24, 0, width + 48, height);
  }
  c.restore();
}

export function drawYutaRelease(c: Canvas, fx: Effect, reduced: boolean): void {
  const t = unit(fx.progress);
  const fade = decay(t, 0.2, 0.8) ** 1.25;
  if (fade <= 0.01) return;

  if (fx.skillId === 'yuta-sweep') {
    const cx = fx.x + fx.w * 0.5;
    const cy = fx.y + fx.h * 0.52;
    const arc = Math.min(fx.w * 1.18, 285);
    const drive = reduced ? 1 : 0.44 + 0.58 * easeOut(t * 9);
    const echo = fx.echo === true;
    c.save();
    c.translate(cx, cy);
    c.scale(fx.facing, 1);
    c.rotate(echo ? 0.24 - t * 0.2 : -0.14 + t * 0.28);
    c.globalAlpha *= fade;

    // Front + rear sweeping razor dual-crescent arcs (obsidian ink base + ice-cyan/rose aura + white steel core).
    for (const side of [1, -1] as const) {
      c.save();
      if (side === -1) c.rotate(Math.PI);
      const span = arc * drive * (side === 1 ? 1.04 : 0.9);
      const rise = (side === 1 ? 38 : 30) * (0.75 + drive * 0.35);
      crescent(c, span * 1.05, rise * 1.16, '#0b0818', 0.82);
      crescent(c, span, rise, echo ? '#ff5ea8' : '#4ec4ff', 0.48);
      crescent(c, span * 0.96, rise * 0.92, '#ffffff', 0.2);
      c.restore();
    }
    if (!reduced) c.globalCompositeOperation = 'lighter';
    drawShockRing3D(c, 0, 0, arc * 0.52 * drive, 24 * drive, -0.06, echo ? '#ff70b8' : '#68d8ff', '#ffffff', 3.2 * fade, fade * 0.86);
    drawCrossStarburst(c, arc * 0.45 * drive, -6, 78 * fade, 44 * fade, 8 * fade, echo ? '#ff52a0' : '#40b8ff', '#ffffff', 0.15, fade, reduced);
    c.restore();
    return;
  }

  if (fx.skillId === 'yuta-dash') {
    const originX = fx.facing === 1 ? fx.x : fx.x + fx.w;
    const cy = fx.y + fx.h * 0.52;
    const span = Math.max(120, fx.w * (0.68 + 0.44 * easeOut(t * 7.5)));
    c.save();
    c.translate(originX, cy);
    c.scale(fx.facing, 1);
    c.globalAlpha *= fade;

    if (fx.echo === true) {
      // Secondary upward X-cross Iai shockwave explosion!
      const px = span * 0.68;
      for (const ang of [-0.46, 0.42] as const) {
        c.save();
        c.translate(px, -8);
        c.rotate(ang);
        crescent(c, span * 0.92, 42, '#0b0618', 0.78);
        crescent(c, span * 0.88, 38, '#ff5aa8', 0.44);
        crescent(c, span * 0.84, 34, '#ffffff', 0.18);
        c.restore();
      }
      drawCrossStarburst(c, px, -8, (reduced ? 76 : 162) * fade, (reduced ? 58 : 118) * fade, 14 * fade, '#ff4898', '#fff0f8', 0.25, fade, reduced);
      c.restore();
      return;
    }

    // Blazing horizontal pink-white Iai slash tunnel + kicked-up rubble!
    c.save();
    c.translate(span * 0.5, 4);
    c.rotate(-0.14);
    crescent(c, span * 1.12, 44, '#0c0618', 0.84);
    crescent(c, span * 1.06, 38, '#ff4e9c', 0.48);
    crescent(c, span, 34, '#ffffff', 0.2);
    c.restore();

    if (!reduced) c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < (reduced ? 3 : 10); i++) {
      const z = seed01(fx.id + i * 19.3);
      shard(c, span * z * 0.9, (z - 0.5) * 68, 54 + z * 86, (z - 0.5) * 14, 0.16, i % 2 === 0 ? '#ffffff' : '#ff6eb4');
    }
    drawShockRing3D(c, span * 0.3, 0, 18, 42, 0, '#ff5ca8', '#ffffff', 3.4 * fade, fade * 0.9);
    drawCrossStarburst(c, span * 0.92, -10, (reduced ? 82 : 168) * fade, (reduced ? 46 : 96) * fade, 12 * fade, '#ff4696', '#ffdcf0', -0.1, fade, reduced);
    c.restore();
    return;
  }

  if (fx.skillId === 'yuta-speech') {
    // Full-screen bilateral Cursed Speech sonic-boom shock rings!
    const cx = fx.x + fx.w * 0.5 + fx.facing * 14;
    const cy = fx.y + fx.h * 0.45;
    const reach = fx.w * 0.54;
    c.save();
    c.translate(cx, cy);
    c.globalAlpha *= fade;
    if (!reduced) c.globalCompositeOperation = 'lighter';
    drawCrossStarburst(c, 0, 0, (reduced ? 86 : 184) * fade, (reduced ? 56 : 114) * fade, 14 * fade, '#eb3eb8', '#ffe4f8', 0, fade, reduced);
    for (const side of [-1, 1] as const) {
      for (let i = 0; i < (reduced ? 3 : 5); i++) {
        const pulse = easeOut(unit((t - i * 0.06) * 2.6));
        if (pulse <= 0.01) continue;
        const dist = side * (22 + reach * (0.2 + pulse * 0.78));
        const ry = 26 + pulse * 68 + i * 10;
        const rx = 12 + pulse * 24;
        drawShockRing3D(c, dist, 0, rx, ry, 0, i % 2 === 0 ? '#ff4cb8' : '#b268ff', '#ffffff', (5.2 - i * 0.7) * fade, fade * 0.92);
      }
    }
    c.restore();
    return;
  }

  // Authentic Mutual Love (真赝相爱) — Katana graveyard + rapid criss-crossing Iai slash storm!
  const cx = fx.x + fx.w * 0.5;
  const reach = fx.w * 0.5;
  const domainFade = decay(t, 0.72, 0.28);
  c.save();
  c.globalAlpha *= domainFade;

  // 1. Embedded luminous katanas erupting across the ground!
  const bladeCount = reduced ? 6 : 14;
  for (let i = 0; i < bladeCount; i++) {
    const z = seed01(fx.id + i * 13.7);
    const rise = easeOut(unit((t - z * 0.14) * 9));
    const h = (38 + z * 68) * rise;
    const bx = cx + (i / Math.max(1, bladeCount - 1) - 0.5) * reach * 1.94;
    const by = FLOOR - z * 12;
    c.save();
    c.translate(bx, by);
    c.rotate((z - 0.5) * 0.56);
    line(c, 0, 2, 0, -h, '#0c081a', 7.2);
    line(c, 0, 0, 0, -h * 0.78, i % 3 === 0 ? '#ffb0dc' : '#b6e8ff', 2.8);
    line(c, 0, 0, 0, -h * 0.72, '#ffffff', 1.2);
    line(c, -8, -h * 0.78, 8, -h * 0.78, '#ffe0f2', 3.2);
    line(c, 0, -h * 0.8, 0, -h, '#281e3a', 3.4);
    c.restore();
  }

  // 2. High-speed criss-crossing full-arena Iai blade flashes!
  const slashWaves = reduced ? 2 : 5;
  for (let i = 0; i < slashWaves; i++) {
    const phase = (t * 3.1 + i * 0.21) % 1;
    const flash = decay(phase, 0.05, 0.42);
    if (flash <= 0.04) continue;
    const ang = (i % 2 === 0 ? -1 : 1) * (0.2 + (i % 3) * 0.16);
    const sy = FLOOR - 54 - (i % 3) * 32;
    c.save();
    c.translate(cx + (seed01(fx.id + i * 29) - 0.5) * reach * 0.5, sy);
    c.rotate(ang);
    c.globalAlpha = domainFade * flash;
    crescent(c, reach * 1.95, 42, '#080514', 0.82);
    crescent(c, reach * 1.9, 36, i % 2 === 0 ? '#ff64b2' : '#7cd8ff', 0.46);
    crescent(c, reach * 1.84, 30, '#ffffff', 0.18);
    if (!reduced) c.globalCompositeOperation = 'lighter';
    drawCrossStarburst(c, 0, 0, 128 * flash, 54 * flash, 10 * flash, i % 2 === 0 ? '#ff54a8' : '#5ac8ff', '#ffffff', 0, flash, reduced);
    c.restore();
  }

  // Rising cherry-rose & ice starlight motes!
  if (!reduced) {
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 16; i++) {
      const z = seed01(fx.id + 401 + i * 17);
      const mx = cx + (z - 0.5) * reach * 1.9;
      const my = FLOOR - ((t * 1.8 + z) % 1) * 185;
      c.globalAlpha = domainFade * 0.78;
      disc(c, mx, my, 2.5, 2.5, i % 2 === 0 ? '#ffffff' : '#ff9ad0');
    }
  }
  c.restore();
}

export function drawYutaSummonStrike(c: Canvas, fx: Effect, x: number, y: number, t: number, reduced: boolean): void {
  const reach = Math.min(116, fx.w * 0.52);
  const fade = decay(t, 0.22, 0.78);
  c.save();
  c.translate(x, y + 6);
  c.scale(fx.facing, 1);
  c.globalAlpha *= fade;
  for (let i = 0; i < 3; i++) {
    c.save();
    c.translate(0, (i - 1) * 14);
    c.rotate(-0.32 + i * 0.12);
    crescent(c, reach * 1.25, 24, '#18061a', 0.78);
    crescent(c, reach * 1.18, 20, '#ff64b2', 0.44);
    crescent(c, reach * 1.1, 16, '#ffffff', 0.18);
    c.restore();
  }
  drawCrossStarburst(c, reach * 0.32, -8, 74 * fade, 52 * fade, 9 * fade, '#ff4ea4', '#ffffff', 0, fade, reduced);
  c.restore();
}
