import { drawNightParadeSpirits, drawRainbowDragon } from './geto-summons-art';
import { drawCrossStarburst, drawShockRing3D } from './limitless-sakuga';
import { coil, crescent, decay, disc, easeOut, seed01, shard, TAU, unit, type Canvas } from './technique-brush';
import type { Effect, Player } from './types';

const FLOOR = 448;

function drawPlayfulCloudWhipArc(c: Canvas, radius: number, from: number, to: number, thickness: number, fade: number, reduced: boolean): void {
  const steps = 22;
  const span = to - from;
  if (Math.abs(span) < 0.06 || fade <= 0.02) return;

  const fillTaperedArc = (rBias: number, halfWidth: number, color: string): void => {
    c.beginPath();
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const a = from + u * span;
      // Needle-sharp pointed taper at both ends (zero blunt round caps!).
      const taper = Math.sin(u * Math.PI) ** 0.78;
      const rOuter = radius + rBias + halfWidth * taper;
      const px = Math.cos(a) * rOuter;
      const py = Math.sin(a) * rOuter * 0.76;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    for (let i = steps; i >= 0; i--) {
      const u = i / steps;
      const a = from + u * span;
      const taper = Math.sin(u * Math.PI) ** 1.15;
      const rInner = Math.max(8, radius + rBias - halfWidth * 0.62 * taper);
      c.lineTo(Math.cos(a) * rInner, Math.sin(a) * rInner * 0.76);
    }
    c.closePath();
    c.fillStyle = color;
    c.fill();
  };

  c.save();
  // 1. Pitch-black high-contrast anime sumi brush silhouette.
  fillTaperedArc(0, thickness * 1.05, '#0e040ef0');
  // 2. Iconic lacquered crimson Playful Cloud core sweep.
  fillTaperedArc(thickness * 0.12, thickness * 0.68, '#df1c36');
  // 3. Blazing antique-gold cutting sheen & pure white-gold hot leading edge!
  fillTaperedArc(thickness * 0.34, thickness * 0.28, '#ffd97e');
  fillTaperedArc(thickness * 0.44, thickness * 0.12, '#fff8e2');

  if (!reduced) {
    // 4. Razor kinetic sparks tearing off the whip's leading edge (sharp shards, zero dots!).
    for (let i = 0; i < 5; i++) {
      const u = 0.25 + (i / 5) * 0.65;
      const a = from + u * span;
      const r = radius + thickness * 0.42;
      const lx = Math.cos(a) * r;
      const ly = Math.sin(a) * r * 0.76;
      const tx = -Math.sin(a) * Math.sign(span);
      const ty = Math.cos(a) * Math.sign(span) * 0.76;
      shard(c, lx, ly, tx * (28 + (i % 2) * 16), ty * (22 + (i % 2) * 12), 0.14, i % 2 === 0 ? '#ffe49e' : '#d278ff');
    }
  }
  c.restore();
}

function drawPlayfulCloudGroundCrack(c: Canvas, startX: number, span: number, floorOff: number, fade: number, seed: number, reduced: boolean): void {
  if (fade <= 0.02) return;
  c.save();
  c.globalAlpha *= fade;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const segs = reduced ? 4 : 8;
  for (let i = 0; i < segs; i++) {
    const s = seed + i * 29.3;
    const gx = startX + (i / segs) * span;
    const gw = 18 + seed01(s) * 24;
    const dip = 4 + seed01(s + 2) * 9;
    c.strokeStyle = '#0e0412f0';
    c.lineWidth = 3.4;
    c.beginPath();
    c.moveTo(gx - 5, floorOff + 1);
    c.lineTo(gx + gw * 0.38, floorOff - dip);
    c.lineTo(gx + gw * 0.72, floorOff + dip * 0.65);
    c.lineTo(gx + gw, floorOff);
    c.stroke();
    c.strokeStyle = i % 2 === 0 ? '#ff4658c8' : '#ffd278b8';
    c.lineWidth = 1.3;
    c.stroke();
    if (!reduced && i % 2 === 0) {
      const loft = 10 + seed01(s + 5) * 34 * (1 - fade * 0.25);
      const sz = 4 + seed01(s + 7) * 5;
      c.fillStyle = '#14081a';
      c.fillRect(gx + gw * 0.3, floorOff - loft, sz, sz * 0.75);
    }
  }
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
    // Special Grade Cursed Tool: Playful Cloud (游云) coiled crimson-gold windup flare!
    const coilR = 24 + build * 26;
    c.save();
    c.translate(x, y);
    c.scale(player.facing, 1);
    drawPlayfulCloudWhipArc(c, coilR, -2.1 + amount * 3.4, -0.3 + amount * 3.4, 9 + build * 6, build * 0.9, reduced);
    c.restore();
    drawShockRing3D(c, x + player.facing * 14, y - 4, 14 + build * 28, 28 + build * 18, -0.25, '#e8243c', '#ffe294', 2.6, build * 0.9);
    drawCrossStarburst(
      c,
      x + player.facing * 18,
      y - 6,
      (reduced ? 58 : 124) * star,
      (reduced ? 36 : 74) * star,
      8 * star,
      '#ff384e',
      '#ffe8a2',
      -0.15,
      star,
      reduced,
    );
  } else if (id === 'geto-dragon') {
    // High aerial dark-pearl curse portal tearing open behind Geto for Rainbow Dragon (特级咒灵·虹龙)!
    const px = player.x - player.facing * 32;
    const py = player.y - 122;
    disc(c, px, py, 20 + build * 26, 36 + build * 44, '#0c081ee8');
    drawShockRing3D(c, px, py, 24 + build * 32, 42 + build * 48, 0.14, '#88eeff', '#fff0c8', 3.2, build * 0.94);
    drawCrossStarburst(c, px, py, (reduced ? 66 : 138) * star, (reduced ? 48 : 96) * star, 9 * star, '#70e0ff', '#ffffff', amount * 0.25, star, reduced);
  } else if (id === 'geto-parade') {
    // Multiple pitch-black Night Parade of a Hundred Demons portals opening strictly BEHIND Geto!
    for (let i = 0; i < 3; i++) {
      const px = player.x - player.facing * (44 + i * 42);
      const py = player.y - 60 - (i === 1 ? 46 : i === 2 ? 18 : 0);
      const r = (14 + build * 22) * (1 - i * 0.08);
      disc(c, px, py, r * 0.72, r * 1.25, '#090314eb');
      drawShockRing3D(c, px, py, r * 0.85, r * 1.4, 0.1, '#a84cff', '#ffd89e', 2.4, build * 0.88);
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
  const fade = decay(t, 0.22, 0.78) ** 1.18;
  if (fade <= 0.01) return;

  if (fx.skillId === 'geto-playful-cloud') {
    // Special Grade Cursed Tool: Playful Cloud (游云) — ferocious 3-beat anime martial whip-combo & ground-shattering slam!
    const originX = fx.facing === 1 ? fx.x : fx.x + fx.w;
    const cy = fx.y + fx.h * 0.5;
    const span = Math.max(150, fx.w * 0.96);
    const floorOff = FLOOR - cy;

    // Echo beats: crisp focused impact bursts synced to follow-through combo strikes (never overlapping stiff rods!).
    if (fx.echo === true) {
      const blast = easeOut(unit(t * 2.4));
      const eFade = decay(t, 0.16, 0.84) ** 1.25;
      const ix = span * 0.72;
      c.save();
      c.translate(originX, cy);
      c.scale(fx.facing, 1);
      c.globalAlpha *= eFade;
      shard(c, ix - 44 * blast, 24 * blast, 118 * blast, -54 * blast, 0.28, '#12040ef2');
      shard(c, ix - 38 * blast, 20 * blast, 108 * blast, -48 * blast, 0.16, '#e6223c');
      shard(c, ix - 30 * blast, 16 * blast, 92 * blast, -40 * blast, 0.09, '#ffe296');
      shard(c, ix - 32 * blast, -26 * blast, 96 * blast, 52 * blast, 0.15, '#c464ff');
      drawShockRing3D(c, ix, 0, 18 + blast * 34, 42 + blast * 44, -0.18, '#ff3248', '#ffe49e', 4.2 * eFade, eFade * 0.94);
      if (!reduced) c.globalCompositeOperation = 'lighter';
      drawCrossStarburst(c, ix, -4, (reduced ? 72 : 148) * eFade, (reduced ? 48 : 96) * eFade, 11 * eFade, '#ff344a', '#ffe8a8', 0.24, eFade, reduced);
      c.restore();
      return;
    }

    const beat = Math.min(2, Math.floor(t * 3));
    const beatT = (t * 3) % 1;
    const sweep = easeOut(unit(beatT * 1.9));
    const beatFade = Math.sin(unit(beatT) * Math.PI) ** 0.42;

    c.save();
    c.translate(originX, cy);
    c.scale(fx.facing, 1);
    c.globalAlpha *= decay(t, 0.78, 0.22);

    if (beat === 0) {
      // Beat 1: Ascending Crimson-Gold Whip Hook Lash!
      const rad = span * 0.56;
      c.save();
      c.translate(span * 0.28, 6);
      c.rotate(-0.26);
      drawPlayfulCloudWhipArc(c, rad, 0.95 - sweep * 2.35, 0.95, 22, beatFade, reduced);
      c.restore();
      const hitX = span * (0.58 + sweep * 0.22);
      const hitY = -16 * sweep;
      if (!reduced) {
        for (let i = 0; i < 6; i++) {
          const s = fx.id * 11 + i * 23;
          shard(
            c,
            hitX - 24 + seed01(s) * 28,
            hitY + (seed01(s + 2) - 0.5) * 44,
            48 + seed01(s + 4) * 42,
            -16 + seed01(s + 6) * 24,
            0.22,
            i % 2 === 0 ? '#ffd87c' : '#ff3048',
          );
        }
      }
      drawShockRing3D(c, hitX, hitY, 14 + sweep * 26, 36 + sweep * 32, -0.25, '#e8223c', '#ffe49e', 3.6 * beatFade, beatFade * 0.9);
      drawCrossStarburst(
        c,
        hitX,
        hitY,
        (reduced ? 66 : 136) * beatFade,
        (reduced ? 44 : 88) * beatFade,
        9 * beatFade,
        '#ff384e',
        '#ffe8a4',
        -0.2,
        beatFade,
        reduced,
      );
    } else if (beat === 1) {
      // Beat 2: Fierce Reverse Diagonal Cross-Lash + Cursed Violet Lightning!
      const rad = span * 0.62;
      c.save();
      c.translate(span * 0.34, -8);
      c.rotate(0.28);
      drawPlayfulCloudWhipArc(c, rad, -1.25, -1.25 + sweep * 2.45, 24, beatFade, reduced);
      // Secondary trailing whip arc for blistering 3-section velocity!
      c.globalAlpha *= 0.72;
      drawPlayfulCloudWhipArc(c, rad * 0.82, -1.0, -1.0 + sweep * 2.1, 14, beatFade, reduced);
      c.restore();

      const hitX = span * (0.64 + sweep * 0.22);
      const hitY = 6;
      if (!reduced) {
        c.strokeStyle = '#d47cff';
        c.lineWidth = 2.4;
        c.beginPath();
        c.moveTo(span * 0.22, -26);
        c.lineTo(hitX * 0.72, -4);
        c.lineTo(hitX * 0.86, 12);
        c.lineTo(hitX + 26, -6);
        c.stroke();
      }
      drawShockRing3D(c, hitX, hitY, 16 + sweep * 30, 40 + sweep * 38, 0.22, '#c858ff', '#ffe49e', 3.8 * beatFade, beatFade * 0.92);
      drawCrossStarburst(
        c,
        hitX,
        hitY,
        (reduced ? 72 : 148) * beatFade,
        (reduced ? 46 : 96) * beatFade,
        10 * beatFade,
        '#ff3850',
        '#ffe49e',
        0.34,
        beatFade,
        reduced,
      );
    } else {
      // Beat 3: Catastrophic Playful Cloud Heavy Slam Finisher (碎地赤金重击爆裂)!
      const slam = easeOut(unit(beatT * 2.1));
      const hitX = span * (0.72 + slam * 0.2);
      const rad = span * 0.68;

      // Ground fissure & blasted rubble under the impact zone!
      drawPlayfulCloudGroundCrack(c, span * 0.22, span * 0.84, floorOff, beatFade * 0.95, fx.id * 17, reduced);

      // Massive overhead-to-forward crimson-gold kinetic shock cone + twin whip arc!
      c.save();
      c.translate(span * 0.36, -6);
      c.rotate(-0.08);
      drawPlayfulCloudWhipArc(c, rad, -1.35, -1.35 + slam * 2.65, 30, beatFade, reduced);
      c.restore();

      // Blasting shock cone tearing horizontally forward from Geto's strike!
      const coneGrad = c.createLinearGradient(span * 0.14, 0, hitX + 44, 0);
      coneGrad.addColorStop(0, '#14041200');
      coneGrad.addColorStop(0.35, '#8c1228a8');
      coneGrad.addColorStop(0.76, '#ff344ce0');
      coneGrad.addColorStop(1, '#fff0c8');
      c.save();
      if (!reduced) c.globalCompositeOperation = 'lighter';
      c.globalAlpha *= beatFade * 0.88;
      c.fillStyle = coneGrad;
      c.beginPath();
      c.moveTo(span * 0.16, -10);
      c.quadraticCurveTo(hitX * 0.65, -48 * slam, hitX + 44, 0);
      c.quadraticCurveTo(hitX * 0.65, 48 * slam, span * 0.16, 10);
      c.closePath();
      c.fill();
      c.restore();

      drawShockRing3D(c, hitX, 0, 20 + slam * 44, 48 + slam * 56, 0, '#ff2c44', '#ffe8a4', 4.8 * beatFade, beatFade * 0.95);
      drawShockRing3D(c, hitX - 18, floorOff - 4, 28 + slam * 68, 16 + slam * 16, 0, '#b84cff', '#ffe092', 3.4 * beatFade, beatFade * 0.88);
      if (!reduced) c.globalCompositeOperation = 'lighter';
      drawCrossStarburst(
        c,
        hitX,
        -4,
        (reduced ? 84 : 176) * beatFade,
        (reduced ? 58 : 118) * beatFade,
        13 * beatFade,
        '#ff344a',
        '#fff0c4',
        0.12,
        beatFade,
        reduced,
      );
    }

    c.restore();
    return;
  }

  if (fx.skillId === 'geto-dragon') {
    const originX = fx.castOrigin?.x ?? (fx.facing === 1 ? fx.x : fx.x + fx.w);
    drawRainbowDragon(c, originX, FLOOR, fx.facing, Math.max(360, fx.w), t, fx.id, reduced);
    return;
  }

  if (fx.skillId === 'geto-parade') {
    const originX = fx.castOrigin?.x ?? (fx.facing === 1 ? fx.x + fx.w * 0.22 : fx.x + fx.w * 0.78);
    drawNightParadeSpirits(c, originX, FLOOR, fx.facing, Math.max(340, fx.w * 0.65), t, fx.id, reduced);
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
