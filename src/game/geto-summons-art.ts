import { drawCrossStarburst, drawShockRing3D } from './limitless-sakuga';
import { decay, disc, easeOut, line, seed01, TAU, unit, type Canvas } from './technique-brush';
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
 * 24-segment articulated Eastern serpentine dragon gliding majestically out of Geto's aerial curse gate.
 */
export function drawRainbowDragon(c: Canvas, originX: number, floorY: number, facing: Facing, span: number, t: number, id: number, reduced: boolean): void {
  const fade = easeOut(unit(t * 5.2)) * decay(t, 0.78, 0.22);
  if (fade <= 0.01) return;

  const portalX = originX - facing * 34;
  const portalY = floorY - 126;
  const totalTravel = Math.max(460, span + 140);
  // Smooth, readable pacing across the full arena so every scale & undulation is clearly visible!
  const headTravel = -20 + easeOut(unit(t * 1.08)) * totalTravel;
  const segCount = reduced ? 16 : 24;
  const bodyLen = 330;

  c.save();
  c.globalAlpha *= fade;

  // 1. Dark aerial summoning gate behind Geto from which Rainbow Dragon emerges.
  const portalFade = easeOut(unit(t * 7)) * decay(t, 0.42, 0.58);
  drawSummonPortal(c, portalX, portalY, 26, 48, '#88eeff', '#fff0c8', portalFade);

  // Compute articulated spine nodes (index 0 = head, index segCount-1 = tail tip).
  const pts: Array<{ x: number; y: number; r: number; ang: number }> = [];
  for (let i = 0; i < segCount; i++) {
    const u = i / (segCount - 1);
    const localX = headTravel - u * bodyLen;
    // Clamp behind the summoning portal so the dragon visibly slithers OUT of the gate!
    const clampedLocal = Math.max(-34, localX);
    const wavePhase = u * 9.5 - t * 10.5 + seed01(id) * 2;
    const dip = Math.sin(clamp01(clampedLocal / totalTravel) * Math.PI) * 34;
    const waveY = Math.sin(wavePhase) * (18 + u * 16) * (reduced ? 0.5 : 1);
    const x = originX + facing * clampedLocal;
    const y = portalY + dip + waveY;
    // Taper smoothly from armored neck/torso to slender whip tail.
    const r = u < 0.14 ? 22 + u * 24 : Math.max(5.5, 26 * (1 - ((u - 0.14) / 0.86) ** 1.25));
    pts.push({ x, y, r, ang: 0 });
  }
  for (let i = 0; i < segCount; i++) {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(segCount - 1, i + 1)];
    const cur = pts[i];
    if (prev !== undefined && next !== undefined && cur !== undefined) {
      cur.ang = Math.atan2(prev.y - next.y, prev.x - next.x);
    }
  }

  // 2. Iridescent pearlescent slipstream ribbon trailing along the dragon's path.
  if (!reduced) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.lineCap = 'round';
    c.beginPath();
    for (let i = 0; i < segCount; i++) {
      const p = pts[i];
      if (p === undefined) continue;
      if (i === 0) c.moveTo(p.x, p.y);
      else c.lineTo(p.x, p.y);
    }
    c.strokeStyle = '#8ceeff48';
    c.lineWidth = 42;
    c.stroke();
    c.strokeStyle = '#e8c4ff40';
    c.lineWidth = 22;
    c.stroke();
    c.restore();
  }

  // 3. Draw overlapping armored ivory-pearl dragon segments from tail -> neck.
  for (let i = segCount - 1; i >= 1; i--) {
    const p = pts[i];
    if (p === undefined || facing * (p.x - portalX) < -8) continue;

    c.save();
    c.translate(p.x, p.y);
    c.rotate(p.ang);

    // Fluttering dark-violet & iridescent cyan dorsal mane/fin on every other vertebra.
    if (i % 2 === 1 && i < segCount - 2) {
      const finH = p.r * 1.15;
      c.fillStyle = '#140c28';
      c.beginPath();
      c.moveTo(-p.r * 0.5, -p.r * 0.72);
      c.lineTo(-p.r * 1.25, -p.r * 0.72 - finH);
      c.lineTo(p.r * 0.45, -p.r * 0.82);
      c.closePath();
      c.fill();
      c.fillStyle = i % 4 === 1 ? '#9ef4ff' : '#d8a4ff';
      c.beginPath();
      c.moveTo(-p.r * 0.35, -p.r * 0.74);
      c.lineTo(-p.r * 0.95, -p.r * 0.72 - finH * 0.72);
      c.lineTo(p.r * 0.3, -p.r * 0.8);
      c.closePath();
      c.fill();
    }

    // Clawed limbs at shoulder (seg 5) and hip (seg 13).
    if (i === 5 || i === 13) {
      const swing = Math.sin(t * 11 + i) * 0.35;
      c.save();
      c.translate(0, p.r * 0.55);
      c.rotate(0.55 + swing);
      line(c, 0, 0, -14, 18, '#0c0a18', 9);
      line(c, 0, 0, -14, 18, '#e8eef8', 5);
      line(c, -14, 18, -22, 24, '#ffd884', 2.4);
      line(c, -14, 18, -14, 26, '#ffd884', 2.4);
      c.restore();
    }

    // Bold anime ink rim + pearlescent white-ivory armored scale plate.
    disc(c, 0, 0, p.r * 1.26, p.r * 1.06, '#0b0c1c');
    const scaleFill = i % 3 === 0 ? '#f4f8ff' : i % 3 === 1 ? '#e2f4ff' : '#efe6ff';
    disc(c, 1, -1, p.r * 1.02, p.r * 0.84, scaleFill);
    // Iridescent belly ridge & gold-cyan scale sheen.
    disc(c, 2, p.r * 0.35, p.r * 0.82, p.r * 0.34, '#b8d4ec');
    c.strokeStyle = '#7ce8ff';
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(0, 0, p.r * 0.86, -1.0, 0.9);
    c.stroke();
    c.restore();
  }

  // 4. Majestic horned Eastern Dragon Head (index 0).
  const head = pts[0];
  if (head !== undefined && facing * (head.x - portalX) >= -14) {
    c.save();
    c.translate(head.x, head.y);
    c.rotate(head.ang);
    const jawOpen = 0.22 + 0.16 * Math.sin(t * 12);

    // Swept-back obsidian-gold twin antlers/horns.
    line(c, -6, -14, -44, -34, '#0b0c1c', 8);
    line(c, -6, -14, -42, -32, '#f6d48a', 4);
    line(c, -20, -22, -34, -42, '#f6d48a', 3);

    // Flowing dragon whiskers trailing behind the snout.
    c.strokeStyle = '#9cf4ff';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(16, 4);
    c.quadraticCurveTo(-8, 22 + Math.sin(t * 15) * 8, -36, 14 - Math.cos(t * 15) * 9);
    c.stroke();

    // Hinged lower jaw.
    c.save();
    c.rotate(jawOpen);
    c.fillStyle = '#0b0c1c';
    c.beginPath();
    c.moveTo(-10, 4);
    c.lineTo(30, 8);
    c.lineTo(24, 18);
    c.lineTo(-10, 15);
    c.closePath();
    c.fill();
    c.fillStyle = '#e4ecfa';
    c.beginPath();
    c.moveTo(-6, 6);
    c.lineTo(26, 9);
    c.lineTo(21, 14);
    c.lineTo(-6, 12);
    c.closePath();
    c.fill();
    c.restore();

    // Upper snout & armored cranial crest.
    c.fillStyle = '#0b0c1c';
    c.beginPath();
    c.moveTo(-22, -16);
    c.lineTo(14, -18);
    c.lineTo(38, -4);
    c.lineTo(32, 6);
    c.lineTo(-18, 8);
    c.closePath();
    c.fill();

    c.fillStyle = '#ffffff';
    c.beginPath();
    c.moveTo(-17, -12);
    c.lineTo(12, -14);
    c.lineTo(33, -3);
    c.lineTo(28, 3);
    c.lineTo(-14, 4);
    c.closePath();
    c.fill();

    // Fierce glowing cyan-gold dragon eye.
    disc(c, 8, -7, 6.2, 4.2, '#4ce4ff');
    disc(c, 9, -7, 2.8, 2.8, '#fff7c4');

    c.restore();

    drawShockRing3D(c, head.x - facing * 12, head.y, 18, 54, 0, '#88eeff', '#ffffff', 3 * fade, fade * 0.85);
    drawCrossStarburst(
      c,
      head.x + facing * 18,
      head.y,
      (reduced ? 56 : 112) * fade,
      (reduced ? 40 : 78) * fade,
      8 * fade,
      '#7ceeff',
      '#fff0c8',
      t * 3,
      fade,
      reduced,
    );
  }

  c.restore();
}

function drawWingedCyclopsCurse(c: Canvas, age: number, scale: number): void {
  const flap = Math.sin(age * 24) * 0.62;
  c.save();
  c.scale(scale, scale);
  // Animated bat-like ink wings
  for (const s of [-1, 1] as const) {
    c.save();
    c.translate(-4, -4);
    c.rotate(s * (-0.35 + flap * 0.85));
    c.fillStyle = '#0c0518';
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(-18, s * -22, -32, s * -6);
    c.quadraticCurveTo(-16, s * -4, -6, s * 6);
    c.closePath();
    c.fill();
    c.strokeStyle = '#a85cff';
    c.lineWidth = 1.6;
    c.stroke();
    c.restore();
  }
  // Bulbous cursed torso + trailing tendrils
  disc(c, 0, 0, 15, 13, '#0b0416');
  disc(c, 2, -1, 11, 9.5, '#2b1046');
  line(c, -12, 4, -28, 8 + Math.sin(age * 16) * 5, '#180828', 4.5);
  // Single glowing scarlet-gold eye
  disc(c, 6, -1, 5.5, 4.6, '#ff4868');
  disc(c, 7, -1, 2.2, 2.2, '#fff0c4');
  c.restore();
}

function drawHornedOniCurse(c: Canvas, age: number, scale: number): void {
  const chomp = 4 + Math.abs(Math.sin(age * 18)) * 8;
  c.save();
  c.scale(scale, scale);
  // Trailing dark smoke mane
  c.fillStyle = '#18072acc';
  c.beginPath();
  c.moveTo(-6, -14);
  c.quadraticCurveTo(-28, -4 + Math.sin(age * 14) * 6, -38, 2);
  c.quadraticCurveTo(-24, 14, -4, 14);
  c.closePath();
  c.fill();
  // Horns
  line(c, 0, -14, 10, -28, '#0c0516', 6);
  line(c, 0, -14, 10, -28, '#f0c474', 2.8);
  // Skull head + snapping jaw
  disc(c, 2, -3, 16, 13, '#0b0414');
  disc(c, 4, -4, 12, 9.5, '#d8cef0');
  c.fillStyle = '#14041e';
  c.fillRect(-2, 2, 16, chomp);
  // Fangs & glowing eyes
  c.fillStyle = '#ffffff';
  c.fillRect(2, 2, 3, 4);
  c.fillRect(9, 2, 3, 4);
  disc(c, 8, -6, 3.6, 2.4, '#ff5c72');
  c.restore();
}

function drawCentipedeCurse(c: Canvas, age: number, scale: number): void {
  c.save();
  c.scale(scale, scale);
  for (let s = 6; s >= 0; s--) {
    const sx = -s * 11;
    const sy = Math.sin(age * 16 - s * 0.9) * 6;
    const r = s === 0 ? 10 : Math.max(5, 9 - s * 0.5);
    const legSwing = Math.sin(age * 22 + s * 1.4) * 5;
    line(c, sx, sy + 4, sx - 3 + legSwing, sy + 14, '#120620', 2.6);
    line(c, sx, sy + 4, sx + 3 - legSwing, sy + 13, '#9844ff', 1.4);
    disc(c, sx, sy, r * 1.15, r, '#0b0416');
    disc(c, sx, sy - 1, r * 0.78, r * 0.65, s % 2 === 0 ? '#421a6e' : '#260d44');
    if (s === 0) {
      disc(c, sx + 5, sy - 2, 3, 2.4, '#ffd468');
      line(c, sx + 8, sy + 2, sx + 16, sy + 6, '#e89eff', 2);
    }
  }
  c.restore();
}

function drawMultiEyeWraith(c: Canvas, age: number, scale: number): void {
  const wave = Math.sin(age * 12) * 5;
  c.save();
  c.scale(scale, scale);
  c.fillStyle = '#090314ee';
  c.beginPath();
  c.moveTo(16, -6);
  c.quadraticCurveTo(8, -20, -12, -16);
  c.quadraticCurveTo(-34, -4 + wave, -40, 8 - wave);
  c.quadraticCurveTo(-18, 16, 12, 12);
  c.closePath();
  c.fill();
  c.strokeStyle = '#b45effaa';
  c.lineWidth = 2;
  c.stroke();
  // Cluster of glowing cursed eyes peering from the ink cloak
  disc(c, 5, -5, 4.2, 3, '#e8a8ff');
  disc(c, -4, 2, 3.4, 2.4, '#ff6884');
  disc(c, 8, 4, 2.8, 2.2, '#ffd878');
  c.restore();
}

/**
 * Night Parade of a Hundred Demons (百鬼夜行) —
 * Opens dark portals BEHIND Geto and unleashes staggered intermittent waves of 16 hand-drawn animated curses!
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
  const startX = originX - facing * 130;
  const mistW = span + 180;
  const leftX = facing === 1 ? startX : originX + 130 - mistW;
  const mist = c.createLinearGradient(0, floorY - 128, 0, floorY + 18);
  mist.addColorStop(0, '#12052000');
  mist.addColorStop(0.55, '#1d083496');
  mist.addColorStop(1, '#090314e4');
  c.fillStyle = mist;
  c.fillRect(leftX, floorY - 128, mistW, 146);

  // 2. Three swirling dark summoning portals strictly BEHIND Geto!
  const portals = [
    { x: originX - facing * 48, y: floorY - 64, rx: 20, ry: 36 },
    { x: originX - facing * 92, y: floorY - 114, rx: 24, ry: 42 },
    { x: originX - facing * 132, y: floorY - 82, rx: 18, ry: 32 },
  ];
  for (let i = 0; i < portals.length; i++) {
    const p = portals[i];
    if (p === undefined) continue;
    const pOpen = easeOut(unit((t - i * 0.04) * 6)) * decay(t, 0.72, 0.28);
    drawSummonPortal(c, p.x, p.y, p.rx, p.ry, i % 2 === 0 ? '#a84cff' : '#d278ff', '#ffd89e', pOpen);
  }

  // 3. Staggered intermittent waves (4 bursts, 16 distinct hand-drawn animated spirits) emerging from behind Geto!
  const spiritCount = reduced ? 8 : 16;
  const travelDist = Math.max(420, span + 95);
  for (let i = 0; i < spiritCount; i++) {
    const waveIdx = Math.floor(i / 4);
    const inWave = i % 4;
    const z = seed01(id * 13 + i * 29.7);
    // Intermittent burst timing: wave 0 at 0.00, wave 1 at 0.16, wave 2 at 0.33, wave 3 at 0.49 + small jitter.
    const delay = waveIdx * 0.16 + inWave * 0.025 + z * 0.03;
    const dur = 0.44 + z * 0.12;
    const localT = (t - delay) / dur;
    if (localT <= 0 || localT >= 1) continue;

    const portal = portals[i % portals.length];
    if (portal === undefined) continue;
    const ease = easeOut(unit(localT * 1.05));
    const px = portal.x + facing * (ease * travelDist * (0.82 + z * 0.28));
    const bob = Math.sin(localT * TAU * (1.8 + z) + i) * (12 + z * 14);
    const targetY = floorY - 38 - ((i * 37) % 108);
    const py = portal.y + (targetY - portal.y) * Math.min(1, localT * 2.4) + bob;
    const emergeScale = Math.min(1, localT * 5.5) * (0.86 + z * 0.34);
    const alpha = Math.min(1, localT * 6) * decay(localT, 0.72, 0.28);

    c.save();
    c.globalAlpha = paradeFade * alpha;
    c.translate(px, py);
    c.scale(facing, 1);

    const archetype = i % 4;
    const animAge = t * 1.4 + z * 5;
    if (archetype === 0) drawWingedCyclopsCurse(c, animAge, emergeScale);
    else if (archetype === 1) drawHornedOniCurse(c, animAge, emergeScale);
    else if (archetype === 2) drawCentipedeCurse(c, animAge, emergeScale);
    else drawMultiEyeWraith(c, animAge, emergeScale);
    c.restore();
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

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}
