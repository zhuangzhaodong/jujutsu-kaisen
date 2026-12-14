import { drawCrossStarburst, drawShockRing3D } from './limitless-sakuga';
import { skillTexture } from './skill-textures';
import { decay, disc, easeOut, seed01, shard, TAU, unit, type Canvas } from './technique-brush';
import type { Facing } from './types';

/** Shared timing constants so engine hit wave syncs cleanly with Rainbow Dragon's hover pause & charge! */
export const RAINBOW_DRAGON_LIFE = 152;
export const RAINBOW_DRAGON_LAUNCH_FRAC = 0.44;

function drawSummonPortal(c: Canvas, x: number, y: number, rx: number, ry: number, rim: string, accent: string, alpha: number): void {
  if (alpha <= 0.02) return;
  c.save();
  c.globalAlpha *= alpha;
  disc(c, x, y, rx * 1.18, ry * 1.18, '#080312e8');
  disc(c, x, y, rx * 0.74, ry * 0.74, '#030108');
  drawShockRing3D(c, x, y, rx * 1.04, ry * 1.04, 0.1, rim, accent, 2.6, 0.9);
  c.restore();
}

/**
 * Special Grade Curse: Rainbow Dragon (特级咒灵·虹龙) —
 * 3-phase choreography:
 * 1. 0.00..0.16 — Slithers majestically out of an aerial curse gate behind Geto.
 * 2. 0.16..0.44 — Hovers & coils clearly in mid-air above/beside Geto (~0.7s pause!) gathering iridescent wind rings.
 * 3. 0.44..1.00 — Snaps forward with a sonic ring and glides gracefully across the entire battlefield!
 */
export function drawRainbowDragon(c: Canvas, originX: number, floorY: number, facing: Facing, span: number, t: number, _id: number, reduced: boolean): void {
  const fade = easeOut(unit(t * 7.5)) * decay(t, 0.84, 0.16);
  if (fade <= 0.01) return;

  const portalX = originX - facing * 52;
  const portalY = floorY - 144;
  const hoverX = originX + facing * 74;
  const hoverY = floorY - 142;
  const totalTravel = Math.max(580, span + 140);

  let dragonX: number;
  let dragonY: number;
  let pitch = 0;
  let dragonScale = 1;
  let flyProgress = 0;

  if (t < 0.16) {
    // Phase 1: Emergence from dark-pearl aerial gate behind Geto.
    const e = easeOut(unit(t / 0.16));
    dragonX = portalX + (hoverX - portalX) * e;
    dragonY = portalY + (hoverY - portalY) * e - Math.sin(e * Math.PI) * 14;
    dragonScale = 0.78 + 0.22 * e;
    pitch = -0.06 * (1 - e);
  } else if (t < RAINBOW_DRAGON_LAUNCH_FRAC) {
    // Phase 2: Clear Mid-Air Hover & Coil Pause (~0.7s) so every scale, horn & claw reads cleanly!
    const p = unit((t - 0.16) / (RAINBOW_DRAGON_LAUNCH_FRAC - 0.16));
    const coilBob = Math.sin(p * Math.PI * 2.0) * 9;
    const pullBack = p > 0.74 ? -easeOut(unit((p - 0.74) / 0.26)) * 22 : Math.sin(p * Math.PI) * 10;
    dragonX = hoverX + facing * pullBack;
    dragonY = hoverY + coilBob;
    dragonScale = 1.0 + (p > 0.74 ? (p - 0.74) * 0.26 : Math.sin(p * Math.PI) * 0.04);
    pitch = Math.cos(p * Math.PI * 2.0) * 0.04;
  } else {
    // Phase 3: Sonic Launch & Majestic Undulating Glide Across the Battlefield!
    flyProgress = unit((t - RAINBOW_DRAGON_LAUNCH_FRAC) / (1 - RAINBOW_DRAGON_LAUNCH_FRAC));
    // Smooth acceleration into steady readable cruise (not an instant blink!).
    const glide = flyProgress < 0.18 ? ((flyProgress / 0.18) ** 1.65) * 0.16 : 0.16 + ((flyProgress - 0.18) / 0.82) * 0.84;
    dragonX = hoverX + facing * (glide * totalTravel);
    dragonY = hoverY + Math.sin(flyProgress * Math.PI * 3.0) * 24 + glide * 18;
    dragonScale = 1.06;
    pitch = Math.cos(flyProgress * Math.PI * 3.0) * 0.065;
  }

  c.save();
  c.globalAlpha *= fade;

  // 1. Swirling dark-pearl summoning gate behind Geto (stays open cleanly through emergence & pause).
  const portalFade = easeOut(unit(t * 9)) * decay(t, 0.44, 0.26);
  drawSummonPortal(c, portalX, portalY, 30, 58, '#88eeff', '#fff0c8', portalFade);

  // 2. Hover-pause gathering aura rings & subtle halo BEHIND Rainbow Dragon so its scales & face stay 100% unobstructed!
  if (t >= 0.12 && t < RAINBOW_DRAGON_LAUNCH_FRAC + 0.12) {
    const p = unit((t - 0.12) / (RAINBOW_DRAGON_LAUNCH_FRAC - 0.12));
    const auraFade = Math.sin(Math.min(1, p) * Math.PI) * decay(t, RAINBOW_DRAGON_LAUNCH_FRAC, 0.12);
    if (auraFade > 0.02) {
      c.save();
      if (!reduced) c.globalCompositeOperation = 'lighter';
      const glow = c.createRadialGradient(dragonX, dragonY, 18, dragonX, dragonY, 175);
      glow.addColorStop(0, '#ffffff34');
      glow.addColorStop(0.45, '#86eeff36');
      glow.addColorStop(0.8, '#c89cff20');
      glow.addColorStop(1, '#86eeff00');
      disc(c, dragonX, dragonY, 175, 92, glow);
      // Contracting wind rings gathering subtly around the dragon's mid-coil behind the head!
      const ringCycle = (t * 4.2) % 1;
      drawShockRing3D(
        c,
        dragonX - facing * 12,
        dragonY + 4,
        36 + (1 - ringCycle) * 58,
        52 + (1 - ringCycle) * 66,
        0.12,
        '#86eeff',
        '#fff4d6',
        2.4,
        auraFade * 0.72,
      );
      c.restore();
    }
  }

  // 3. Explosive sonic launch ring right when Rainbow Dragon breaks out of its hover pause!
  if (t >= RAINBOW_DRAGON_LAUNCH_FRAC && t < RAINBOW_DRAGON_LAUNCH_FRAC + 0.24) {
    const lT = unit((t - RAINBOW_DRAGON_LAUNCH_FRAC) / 0.24);
    const lFade = (1 - lT) ** 1.4;
    drawShockRing3D(c, hoverX + facing * 18, hoverY, 22 + lT * 46, 56 + lT * 82, 0, '#7ceeff', '#ffffff', 5.2 * lFade, lFade * 0.96);
    drawShockRing3D(c, hoverX - facing * 12, hoverY, 16 + lT * 34, 42 + lT * 62, 0, '#d8a6ff', '#fff0c8', 3.4 * lFade, lFade * 0.85);
  }

  // 4. Iridescent cyan-lavender slipstream wake trailing behind Rainbow Dragon during flight!
  if (flyProgress > 0.01) {
    const wakeLen = Math.min(340, Math.max(64, Math.abs(dragonX - hoverX) + 40));
    c.save();
    c.translate(dragonX - facing * wakeLen, dragonY);
    c.scale(facing, 1);
    if (!reduced) c.globalCompositeOperation = 'lighter';
    const trailGrad = c.createLinearGradient(0, 0, wakeLen, 0);
    trailGrad.addColorStop(0, '#88eeff00');
    trailGrad.addColorStop(0.45, '#9ceeff48');
    trailGrad.addColorStop(0.82, '#e4ccff78');
    trailGrad.addColorStop(1, '#ffffff99');
    c.fillStyle = trailGrad;
    c.beginPath();
    c.moveTo(0, -14);
    c.quadraticCurveTo(wakeLen * 0.55, -52, wakeLen, -24);
    c.lineTo(wakeLen, 24);
    c.quadraticCurveTo(wakeLen * 0.55, 52, 0, 14);
    c.closePath();
    c.fill();
    drawShockRing3D(c, wakeLen * 0.84, 0, 18, 56, 0, '#96eeff', '#ffffff', 3.2 * fade, fade * 0.82);
    if (!reduced) {
      for (let i = 0; i < 6; i++) {
        const s = _id * 17 + i * 29;
        const sx = wakeLen * (0.15 + seed01(s) * 0.78);
        const sy = (seed01(s + 2) - 0.5) * 68;
        shard(c, sx, sy, 44 + seed01(s + 4) * 46, (seed01(s + 6) - 0.5) * 10, 0.16, i % 2 === 0 ? '#ffffff' : '#92eeff');
      }
    }
    c.restore();
  }

  // 5. Render 6-frame (2x3) animated Rainbow Dragon sprite sheet — large, crisp, and fully visible during pause & glide!
  const sheet = skillTexture('geto-dragon');
  if (sheet !== undefined && sheet.naturalWidth > 0) {
    const cols = 2;
    const rows = 3;
    const cellW = sheet.naturalWidth / cols;
    const cellH = sheet.naturalHeight / rows;
    const frameIdx = reduced ? 2 : Math.floor(t * 20) % (cols * rows);
    const sx = (frameIdx % cols) * cellW;
    const sy = Math.floor(frameIdx / cols) * cellH;
    const drawW = 416 * dragonScale;
    const drawH = (drawW * cellH) / Math.max(1, cellW);

    c.save();
    // Only clip behind the portal plane during initial emergence so the coiled dragon shines cleanly!
    if (t < 0.22) {
      c.beginPath();
      if (facing === 1) c.rect(portalX - 8, 0, 2400, floorY + 200);
      else c.rect(portalX - 2392, 0, 2400, floorY + 200);
      c.clip();
    }

    c.translate(dragonX, dragonY);
    c.scale(facing, 1);
    c.rotate(pitch);
    c.drawImage(sheet, sx, sy, cellW, cellH, -drawW * 0.52, -drawH * 0.5, drawW, drawH);
    c.restore();
  }

  // 6. Subtle iridescent wind-gleam ahead of Rainbow Dragon's jaws (never obscuring its head or eyes!).
  const glintPower = t < 0.24 ? 0.2 : t < RAINBOW_DRAGON_LAUNCH_FRAC ? 0.25 + 0.4 * unit((t - 0.28) / 0.16) : 0.56;
  drawCrossStarburst(
    c,
    dragonX + facing * 198 * dragonScale,
    dragonY - 4,
    (reduced ? 30 : 58) * fade * glintPower,
    (reduced ? 20 : 38) * fade * glintPower,
    4.5 * fade * glintPower,
    '#7ceeff',
    '#fff0c8',
    t * 3.2,
    fade * glintPower * 0.78,
    reduced,
  );
  c.restore();
}

/**
 * Night Parade of a Hundred Demons (百鬼夜行) —
 * Opens 3 dark portals strictly BEHIND Geto and unleashes 4 intermittent waves of 16 animated anime cursed spirits
 * from our 12-frame (4x3) sprite sheet (Row 0: winged cyclops 4f, Row 1: horned oni 4f, Row 2: centipede 4f)!
 */
export function drawNightParadeSpirits(
  c: Canvas,
  originX: number,
  floorY: number,
  facing: Facing,
  span: number,
  t: number,
  id: number,
  reduced: boolean,
): void {
  const paradeFade = easeOut(unit(t * 5.2)) * decay(t, 0.82, 0.18);
  if (paradeFade <= 0.01) return;

  c.save();
  c.globalAlpha *= paradeFade;

  // 1. Dark cursed mist creeping along the battlefield floor from behind Geto forward.
  const startX = originX - facing * 136;
  const mistW = span + 200;
  const leftX = facing === 1 ? startX : originX + 136 - mistW;
  const mist = c.createLinearGradient(0, floorY - 128, 0, floorY + 18);
  mist.addColorStop(0, '#12052000');
  mist.addColorStop(0.55, '#1d083496');
  mist.addColorStop(1, '#090314e4');
  c.fillStyle = mist;
  c.fillRect(leftX, floorY - 128, mistW, 146);

  // 2. Three swirling pitch-black summoning portals strictly BEHIND Geto!
  const portals = [
    { x: originX - facing * 48, y: floorY - 64, rx: 22, ry: 38 },
    { x: originX - facing * 94, y: floorY - 118, rx: 25, ry: 44 },
    { x: originX - facing * 136, y: floorY - 82, rx: 20, ry: 34 },
  ];
  for (let i = 0; i < portals.length; i++) {
    const p = portals[i];
    if (p === undefined) continue;
    const pOpen = easeOut(unit((t - i * 0.04) * 6)) * decay(t, 0.72, 0.28);
    drawSummonPortal(c, p.x, p.y, p.rx, p.ry, i % 2 === 0 ? '#a84cff' : '#d278ff', '#ffd89e', pOpen);
  }

  // 3. Staggered intermittent waves (4 bursts, 16 individual animated anime spirits) emerging from behind Geto!
  const sheet = skillTexture('geto-parade');
  const cols = 4;
  const rows = 3;
  const cellW = sheet !== undefined ? sheet.naturalWidth / cols : 0;
  const cellH = sheet !== undefined ? sheet.naturalHeight / rows : 0;

  const spiritCount = reduced ? 8 : 16;
  const travelDist = Math.max(430, span + 110);
  for (let i = 0; i < spiritCount; i++) {
    const waveIdx = Math.floor(i / 4);
    const inWave = i % 4;
    const z = seed01(id * 13 + i * 29.7);
    // Intermittent burst timing: wave 0 at 0.00, wave 1 at 0.16, wave 2 at 0.33, wave 3 at 0.50 + slight jitter.
    const delay = waveIdx * 0.16 + inWave * 0.028 + z * 0.03;
    const dur = 0.44 + z * 0.12;
    const localT = (t - delay) / dur;
    if (localT <= 0 || localT >= 1) continue;

    const portal = portals[i % portals.length];
    if (portal === undefined) continue;
    const ease = easeOut(unit(localT * 1.04));
    const px = portal.x + facing * (ease * travelDist * (0.82 + z * 0.26));
    const row = i % rows;
    // Winged cyclops fly high, horned oni lunge mid-air, centipedes crawl low along the ground!
    const targetY = row === 0 ? floorY - 122 - z * 34 : row === 1 ? floorY - 76 - z * 24 : floorY - 30 - z * 12;
    const bob = Math.sin(localT * TAU * (1.8 + z) + i) * (row === 2 ? 5 : 12 + z * 10);
    const py = portal.y + (targetY - portal.y) * Math.min(1, localT * 2.5) + bob;
    const emergeScale = Math.min(1, localT * 5.2) * (0.76 + z * 0.34);
    const alpha = Math.min(1, localT * 5.5) * decay(localT, 0.72, 0.28);

    if (sheet !== undefined && cellW > 0 && cellH > 0) {
      const col = reduced ? 0 : Math.floor(t * 22 + i * 1.7) % cols;
      const sx = col * cellW;
      const sy = row * cellH;
      const drawW = 128 * emergeScale;
      const drawH = (drawW * cellH) / Math.max(1, cellW);

      c.save();
      c.globalAlpha = paradeFade * alpha;
      c.translate(px, py);
      c.scale(facing, 1);
      c.drawImage(sheet, sx, sy, cellW, cellH, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      c.restore();
    }
  }

  // 4. Swirling abyssal violet-gold cursed spirit wisps drifting along the advancing parade tide (no scissors!).
  if (!reduced) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 10; i++) {
      const s = id * 19 + i * 37.3;
      const cyc = (t * 1.45 + seed01(s)) % 1;
      const wx = originX - facing * 42 + facing * (cyc * (span + 150));
      const wy = floorY - 26 - seed01(s + 2) * 124 + Math.sin(cyc * TAU * 1.8 + i) * 14;
      const wAlpha = paradeFade * Math.sin(cyc * Math.PI) * 0.72;
      c.globalAlpha = wAlpha;
      shard(c, wx, wy, facing * (34 + seed01(s + 4) * 38), (seed01(s + 6) - 0.5) * 14, 0.22, i % 3 === 0 ? '#ffd88a' : '#b85eff');
      disc(c, wx, wy, 4.2, 2.8, i % 2 === 0 ? '#e4a6ff' : '#ffe09c');
    }
    c.restore();
  }

  c.restore();
}
