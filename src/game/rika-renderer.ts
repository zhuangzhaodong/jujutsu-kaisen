import type { CreatureSpriteMotion } from './creature-sprites';
import { disc, easeOut, line, TAU, unit, type Canvas } from './technique-brush';
import type { Facing } from './types';

interface RikaPosition {
  x: number;
  y: number;
  facing: Facing;
}

interface RikaPose {
  progress?: number;
  style?: 0 | 1 | 2 | 3;
  vanishing?: number;
}

function drawClawedArm(
  c: Canvas,
  sx: number,
  sy: number,
  ex: number,
  ey: number,
  hx: number,
  hy: number,
  clawAngle: number,
  spread: number,
  scale: number,
): void {
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';

  // Upper & lower spectral forearm with bold anime ink outline and bone-white cursed flesh.
  c.strokeStyle = '#0c0514';
  c.lineWidth = 17 * scale;
  c.beginPath();
  c.moveTo(sx, sy);
  c.quadraticCurveTo(ex, ey, hx, hy);
  c.stroke();

  c.strokeStyle = '#d9d2e8';
  c.lineWidth = 11 * scale;
  c.beginPath();
  c.moveTo(sx, sy);
  c.quadraticCurveTo(ex, ey, hx, hy);
  c.stroke();

  // Dark purple cursed muscle ribbing along forearm.
  c.strokeStyle = '#47215e';
  c.lineWidth = 3.2 * scale;
  c.beginPath();
  c.moveTo(sx + (ex - sx) * 0.25, sy + (ey - sy) * 0.25);
  c.quadraticCurveTo(ex, ey + 2 * scale, hx - (hx - ex) * 0.2, hy - (hy - ey) * 0.2);
  c.stroke();

  // Articulated giant palm + 4 curved razor talons.
  c.translate(hx, hy);
  c.rotate(clawAngle);
  disc(c, 0, 0, 10 * scale, 8 * scale, '#0c0514');
  disc(c, 0, 0, 7 * scale, 5.5 * scale, '#ece6f7');

  for (let i = -1.5; i <= 1.5; i += 1) {
    const a = i * (0.28 + spread * 0.16);
    const len = (24 - Math.abs(i) * 3.5) * scale;
    const tipX = Math.cos(a) * len;
    const tipY = Math.sin(a) * len + 4 * scale;
    const midX = Math.cos(a - 0.18) * len * 0.56;
    const midY = Math.sin(a - 0.18) * len * 0.56;
    c.strokeStyle = '#0c0514';
    c.lineWidth = 5.4 * scale;
    c.beginPath();
    c.moveTo(2 * scale, i * 2.4 * scale);
    c.quadraticCurveTo(midX, midY, tipX, tipY);
    c.stroke();

    c.strokeStyle = '#ff68c4';
    c.lineWidth = 2.4 * scale;
    c.beginPath();
    c.moveTo(3 * scale, i * 2.4 * scale);
    c.quadraticCurveTo(midX, midY, tipX, tipY);
    c.stroke();
  }
  c.restore();
}

function drawRikaBody(c: Canvas, motion: CreatureSpriteMotion, age: number, progress: number, style: 0 | 1 | 2 | 3, reduced: boolean, scale: number): void {
  const sway = reduced ? 0 : Math.sin(age * 0.11) * 5 * scale;
  const hoverY = (-18 + (reduced ? 0 : Math.sin(age * 0.13) * 5)) * scale;
  const isRoar = (motion === 'strike' && style === 2) || (motion === 'recover' && style === 2 && progress < 0.45);
  const isSmash = motion === 'strike' && style === 0;
  const isSwipe = motion === 'strike' && style === 1;
  const p = unit(progress);

  c.save();
  c.translate(0, hoverY);

  // 1. Swirling pitch-violet cursed vortex pedestal beneath Rika's manifested torso.
  if (!reduced) {
    const aura = c.createRadialGradient(0, -56 * scale, 12 * scale, 0, -56 * scale, 88 * scale);
    aura.addColorStop(0, '#c848ff54');
    aura.addColorStop(0.55, '#5a167a32');
    aura.addColorStop(1, '#14042000');
    disc(c, 0, -56 * scale, 88 * scale, 96 * scale, aura);
  }
  disc(c, 0, -6 * scale, 38 * scale, 13 * scale, '#12051ecc');
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + (reduced ? 0 : age * 0.08);
    const wx = Math.cos(a) * 32 * scale;
    const wy = (-12 - Math.abs(Math.sin(a)) * 18) * scale;
    line(c, wx, wy + 12 * scale, wx * 0.72 + sway * 0.4, wy - 24 * scale, i % 2 === 0 ? '#240a36cc' : '#a84cff88', 5.5 * scale);
  }

  // Body lean based on combat action.
  const bodyLean =
    motion === 'warn'
      ? -0.14
      : isSmash
        ? p < 0.35
          ? -0.22 * easeOut(p / 0.35)
          : 0.24 * easeOut((p - 0.35) / 0.45)
        : isSwipe
          ? 0.18 * Math.sin(p * Math.PI)
          : isRoar
            ? -0.18 * Math.sin(p * Math.PI)
            : motion === 'run' || motion === 'walk'
              ? 0.14
              : 0;
  c.rotate(bodyLean);

  // 2. Back clawed arm (drawn behind torso for crisp depth).
  let backEx = -10 * scale;
  let backEy = -72 * scale;
  let backHx = 30 * scale;
  let backHy = -44 * scale;
  let backAng = 0.2;
  if (motion === 'warn') {
    backEx = -30 * scale;
    backEy = -92 * scale;
    backHx = -14 * scale;
    backHy = -114 * scale;
    backAng = -1.1;
  } else if (isSmash) {
    const slam = p < 0.35 ? 0 : easeOut((p - 0.35) / 0.38);
    backEx = (-18 + slam * 56) * scale;
    backEy = (-116 + slam * 72) * scale;
    backHx = (12 + slam * 68) * scale;
    backHy = (-138 + slam * 136) * scale;
    backAng = -1.2 + slam * 2.1;
  } else if (isSwipe) {
    const sw = easeOut(unit((p - 0.35) / 0.55));
    backEx = (-16 + sw * 64) * scale;
    backEy = (-84 + sw * 20) * scale;
    backHx = (-18 + sw * 96) * scale;
    backHy = (-68 + sw * 28) * scale;
    backAng = -0.3 + sw * 0.7;
  } else if (isRoar) {
    backEx = -40 * scale;
    backEy = -84 * scale;
    backHx = -62 * scale;
    backHy = -62 * scale;
    backAng = 2.6;
  }
  drawClawedArm(c, -8 * scale, -78 * scale, backEx, backEy, backHx, backHy, backAng, isRoar ? 1 : 0.45, scale * 0.94);

  // 3. Towering jagged cursed-spirit torso & billowing spectral mane.
  c.fillStyle = '#0c0515';
  c.beginPath();
  c.moveTo(-26 * scale, -8 * scale);
  c.quadraticCurveTo(-36 * scale, -54 * scale, -28 * scale, -96 * scale);
  c.quadraticCurveTo(-8 * scale, -118 * scale, 18 * scale, -96 * scale);
  c.quadraticCurveTo(30 * scale, -58 * scale, 18 * scale, -10 * scale);
  c.closePath();
  c.fill();

  c.fillStyle = '#ded7eb';
  c.beginPath();
  c.moveTo(-18 * scale, -16 * scale);
  c.quadraticCurveTo(-26 * scale, -54 * scale, -20 * scale, -90 * scale);
  c.quadraticCurveTo(-4 * scale, -108 * scale, 14 * scale, -90 * scale);
  c.quadraticCurveTo(22 * scale, -58 * scale, 12 * scale, -18 * scale);
  c.closePath();
  c.fill();

  // Flowing jagged dark-violet cursed hair/tendrils whipping behind Rika's shoulders.
  for (let i = 0; i < 5; i++) {
    const phase = reduced ? 0 : Math.sin(age * 0.16 + i * 1.3) * 7 * scale;
    const by = (-104 + i * 14) * scale;
    const len = (42 + (i % 3) * 14) * scale;
    c.fillStyle = i % 2 === 0 ? '#160726' : '#3a1454';
    c.beginPath();
    c.moveTo(-18 * scale, by);
    c.quadraticCurveTo(-18 * scale - len * 0.55, by - 10 * scale + phase, -18 * scale - len, by + 6 * scale + phase * 1.2);
    c.quadraticCurveTo(-18 * scale - len * 0.45, by + 12 * scale + phase * 0.5, -14 * scale, by + 11 * scale);
    c.closePath();
    c.fill();
  }

  // 4. Iconic curved bone-white Rika head, jagged grinning jaw & blazing single cyclops eye!
  const headX = 6 * scale;
  const headY = -104 * scale;
  const jawOpen = isRoar ? (12 + Math.sin(p * Math.PI) * 10) * scale : motion === 'strike' ? 7 * scale : 2.5 * scale;

  c.save();
  c.translate(headX, headY);
  // Outer skull silhouette
  c.fillStyle = '#0b0414';
  c.beginPath();
  c.ellipse(0, 0, 26 * scale, 22 * scale, -0.18, 0, TAU);
  c.fill();
  // Bone-white upper cursed mask
  c.fillStyle = '#f5f1fc';
  c.beginPath();
  c.ellipse(2 * scale, -3 * scale, 21 * scale, 16 * scale, -0.16, Math.PI * 0.92, Math.PI * 2.18);
  c.closePath();
  c.fill();

  // Jagged grinning mouth & hinged lower jaw (glowing violet-magenta core inside when roaring!)
  c.fillStyle = isRoar ? '#ff58be' : '#1b0728';
  c.beginPath();
  c.moveTo(-10 * scale, 3 * scale);
  c.lineTo(22 * scale, 2 * scale);
  c.lineTo(18 * scale, 6 * scale + jawOpen);
  c.lineTo(-8 * scale, 8 * scale + jawOpen * 0.7);
  c.closePath();
  c.fill();

  // Sharp white teeth along upper & lower rim
  c.fillStyle = '#ffffff';
  for (let t = 0; t < 4; t++) {
    const tx = (-4 + t * 6.5) * scale;
    c.beginPath();
    c.moveTo(tx, 2 * scale);
    c.lineTo(tx + 2.6 * scale, 7 * scale);
    c.lineTo(tx + 5.2 * scale, 2 * scale);
    c.closePath();
    c.fill();
  }

  // Blazing single crimson-magenta cyclops eye with white core & flare!
  const eyeX = 11 * scale;
  const eyeY = -6 * scale;
  disc(c, eyeX, eyeY, 10 * scale, 8 * scale, '#ff3ca866');
  disc(c, eyeX, eyeY, 6.2 * scale, 5 * scale, '#ff48b0');
  disc(c, eyeX + 1 * scale, eyeY, 3.2 * scale, 2.8 * scale, '#ffffff');
  if (motion === 'warn' || motion === 'strike') {
    line(c, eyeX - 16 * scale, eyeY, eyeX + 20 * scale, eyeY, '#ffd8f4', 2 * scale);
  }
  c.restore();

  // 5. Front massive clawed arm (leads every strike with bold readable arcs!).
  let frontEx = 16 * scale;
  let frontEy = -64 * scale;
  let frontHx = 46 * scale;
  let frontHy = -54 * scale;
  let frontAng = -0.12 + sway * 0.02;
  if (motion === 'warn') {
    frontEx = -20 * scale;
    frontEy = -88 * scale;
    frontHx = -32 * scale;
    frontHy = -104 * scale;
    frontAng = -2.0;
  } else if (isSmash) {
    const slam = p < 0.35 ? 0 : easeOut((p - 0.35) / 0.38);
    frontEx = (8 + slam * 52) * scale;
    frontEy = (-118 + slam * 76) * scale;
    frontHx = (24 + slam * 74) * scale;
    frontHy = (-142 + slam * 144) * scale;
    frontAng = -1.1 + slam * 2.2;
  } else if (isSwipe) {
    const sw = easeOut(unit(p / 0.62));
    frontEx = (-26 + sw * 86) * scale;
    frontEy = (-88 + sw * 34) * scale;
    frontHx = (-34 + sw * 124) * scale;
    frontHy = (-80 + sw * 52) * scale;
    frontAng = -0.7 + sw * 1.2;
  } else if (isRoar) {
    frontEx = 34 * scale;
    frontEy = -90 * scale;
    frontHx = 66 * scale;
    frontHy = -72 * scale;
    frontAng = -0.45;
  }
  drawClawedArm(c, 10 * scale, -80 * scale, frontEx, frontEy, frontHx, frontHy, frontAng, isRoar || motion === 'strike' ? 1 : 0.4, scale);

  c.restore();
}

/**
 * Native anime-inked procedural renderer for Special Grade Curse Rika Orimoto (祈本里香).
 * Replaces static sprite cutouts with smooth multi-jointed claws, mask, jaw & aura animation.
 */
export function drawRikaEntity(c: Canvas, motion: CreatureSpriteMotion, age: number, position: RikaPosition, reducedMotion: boolean, pose?: RikaPose): void {
  const progress = pose?.progress === undefined ? 0.5 : unit(pose.progress);
  const style = pose?.style ?? 0;
  const vanishing = pose?.vanishing === undefined ? 0 : unit(pose.vanishing);

  c.save();
  c.translate(position.x, position.y);
  c.scale(position.facing, 1);

  if (vanishing > 0) {
    c.globalAlpha *= Math.max(0, 1 - vanishing ** 1.15);
    if (!reducedMotion) {
      c.translate(0, -vanishing * 26);
      c.scale(1 + vanishing * 0.1, 1 - vanishing * 0.18);
    }
  }

  drawRikaBody(c, motion, age, progress, style, reducedMotion, 1.06);
  c.restore();
}

/**
 * Draws Full Manifestation Roaring Rika looming behind Yuta during Pure Love Beam (纯爱炮)!
 */
export function drawRikaUltimateStand(c: Canvas, x: number, y: number, facing: Facing, alpha: number, scaleBoost = 1.24): void {
  if (alpha <= 0.01) return;
  c.save();
  c.globalAlpha *= alpha;
  c.translate(x, y);
  c.scale(facing, 1);
  drawRikaBody(c, 'strike', 24, 0.55, 2, false, scaleBoost);
  c.restore();
}
