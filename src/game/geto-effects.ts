import { drawCrossStarburst, drawShockRing3D } from './limitless-sakuga';
import { skillTexture } from './skill-textures';
import { coil, crescent, decay, disc, easeOut, line, seed01, shard, TAU, unit, type Canvas } from './technique-brush';
import type { Effect, Player } from './types';

const FLOOR = 448;

function drawPlayfulCloudSegment(c: Canvas, x1: number, y1: number, x2: number, y2: number, thick: number): void {
  c.save();
  c.lineCap = 'round';
  // Deep ink rim
  line(c, x1, y1, x2, y2, '#16060e', thick + 4.4);
  // Iconic crimson lacquered Playful Cloud rod
  line(c, x1, y1, x2, y2, '#d82236', thick);
  // Gloss highlight along rod
  line(c, x1, y1 - 1, x2, y2 - 1, '#ff9aa0', Math.max(1.2, thick * 0.32));
  // Antique gold end-caps / chain rings
  disc(c, x1, y1, thick * 0.62, thick * 0.62, '#f6c86e');
  disc(c, x2, y2, thick * 0.62, thick * 0.62, '#f6c86e');
  c.restore();
}

function drawUzumakiSpiralCore(c: Canvas, cx: number, cy: number, radius: number, spin: number, alpha: number, reduced: boolean): void {
  if (alpha <= 0.02 || radius <= 2) return;
  c.save();
  c.translate(cx, cy);
  c.globalAlpha *= alpha;

  if (!reduced) c.globalCompositeOperation = 'lighter';
  const bloom = c.createRadialGradient(0, 0, radius * 0.15, 0, 0, radius * 2.05);
  bloom.addColorStop(0, '#fff2cf');
  bloom.addColorStop(0.32, '#e8a852cc');
  bloom.addColorStop(0.62, '#9a36ff70');
  bloom.addColorStop(1, '#1a063000');
  disc(c, 0, 0, radius * 2.05, radius * 1.92, bloom);

  c.globalCompositeOperation = 'source-over';
  disc(c, 0, 0, radius * 0.88, radius * 0.88, '#0b0516f6');

  // Grotesque swirling 4,000-curse obsidian-gold Uzumaki spiral arms!
  const arms = reduced ? 2 : 5;
  for (let arm = 0; arm < arms; arm++) {
    const offset = (arm * TAU) / arms + spin;
    coil(c, radius * 1.12, radius * 0.16, offset, 4.5, 0.86, '#090314', 7.8);
    coil(c, radius * 1.06, radius * 0.18, offset - 0.06, 4.4, 0.85, arm % 2 === 0 ? '#f6c372' : '#c468ff', arm % 2 === 0 ? 3.5 : 2.6);
  }

  // Eerie glowing cursed spirit eyes spiraling within the grotesque Uzumaki mass!
  if (!reduced) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + spin * 0.8;
      const er = radius * (0.42 + (i % 2) * 0.24);
      const ex = Math.cos(a) * er;
      const ey = Math.sin(a) * er * 0.9;
      disc(c, ex, ey, 3.8, 2.2, i % 2 === 0 ? '#ffd884' : '#e09cff');
      disc(c, ex, ey, 1.4, 1.4, '#14041e');
    }
  }

  disc(c, 0, 0, radius * 0.24, radius * 0.24, '#05020a');
  drawShockRing3D(c, 0, 0, radius * 1.22, radius * 0.44, spin * 0.4, '#c468ff', '#fff0c8', 2.4, 0.88);
  drawCrossStarburst(c, 0, 0, radius * 2.0, radius * 1.18, radius * 0.18, '#b850ff', '#ffe2a0', spin * 0.2, 0.9, reduced);
  c.restore();
}

export function drawGetoWindup(c: Canvas, player: Player, x: number, y: number, amount: number, reduced: boolean): void {
  const id = player.pose?.skill?.id ?? '';
  const build = easeOut(unit(amount * 1.12));
  const star = Math.sin(amount * Math.PI) ** 0.72;
  c.save();

  if (id === 'geto-playful-cloud') {
    // Special Grade Cursed Tool: Playful Cloud (游云) 3-section crimson staff whipping into stance!
    const spin = amount * 5.2;
    c.save();
    c.translate(x, y);
    c.scale(player.facing, 1);
    const ax = Math.cos(spin) * 28;
    const ay = Math.sin(spin) * 18;
    drawPlayfulCloudSegment(c, -22, 10, 6, -6, 6.2);
    drawPlayfulCloudSegment(c, 6, -6, 26 + ax * 0.4, -14 + ay * 0.4, 6.2);
    c.restore();
    drawCrossStarburst(
      c,
      x + player.facing * 18,
      y - 6,
      (reduced ? 54 : 112) * star,
      (reduced ? 34 : 68) * star,
      7 * star,
      '#ff4858',
      '#ffe49e',
      -0.15,
      star,
      reduced,
    );
  } else if (id === 'geto-dragon') {
    // High aerial dark-pearl curse portal tearing open for Rainbow Dragon (特级咒灵·虹龙)!
    const px = player.x + player.facing * 36;
    const py = player.y - 108;
    disc(c, px, py, 20 + build * 26, 36 + build * 44, '#0c081ee8');
    drawShockRing3D(c, px, py, 24 + build * 32, 42 + build * 48, 0.14, '#88eeff', '#fff0c8', 3.2, build * 0.94);
    drawCrossStarburst(c, px, py, (reduced ? 66 : 138) * star, (reduced ? 48 : 96) * star, 9 * star, '#70e0ff', '#ffffff', amount * 0.25, star, reduced);
  } else if (id === 'geto-parade') {
    // Multiple pitch-black Night Parade of a Hundred Demons portals opening behind Geto!
    for (let i = 0; i < 3; i++) {
      const px = player.x - player.facing * (34 + i * 38);
      const py = player.y - 54 - i * 34;
      const r = (14 + build * 22) * (1 - i * 0.12);
      disc(c, px, py, r * 0.72, r * 1.25, '#090314eb');
      drawShockRing3D(c, px, py, r * 0.85, r * 1.4, 0.1, '#a84cff', '#ffd89e', 2.4, build * 0.88);
      // Glowing cursed eyes peering from inside each portal!
      disc(c, px + player.facing * 4, py - 5, 3, 2, '#ff5c72');
      disc(c, px + player.facing * 4, py + 7, 2.5, 1.8, '#e89eff');
    }
    drawCrossStarburst(c, x, y, (reduced ? 56 : 114) * star, (reduced ? 38 : 76) * star, 7 * star, '#a84cff', '#ffe0a8', 0, star, reduced);
  } else {
    // Apocalyptic hovering 4,000-Curse Maximum: Uzumaki swirling behind Geto's shoulder!
    const vortexX = player.x - player.facing * 26;
    const vortexY = player.y - 108;
    const r = 18 + build * (reduced ? 36 : 56);
    drawUzumakiSpiralCore(c, vortexX, vortexY, r, reduced ? 0.5 : amount * 12, 0.35 + build * 0.65, reduced);
    if (!reduced) {
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 14; i++) {
        const s = i * 29.7;
        const cyc = (amount * 2.6 + seed01(s)) % 1;
        const a = (i / 14) * TAU + amount * 2.6;
        const dist = (r * 2.5 + 38) * (1 - cyc * 0.82);
        c.globalAlpha = Math.sin(cyc * Math.PI) * 0.86;
        shard(
          c,
          vortexX + Math.cos(a) * dist,
          vortexY + Math.sin(a) * dist * 0.8,
          -Math.cos(a) * 28,
          -Math.sin(a) * 22,
          0.2,
          i % 2 === 0 ? '#ffd88a' : '#c86cff',
        );
      }
    }
    drawCrossStarburst(c, x, y, (reduced ? 58 : 124) * star, (reduced ? 40 : 82) * star, 8 * star, '#b84eff', '#ffe49e', amount * 0.3, star, reduced);
  }
  c.restore();
}

export function drawGetoRelease(c: Canvas, fx: Effect, reduced: boolean): void {
  const t = unit(fx.progress);
  const fade = decay(t, 0.22, 0.78) ** 1.2;
  if (fade <= 0.01) return;

  if (fx.skillId === 'geto-playful-cloud') {
    // Special Grade Cursed Tool: Playful Cloud (游云) ferocious 3-section red staff whirlwind & kinetic smash!
    const originX = fx.facing === 1 ? fx.x : fx.x + fx.w;
    const cy = fx.y + fx.h * 0.5;
    const span = Math.max(130, fx.w * (0.62 + 0.44 * easeOut(t * 7)));
    const echo = fx.echo === true;
    c.save();
    c.translate(originX, cy);
    c.scale(fx.facing, 1);
    c.globalAlpha *= fade;

    // Sweeping scarlet-gold-obsidian kinetic staff blur arcs!
    const angles = echo ? [-0.52, 0.38] : [-0.2, 0.14];
    for (const ang of angles) {
      c.save();
      c.translate(span * (echo ? 0.62 : 0.48), echo ? -8 : 2);
      c.rotate(ang);
      crescent(c, span * 1.06, echo ? 44 : 38, '#14050e', 0.86);
      crescent(c, span * 1.0, echo ? 36 : 32, '#e8283e', 0.56);
      crescent(c, span * 0.92, echo ? 26 : 22, '#ffd478', 0.26);
      c.restore();
    }

    // Physical 3-section Playful Cloud crimson rods & gold chains whipping through the strike!
    const whip = easeOut(unit(t * 3.8));
    const j0x = span * 0.18;
    const j0y = 8 - whip * 20;
    const j1x = span * (0.48 + whip * 0.08);
    const j1y = echo ? -26 + whip * 32 : -18 + whip * 22;
    const j2x = span * (0.78 + whip * 0.12);
    const j2y = echo ? 18 - whip * 38 : -4 + whip * 12;
    const j3x = span * (1.02 + whip * 0.08);
    const j3y = echo ? -18 + whip * 14 : 16 - whip * 24;
    drawPlayfulCloudSegment(c, j0x, j0y, j1x, j1y, 6.8);
    drawPlayfulCloudSegment(c, j1x, j1y, j2x, j2y, 6.8);
    drawPlayfulCloudSegment(c, j2x, j2y, j3x, j3y, 6.8);

    if (!reduced) c.globalCompositeOperation = 'lighter';
    drawCrossStarburst(c, j3x, j3y, (reduced ? 76 : 156) * fade, (reduced ? 50 : 102) * fade, 12 * fade, '#ff4054', '#ffe49e', 0.18, fade, reduced);
    c.restore();
    return;
  }

  if (fx.skillId === 'geto-dragon') {
    // Special Grade Curse: Rainbow Dragon (特级咒灵·虹龙) sweeping across the entire arena!
    const originX = fx.facing === 1 ? fx.x : fx.x + fx.w;
    const fly = easeOut(unit(t * 1.7));
    const span = Math.max(320, fx.w);
    const dragonX = originX + fx.facing * (-40 + fly * (span + 120));
    const dragonY = FLOOR - 115 + Math.sin(t * Math.PI * 2.4) * 28;
    const dragonFade = easeOut(unit(t * 7)) * decay(t, 0.72, 0.28);

    c.save();
    c.globalAlpha *= dragonFade;

    // Iridescent pearl-cyan / lavender / gold wind tunnel trailing behind Rainbow Dragon!
    c.save();
    c.translate(originX, FLOOR - 102);
    c.scale(fx.facing, 1);
    if (!reduced) c.globalCompositeOperation = 'lighter';
    const wakeLen = Math.max(60, Math.abs(dragonX - originX));
    const trailGrad = c.createLinearGradient(0, 0, wakeLen, 0);
    trailGrad.addColorStop(0, '#88eeff00');
    trailGrad.addColorStop(0.45, '#a8e8ff66');
    trailGrad.addColorStop(0.8, '#e8d0ff99');
    trailGrad.addColorStop(1, '#ffffffcc');
    c.fillStyle = trailGrad;
    c.beginPath();
    c.moveTo(0, -14);
    c.quadraticCurveTo(wakeLen * 0.55, -58, wakeLen, -28);
    c.lineTo(wakeLen, 28);
    c.quadraticCurveTo(wakeLen * 0.55, 58, 0, 14);
    c.closePath();
    c.fill();
    drawShockRing3D(c, wakeLen * 0.82, 0, 22, 62, 0, '#96eeff', '#ffffff', 3.4 * dragonFade, dragonFade * 0.85);
    c.restore();

    // Render our bespoke transparent Rainbow Dragon illustration swooping forward!
    const img = skillTexture('geto-dragon');
    if (img !== undefined) {
      const drawW = 356;
      const drawH = (drawW * img.naturalHeight) / Math.max(1, img.naturalWidth);
      c.save();
      c.translate(dragonX, dragonY);
      c.scale(fx.facing, 1);
      c.rotate(Math.cos(t * Math.PI * 2.4) * 0.09);
      c.drawImage(img, -drawW * 0.62, -drawH * 0.5, drawW, drawH);
      c.restore();
    } else {
      // Clean fallback pearlescent dragon crest if image still loading.
      c.save();
      c.translate(dragonX, dragonY);
      c.scale(fx.facing, 1);
      crescent(c, 220, 46, '#ffffff', 0.45);
      c.restore();
    }

    drawCrossStarburst(
      c,
      dragonX + fx.facing * 86,
      dragonY - 8,
      (reduced ? 66 : 138) * dragonFade,
      (reduced ? 48 : 98) * dragonFade,
      10 * dragonFade,
      '#86ecff',
      '#fff0c8',
      t * 3,
      dragonFade,
      reduced,
    );
    c.restore();
    return;
  }

  if (fx.skillId === 'geto-parade') {
    // Night Parade of a Hundred Demons (百鬼夜行 · 裂口女巨剪 + 咒灵群魔奔流)!
    const cx = fx.x + fx.w * 0.5;
    const reach = fx.w * 0.5;
    const paradeFade = easeOut(unit(t * 6)) * decay(t, 0.76, 0.24);
    c.save();
    c.globalAlpha *= paradeFade;

    // 1. Dark cursed fog flooding the battlefield floor!
    const mist = c.createLinearGradient(0, FLOOR - 140, 0, FLOOR + 18);
    mist.addColorStop(0, '#12052000');
    mist.addColorStop(0.55, '#1d0834aa');
    mist.addColorStop(1, '#090314e8');
    c.fillStyle = mist;
    c.fillRect(cx - reach, FLOOR - 140, reach * 2, 158);

    // 2. Surging waves of our bespoke illustrated Night Parade (Kuchisake-Onna + Eyeball + Shadow Oni + Centipede)!
    const paradeImg = skillTexture('geto-parade');
    if (paradeImg !== undefined) {
      const drawW = 330;
      const drawH = (drawW * paradeImg.naturalHeight) / Math.max(1, paradeImg.naturalWidth);
      const waves = reduced ? 1 : 2;
      for (let w = 0; w < waves; w++) {
        const cyc = (t * 1.45 + w * 0.5) % 1;
        const alphaW = Math.sin(cyc * Math.PI) ** 0.7 * paradeFade;
        const px = cx - fx.facing * reach * 0.65 + fx.facing * cyc * reach * 1.55;
        const py = FLOOR - drawH * 0.52 - (w === 1 ? 26 : 6) + Math.sin(cyc * TAU) * 10;
        c.save();
        c.globalAlpha = alphaW * (w === 0 ? 0.96 : 0.74);
        c.translate(px, py);
        c.scale(fx.facing * (w === 0 ? 1 : 0.86), w === 0 ? 1 : 0.86);
        c.drawImage(paradeImg, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
        c.restore();
      }
    }

    // 3. Giant spectral Kuchisake-Onna Shears (裂口女巨剪) snapping shut periodically!
    const snapCycle = (t * 3.4) % 1;
    const openAngle = (1 - easeOut(unit(snapCycle * 2.2))) * 0.52 + 0.04;
    const shearX = cx + fx.facing * (reach * 0.34);
    const shearY = FLOOR - 96;
    c.save();
    c.translate(shearX, shearY);
    c.scale(fx.facing, 1);
    c.globalAlpha = paradeFade * (snapCycle < 0.72 ? 0.94 : 0.4);
    for (const s of [-1, 1] as const) {
      c.save();
      c.rotate(s * openAngle);
      c.fillStyle = '#0c0818';
      c.beginPath();
      c.moveTo(-24, 0);
      c.lineTo(106, s * 10);
      c.lineTo(128, 0);
      c.lineTo(16, -s * 14);
      c.closePath();
      c.fill();
      c.fillStyle = '#dce4f5';
      c.beginPath();
      c.moveTo(-12, 0);
      c.lineTo(104, s * 6);
      c.lineTo(122, 0);
      c.lineTo(18, -s * 8);
      c.closePath();
      c.fill();
      c.restore();
    }
    if (snapCycle > 0.38 && snapCycle < 0.58) {
      drawCrossStarburst(c, 82, 0, 128, 68, 12, '#ff4872', '#ffffff', 0, 0.95, reduced);
    }
    c.restore();

    c.restore();
    return;
  }

  // Maximum: Uzumaki (极之番·漩涡) — Apocalyptic 4,000-Curse molten-gold & abyssal-violet spiral cannon!
  const originX = fx.facing === 1 ? fx.x : fx.x + fx.w;
  const cy = fx.y + fx.h * 0.48;
  const surge = easeOut(unit(t * 5.6));
  const length = Math.max(180, fx.w * (0.28 + 0.78 * surge));
  const r = (reduced ? 44 : 58) * (0.45 + 0.65 * surge) * (0.42 + 0.58 * fade);
  const cel = reduced ? 0 : Math.floor(t * 32);

  c.save();
  c.translate(originX, cy);
  c.scale(fx.facing, 1);

  const floorOff = FLOOR - cy;
  c.save();
  c.globalAlpha = fade * 0.92;
  c.fillStyle = '#12051ec8';
  c.fillRect(-16, floorOff - 8, length + 42, 16);
  for (let i = 0; i < (reduced ? 5 : 14); i++) {
    const s = fx.id * 17 + i * 31;
    const rx = (i / 14) * length;
    const loft = 8 + seed01(s) * 48 * (1 - fade * 0.25);
    const sz = 4 + seed01(s + 2) * 7;
    c.fillStyle = '#160a22';
    c.strokeStyle = i % 2 === 0 ? '#f6c372' : '#c064ff';
    c.lineWidth = 1.1;
    c.fillRect(rx, floorOff - loft, sz, sz * 0.8);
    c.strokeRect(rx, floorOff - loft, sz, sz * 0.8);
  }
  c.restore();

  drawUzumakiSpiralCore(c, 18, 0, r * 1.2, t * 14, fade, reduced);

  c.globalAlpha = fade * 0.94;
  c.fillStyle = '#0c041af0';
  c.fillRect(10, -r * 1.32, length, r * 2.64);

  if (!reduced) c.globalCompositeOperation = 'lighter';
  const beamGrad = c.createLinearGradient(0, -r * 1.15, 0, r * 1.15);
  beamGrad.addColorStop(0, '#882eff00');
  beamGrad.addColorStop(0.2, '#b048ffdd');
  beamGrad.addColorStop(0.42, '#f8c46eee');
  beamGrad.addColorStop(0.5, '#ffffff');
  beamGrad.addColorStop(0.58, '#f8c46eee');
  beamGrad.addColorStop(0.8, '#b048ffdd');
  beamGrad.addColorStop(1, '#882eff00');
  c.fillStyle = beamGrad;
  c.fillRect(12, -r * 1.15, length + 32, r * 2.3);

  c.lineWidth = reduced ? 3 : 4.8;
  for (let helix = 0; helix < 2; helix++) {
    c.strokeStyle = helix === 0 ? '#ffd888' : '#d278ff';
    c.beginPath();
    for (let s = 0; s <= 18; s++) {
      const u = s / 18;
      const hx = 16 + u * length;
      const hy = Math.sin(u * 14 - t * 24 + helix * Math.PI) * r * 0.92;
      if (s === 0) c.moveTo(hx, hy);
      else c.lineTo(hx, hy);
    }
    c.stroke();
  }

  const rings = reduced ? 3 : 6;
  for (let i = 0; i < rings; i++) {
    const f = (i + 0.2 + (reduced ? 0 : (t * 2.6) % 0.2)) / rings;
    if (f > 1) continue;
    drawShockRing3D(
      c,
      16 + f * length,
      0,
      r * (0.3 + f * 0.35),
      r * (1.1 + f * 1.1),
      0,
      i % 2 === 0 ? '#f6bd66' : '#c05cff',
      '#ffffff',
      4.2 * fade,
      fade * 0.9,
    );
  }
  drawCrossStarburst(c, length + 16, 0, (reduced ? 105 : 210) * fade, (reduced ? 82 : 158) * fade, 18 * fade, '#b84aff', '#ffe49e', cel * 0.12, fade, reduced);
  c.restore();
}

export function drawGetoSummonStrike(c: Canvas, fx: Effect, x: number, y: number, t: number, reduced: boolean): void {
  const reach = Math.min(104, fx.w * 0.48);
  const fade = decay(t, 0.22, 0.78);
  c.save();
  c.translate(x, y + 10);
  c.scale(fx.facing, 1);
  c.rotate(-0.42);
  c.globalAlpha *= fade;
  for (let i = 0; i < 2; i++) {
    c.translate(0, i * 11);
    const span = reach * (1.3 - i * 0.16);
    crescent(c, span * 1.06, 20, '#0a0418', 0.8);
    crescent(c, span, 18, '#c868ff', 0.42);
    crescent(c, span * 0.9, 16, '#fff0ff', 0.16);
  }
  drawCrossStarburst(c, reach * 0.25, -4, 56 * fade, 36 * fade, 6 * fade, '#a844ff', '#f8d8ff', 0.2, fade, reduced);
  c.restore();
}
