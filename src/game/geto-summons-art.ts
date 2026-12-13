import { drawCrossStarburst, drawShockRing3D } from './limitless-sakuga';
import { skillTexture } from './skill-textures';
import { decay, disc, easeOut, seed01, TAU, unit, type Canvas } from './technique-brush';
import type { Facing } from './types';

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
 * 6-frame (2x3) animated anime sprite sheet gliding majestically out of an aerial curse gate behind Geto!
 */
export function drawRainbowDragon(c: Canvas, originX: number, floorY: number, facing: Facing, span: number, t: number, _id: number, reduced: boolean): void {
  const fade = easeOut(unit(t * 5.2)) * decay(t, 0.78, 0.22);
  if (fade <= 0.01) return;

  const portalX = originX - facing * 38;
  const portalY = floorY - 122;
  const totalTravel = Math.max(460, span + 110);
  // Smooth, readable pacing (~1.6s) so every undulating frame of Rainbow Dragon is clearly visible!
  const fly = easeOut(unit(t * 1.06));
  const dragonX = portalX + facing * (34 + fly * totalTravel);
  const dragonY = portalY + Math.sin(t * Math.PI * 2.2) * 20;

  c.save();
  c.globalAlpha *= fade;

  // 1. Swirling dark-pearl summoning gate behind Geto from which Rainbow Dragon emerges.
  const portalFade = easeOut(unit(t * 7)) * decay(t, 0.45, 0.55);
  drawSummonPortal(c, portalX, portalY, 26, 52, '#88eeff', '#fff0c8', portalFade);

  // 2. Iridescent cyan-lavender slipstream wake behind Rainbow Dragon.
  const wakeLen = Math.max(48, Math.abs(dragonX - portalX));
  c.save();
  c.translate(portalX, dragonY);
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
  c.quadraticCurveTo(wakeLen * 0.55, -48, wakeLen, -24);
  c.lineTo(wakeLen, 24);
  c.quadraticCurveTo(wakeLen * 0.55, 48, 0, 14);
  c.closePath();
  c.fill();
  drawShockRing3D(c, wakeLen * 0.84, 0, 18, 52, 0, '#96eeff', '#ffffff', 3 * fade, fade * 0.8);
  c.restore();

  // 3. Render 6-frame (2x3) animated Rainbow Dragon sprite sheet, clipped cleanly to emerge from the portal!
  const sheet = skillTexture('geto-dragon');
  if (sheet !== undefined && sheet.naturalWidth > 0) {
    const cols = 2;
    const rows = 3;
    const cellW = sheet.naturalWidth / cols;
    const cellH = sheet.naturalHeight / rows;
    const frameIdx = reduced ? 2 : Math.floor(t * 13) % (cols * rows);
    const sx = (frameIdx % cols) * cellW;
    const sy = Math.floor(frameIdx / cols) * cellH;
    const drawW = 368;
    const drawH = (drawW * cellH) / Math.max(1, cellW);

    c.save();
    // Clip behind the portal plane so the dragon literally slithers out of the curse gate!
    c.beginPath();
    if (facing === 1) c.rect(portalX - 8, 0, 2400, floorY + 200);
    else c.rect(portalX - 2392, 0, 2400, floorY + 200);
    c.clip();

    c.translate(dragonX, dragonY);
    c.scale(facing, 1);
    c.rotate(Math.cos(t * Math.PI * 2.2) * 0.06);
    c.drawImage(sheet, sx, sy, cellW, cellH, -drawW * 0.55, -drawH * 0.5, drawW, drawH);
    c.restore();
  }

  drawCrossStarburst(
    c,
    dragonX + facing * 124,
    dragonY - 6,
    (reduced ? 56 : 112) * fade,
    (reduced ? 38 : 76) * fade,
    8 * fade,
    '#7ceeff',
    '#fff0c8',
    t * 3,
    fade,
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

  // 4. Giant spectral Kuchisake-Onna Shears (裂口女巨剪) snapping deliberately twice during the parade!
  const snapCycle = (t * 2.2) % 1;
  const openAngle = (1 - easeOut(unit(snapCycle * 1.8))) * 0.56 + 0.04;
  const shearX = originX + facing * (span * 0.52);
  const shearY = floorY - 98;
  c.save();
  c.translate(shearX, shearY);
  c.scale(facing, 1);
  c.globalAlpha = paradeFade * (snapCycle < 0.78 ? 0.94 : 0.42);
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
  if (snapCycle > 0.42 && snapCycle < 0.62) {
    drawCrossStarburst(c, 82, 0, 128, 68, 12, '#ff4872', '#ffffff', 0, 0.95, reduced);
  }
  c.restore();

  c.restore();
}
