import { drawCrossStarburst, drawShockRing3D } from './limitless-sakuga';
import { coil, crescent, decay, disc, easeOut, seed01, shard, TAU, unit, type Canvas } from './technique-brush';
import type { Effect, Player } from './types';

const FLOOR = 448;

function drawUzumakiSpiralCore(c: Canvas, cx: number, cy: number, radius: number, spin: number, alpha: number, reduced: boolean): void {
  if (alpha <= 0.02 || radius <= 2) return;
  c.save();
  c.translate(cx, cy);
  c.globalAlpha *= alpha;

  // Outer crimson-violet-gold cursed atmosphere bloom.
  if (!reduced) c.globalCompositeOperation = 'lighter';
  const bloom = c.createRadialGradient(0, 0, radius * 0.15, 0, 0, radius * 1.95);
  bloom.addColorStop(0, '#fff2cf');
  bloom.addColorStop(0.32, '#e8a852cc');
  bloom.addColorStop(0.62, '#9a36ff70');
  bloom.addColorStop(1, '#1a063000');
  disc(c, 0, 0, radius * 1.95, radius * 1.85, bloom);

  // Pitch-black abyssal cursed mass core.
  c.globalCompositeOperation = 'source-over';
  disc(c, 0, 0, radius * 0.86, radius * 0.86, '#0b0516f2');

  // Multi-arm swirling golden-violet Uzumaki cursed spiral arms!
  const arms = reduced ? 2 : 4;
  for (let arm = 0; arm < arms; arm++) {
    const offset = (arm * TAU) / arms + spin;
    coil(c, radius * 1.08, radius * 0.16, offset, 4.4, 0.86, '#0b0416', 7.2);
    coil(c, radius * 1.04, radius * 0.18, offset - 0.06, 4.3, 0.85, arm % 2 === 0 ? '#f6c372' : '#c468ff', arm % 2 === 0 ? 3.4 : 2.6);
  }
  disc(c, 0, 0, radius * 0.24, radius * 0.24, '#05020a');
  drawShockRing3D(c, 0, 0, radius * 1.18, radius * 0.42, spin * 0.4, '#c468ff', '#fff0c8', 2.4, 0.88);
  drawCrossStarburst(c, 0, 0, radius * 1.95, radius * 1.15, radius * 0.18, '#b850ff', '#ffe2a0', spin * 0.2, 0.9, reduced);
  c.restore();
}

export function drawGetoWindup(c: Canvas, player: Player, x: number, y: number, amount: number, reduced: boolean): void {
  const id = player.pose?.skill?.id ?? '';
  const build = easeOut(unit(amount * 1.12));
  const star = Math.sin(amount * Math.PI) ** 0.72;
  c.save();

  if (id === 'geto-uzumaki') {
    // Apocalyptic hovering Maximum: Uzumaki swirling behind Geto's shoulder!
    const vortexX = player.x - player.facing * 26;
    const vortexY = player.y - 104;
    const r = 16 + build * (reduced ? 34 : 52);
    drawUzumakiSpiralCore(c, vortexX, vortexY, r, reduced ? 0.5 : amount * 11, 0.35 + build * 0.65, reduced);
    if (!reduced) {
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 12; i++) {
        const s = i * 29.7;
        const cyc = (amount * 2.5 + seed01(s)) % 1;
        const a = (i / 12) * TAU + amount * 2.4;
        const dist = (r * 2.4 + 34) * (1 - cyc * 0.82);
        c.globalAlpha = Math.sin(cyc * Math.PI) * 0.85;
        shard(
          c,
          vortexX + Math.cos(a) * dist,
          vortexY + Math.sin(a) * dist * 0.8,
          -Math.cos(a) * 26,
          -Math.sin(a) * 20,
          0.2,
          i % 2 === 0 ? '#ffd88a' : '#c86cff',
        );
      }
    }
    drawCrossStarburst(c, x, y, (reduced ? 58 : 124) * star, (reduced ? 40 : 82) * star, 8 * star, '#b84eff', '#ffe49e', amount * 0.3, star, reduced);
  } else if (id === 'geto-charge') {
    // Dual-palm cursed pressure convergence + purple-white cross glint!
    const pull = 36 * (1 - build * 0.72);
    drawShockRing3D(c, x, y, pull * 1.15, pull * 0.85, amount * 2.5, '#b850ff', '#ffffff', 2.8, build * 0.9);
    disc(c, x, y, 7 + build * 9, 7 + build * 9, '#120624');
    drawCrossStarburst(c, x, y, (reduced ? 52 : 108) * star, (reduced ? 34 : 70) * star, 6 + 5 * star, '#a83eff', '#f2d4ff', -0.1, star, reduced);
  } else if (id === 'geto-absorb') {
    // Spiraling jade & amethyst energy condensing into a dense Curse Orb!
    const r = 42 * (1 - build * 0.75);
    disc(c, x, y + 4, 8 + build * 7, 8 + build * 7, '#0d0618');
    drawShockRing3D(c, x, y + 4, r + 10, (r + 10) * 0.52, amount * 3, '#6ce892', '#e8ffe6', 2.4, 0.86);
    drawCrossStarburst(c, x, y + 4, (reduced ? 48 : 92) * star, (reduced ? 32 : 62) * star, 5 + 4 * star, '#48d67a', '#dcffd6', amount * 0.4, star, reduced);
  } else {
    // Spirit Gate rift opening ahead of Geto!
    const px = player.x + player.facing * 42;
    const py = player.y - 34;
    disc(c, px, py, 14 + build * 18, 22 + build * 26, '#0a0418e8');
    drawShockRing3D(c, px, py, 18 + build * 22, 26 + build * 30, 0.12, '#a84cff', '#f6dcff', 2.6, build * 0.92);
    drawCrossStarburst(c, px, py, 64 * star, 44 * star, 6 * star, '#9e3eff', '#f2d8ff', 0, star, reduced);
  }
  c.restore();
}

export function drawGetoRelease(c: Canvas, fx: Effect, reduced: boolean): void {
  const t = unit(fx.progress);
  const fade = decay(t, 0.25, 0.75) ** 1.25;
  if (fade <= 0.01) return;

  if (fx.skillId === 'geto-absorb') {
    const cx = fx.x + fx.w * 0.5 + fx.facing * 10;
    const cy = fx.y + fx.h * 0.5;
    const expand = easeOut(unit(t * 2.4));
    c.save();
    if (!reduced) c.globalCompositeOperation = 'lighter';
    // Rising jade-gold empowerment light pillar + expanding healing rings!
    const col = c.createLinearGradient(cx - 42, 0, cx + 42, 0);
    col.addColorStop(0, '#44d87800');
    col.addColorStop(0.35, '#76f2a0aa');
    col.addColorStop(0.5, '#ffffff');
    col.addColorStop(0.65, '#ffe694aa');
    col.addColorStop(1, '#44d87800');
    c.globalAlpha = fade * (reduced ? 0.55 : 0.88);
    c.fillStyle = col;
    c.fillRect(cx - 38 * (1 - t * 0.4), FLOOR - 240 * expand, 76 * (1 - t * 0.4), 244 * expand);
    drawShockRing3D(c, cx, FLOOR - 8, 24 + expand * 96, 12 + expand * 28, 0, '#62eb94', '#ffffff', 4 * fade, fade);
    drawShockRing3D(c, cx, cy, 18 + expand * 74, 18 + expand * 74, t * 2, '#f4d274', '#ffffff', 2.8 * fade, fade * 0.85);
    drawCrossStarburst(c, cx, cy, (reduced ? 76 : 155) * fade, (reduced ? 54 : 112) * fade, 12 * fade, '#52df86', '#f2ffd8', t * 0.4, fade, reduced);
    c.restore();
    return;
  }

  if (fx.skillId === 'geto-charge') {
    const originX = fx.facing === 1 ? fx.x : fx.x + fx.w;
    const cy = fx.y + fx.h * 0.52;
    const len = Math.max(96, fx.w * (0.48 + 0.58 * easeOut(t * 4.5)));
    const h = (fx.echo === true ? 62 : 46) * (0.5 + 0.65 * easeOut(t * 5)) * fade;
    c.save();
    c.translate(originX, cy);
    c.scale(fx.facing, 1);

    // High-contrast abyssal obsidian-violet shockwave surge + incandescent core!
    c.globalAlpha = fade * 0.94;
    c.fillStyle = '#0e051df0';
    c.beginPath();
    c.moveTo(-12, -h * 0.36);
    c.quadraticCurveTo(len * 0.55, -h * 1.32, len + 26, 0);
    c.quadraticCurveTo(len * 0.55, h * 1.32, -12, h * 0.36);
    c.closePath();
    c.fill();

    if (!reduced) c.globalCompositeOperation = 'lighter';
    const grad = c.createLinearGradient(0, 0, len + 24, 0);
    grad.addColorStop(0, '#c062ff');
    grad.addColorStop(0.55, '#9e38ff');
    grad.addColorStop(1, '#ffffff');
    c.fillStyle = grad;
    c.beginPath();
    c.moveTo(-6, -h * 0.24);
    c.quadraticCurveTo(len * 0.58, -h * 0.88, len + 18, 0);
    c.quadraticCurveTo(len * 0.58, h * 0.88, -6, h * 0.24);
    c.closePath();
    c.fill();

    c.fillStyle = '#ffffff';
    c.beginPath();
    c.moveTo(0, -h * 0.12);
    c.quadraticCurveTo(len * 0.62, -h * 0.42, len + 8, 0);
    c.quadraticCurveTo(len * 0.62, h * 0.42, 0, h * 0.12);
    c.closePath();
    c.fill();

    for (let i = 0; i < (reduced ? 2 : 4); i++) {
      const f = (i + 0.3) / 4;
      drawShockRing3D(c, len * f, 0, 14 + f * 18, h * (0.9 + f * 0.6), 0, '#c060ff', '#ffffff', 3.4 * fade, fade * 0.9);
    }
    drawCrossStarburst(c, len * 0.86, 0, (reduced ? 66 : 132) * fade, (reduced ? 48 : 96) * fade, 11 * fade, '#b64eff', '#ffe0ff', 0.2, fade, reduced);
    c.restore();
    return;
  }

  // Maximum: Uzumaki (极之番·漩涡) — Apocalyptic full-corridor molten-gold & abyssal-violet spiral cannon!
  const originX = fx.facing === 1 ? fx.x : fx.x + fx.w;
  const cy = fx.y + fx.h * 0.48;
  const surge = easeOut(unit(t * 5.6));
  const length = Math.max(180, fx.w * (0.28 + 0.78 * surge));
  const r = (reduced ? 44 : 58) * (0.45 + 0.65 * surge) * (0.42 + 0.58 * fade);
  const cel = reduced ? 0 : Math.floor(t * 32);

  c.save();
  c.translate(originX, cy);
  c.scale(fx.facing, 1);

  // 1. Scorched ground fissure & tumbling rock chunks torn beneath Uzumaki!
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

  // 2. Massive swirling dark-gold Uzumaki mouth anchored at launch origin!
  drawUzumakiSpiralCore(c, 18, 0, r * 1.18, t * 14, fade, reduced);

  // 3. Obsidian-violet ink envelope + molten-gold outer torrent + blinding pure-white core!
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

  // Helical golden-violet spiral energy ribbons twisting down the cannon length!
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

  // 4. Supersonic 3D Mach rings + roaring spearhead starburst!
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
