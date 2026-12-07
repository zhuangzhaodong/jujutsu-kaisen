import type { Effect, Player, SummonKind } from './types';
import { castPalm } from './hero-sprites';
import { drawBladeAccent } from './blade-effects';
import { drawHollowFireBackdrop } from './hollow-fire-effects';
import { drawInkAccent, drawSummonEntrance } from './ink-effects';
import { drawGojoDomainBackdrop } from './limitless-domain';
import { drawLimitlessRelease } from './limitless-effects';
import { isLimitlessSkill } from './limitless-origin';
import { drawCompanionSheet, drawFieldSheet, drawReleaseSheet } from './skill-sheet-layout';
import { skillTexture } from './skill-textures';
import { bolt, crescent, decay, easeOut, seed01, shard } from './technique-brush';

const turn = Math.PI * 2;
type Canvas = CanvasRenderingContext2D;
type Point = readonly [number, number];

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}
function noise(seed: number): number {
  const value = Math.sin(seed * 127.1) * 43758.5453;
  return value - Math.floor(value);
}

function ellipse(c: Canvas, x: number, y: number, rx: number, ry: number, color: string | CanvasGradient, width = 0, tilt = 0): void {
  c.beginPath();
  c.ellipse(x, y, rx, ry, tilt, 0, turn);
  if (width === 0) {
    c.fillStyle = color;
    c.fill();
  } else {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
}

function glow(c: Canvas, x: number, y: number, radius: number, color: string): void {
  const light = c.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, color);
  light.addColorStop(1, 'transparent');
  ellipse(c, x, y, radius, radius, light);
}

function trace(c: Canvas, points: readonly Point[], color: string, width: number): void {
  const [first, ...rest] = points;
  if (first === undefined) return;
  c.beginPath();
  c.moveTo(first[0], first[1]);
  for (const [x, y] of rest) c.lineTo(x, y);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

function diamond(c: Canvas, x: number, y: number, rx: number, ry: number, color: string): void {
  c.beginPath();
  c.moveTo(x - rx, y);
  c.lineTo(x, y - ry);
  c.lineTo(x + rx, y);
  c.lineTo(x, y + ry);
  c.closePath();
  c.fillStyle = color;
  c.fill();
}

function curve(c: Canvas, a: Point, b: Point, d: Point, e: Point, color: string, width: number): void {
  c.beginPath();
  c.moveTo(a[0], a[1]);
  c.bezierCurveTo(b[0], b[1], d[0], d[1], e[0], e[1]);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

function orient(c: Canvas, fx: Effect, y: number, inset = 0): void {
  const origin = fx.facing > 0 ? fx.x : fx.x + fx.w;
  c.translate(origin + inset * fx.facing, y);
  c.scale(fx.facing, 1);
}

function shadowHalfWidth(fx: Effect, t: number, reduced: boolean): number {
  const spread = reduced ? 0.9 : 0.52 + 0.48 * (1 - (1 - clamp01(t * 3.8)) ** 3);
  return Math.max(22, fx.w * 0.49 * spread);
}

function shadowPool(c: Canvas, fx: Effect, texture: HTMLImageElement, reduced: boolean): void {
  const t = clamp01(fx.progress);
  const x = fx.x + fx.w / 2;
  const floor = fx.y + fx.h - 20;
  const width = shadowHalfWidth(fx, t, reduced);
  const ebb = clamp01((t - 0.67) / 0.33);
  const height = reduced ? 76 : (76 + 15 * clamp01(t * 6)) * (1 - 0.46 * ebb);
  c.save();
  c.translate(x, floor + 10);
  c.scale(fx.facing, 1);
  c.globalAlpha = (reduced ? 0.75 : 0.88) * (1 - ebb) ** 0.79;
  const reflection = c.createLinearGradient(0, -20, 0, 13);
  reflection.addColorStop(0, '#6253b900');
  reflection.addColorStop(0.55, '#6652bf6e');
  reflection.addColorStop(1, '#5146a900');
  ellipse(c, 0, -2, width * 0.96, 14, reflection);
  c.drawImage(texture, -width, -height * 0.95, width * 2, height);
  c.restore();
}

function shadowFlood(c: Canvas, fx: Effect, x: number, floor: number, t: number, reduced: boolean, team: boolean): void {
  const width = team ? Math.max(22, fx.w * 0.49 * Math.min(1, 0.35 + 3 * t)) : shadowHalfWidth(fx, t, reduced);
  c.translate(x, floor - 10);
  if (skillTexture(team ? 'megumi-combination' : 'megumi-domain') !== undefined) {
    const pulse = 1 - ((t * 142) % 29) / 29;
    const height = 8 + 20 * pulse;
    c.globalAlpha *= 0.24 + 0.6 * pulse;
    for (let i = 0; i < (reduced ? 2 : 5); i++) {
      const px = (noise(fx.id + i) * 2 - 1) * width * 0.85;
      curve(c, [px - 8, 0], [px, -height * 0.4], [px + 17, -height * 0.7], [px + 18, -height], '#a495fa', 1.8);
    }
    return;
  }
  const liquid = c.createLinearGradient(0, -115, 0, 16);
  liquid.addColorStop(0, '#906cf822');
  liquid.addColorStop(0.62, '#252450d7');
  liquid.addColorStop(1, '#060b22f3');
  c.beginPath();
  c.moveTo(-width, 0);
  for (let i = 0; i <= 12; i++) {
    const u = i / 12;
    const wave = Math.sin(i * 1.87 + (reduced ? 0 : t * (team ? 18 : 11)));
    c.lineTo(width * (u * 2 - 1), -Math.sin(u * Math.PI) * (22 + 13 * wave));
  }
  c.quadraticCurveTo(0, 33, -width, 0);
  c.fillStyle = liquid;
  c.fill();
  for (let i = 0; i < (reduced ? 3 : 8); i++) {
    const u = i / (reduced ? 2 : 7);
    const px = (u - 0.5) * width * 1.78;
    const height = (12 + noise(fx.id + i) * (team ? 81 : 63)) * (0.42 + 0.58 * Math.sin(t * 12 + i) ** 2);
    curve(
      c,
      [px - height * 0.4, -4],
      [px - 2, -height * 0.34],
      [px + height * 0.57, -height],
      [px + height * 0.6, -height * 0.6],
      i % 2 === 1 ? '#a486ff' : '#6c56af',
      team ? 2.8 : 1.9,
    );
    if (team)
      trace(
        c,
        [
          [px + 12, -height - 18],
          [px + 22, -height - 9],
          [px + 33, -height - 16],
        ],
        '#cbdaff',
        1.5,
      );
  }
}

function curseRush(c: Canvas, fx: Effect, y: number, t: number, reduced: boolean, textured: boolean): void {
  orient(c, fx, y, 20);
  const length = Math.max(20, fx.w - 20);
  const range = length * Math.min(1, 0.56 + t * 1.35);
  const head = range * (0.61 + t * 0.26);
  const height = 24 * (1 - 0.42 * t);
  if (textured) {
    if (!reduced) {
      c.globalAlpha *= 0.62;
      curve(c, [range * 0.19, 10], [range * 0.49, 26], [range * 0.65, -16], [range, -4], '#e98ed4', 2.4);
      diamond(c, head + 9, -height * 0.43, 7, 2.5, '#ffd3e9');
    }
    return;
  }
  const mist = c.createLinearGradient(0, 0, range, 0);
  mist.addColorStop(0, '#69478a00');
  mist.addColorStop(0.37, '#282045a6');
  mist.addColorStop(0.82, '#160d2bee');
  mist.addColorStop(1, '#160d2b00');
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(range * 0.37, -height * 1.4, range * 0.9, -height * 0.8, range, 0);
  c.bezierCurveTo(range * 0.91, height, range * 0.36, height * 0.92, 0, 0);
  c.fillStyle = mist;
  c.fill();
  for (let i = 0; i < (reduced ? 3 : 7); i++) {
    const f = i / 7;
    const twist = Math.sin(i * 1.8 + t * (reduced ? 2 : 13));
    const y1 = height * twist;
    const tail = range * (0.1 + 0.5 * f);
    curve(
      c,
      [tail, y1 * 0.28],
      [range * 0.64, y1 * 1.63],
      [head - height, -y1 * 1.27],
      [head + height * 0.75, y1 * 0.36],
      i % 2 === 1 ? '#e9b5fc' : '#a376cf',
      2.1,
    );
  }
  ellipse(c, head, 0, height * 0.78, height * 0.66, '#180c27');
  ellipse(c, head, 0, height * 0.78, height * 0.67, '#b58bda', 1.8);
  diamond(c, head + height * 0.22, -height * 0.16, height * 0.34, 2.8, '#f1b7ff');
}

function curseVortex(c: Canvas, fx: Effect, y: number, t: number, reduced: boolean): void {
  orient(c, fx, y - 10, 32);
  const distance = Math.max(1, fx.w - 32);
  const head = distance * Math.min(0.88, 0.11 + 1.7 * t);
  const radius = (46 + Math.sin(Math.PI * t) * 25) * (1 - 0.4 * t);
  const texture = skillTexture('geto-uzumaki');
  if (texture !== undefined) {
    const release = 1 - (1 - clamp01(t * 3.4)) ** 2;
    const tail = clamp01((t - 0.53) / 0.47);
    const center = distance * (0.12 + 0.73 * release);
    const core = reduced ? 54 : (54 + 20 * release) * (1 - 0.5 * tail);
    c.globalAlpha *= 0.94 - 0.25 * tail;
    curve(c, [0, 3], [center * 0.29, -20], [center * 0.73, 25], [center, 0], '#8d694fbb', 7 * (1 - tail) + 1);
    curve(c, [0, -1], [center * 0.33, 12], [center * 0.77, -28], [center, 0], '#d7a770af', 2.4);
    c.save();
    c.translate(center, 0);
    if (!reduced) c.rotate(t * 3.9 - 0.2);
    c.drawImage(texture, -core, -core, core * 2, core * 2);
    c.restore();
    if (!reduced) {
      for (let i = 0; i < 5; i++) {
        const theta = (i * turn) / 5 + t * 6;
        const radius = core * (1.06 + noise(fx.id + i) * 0.24);
        diamond(c, center + Math.cos(theta) * radius, Math.sin(theta) * radius, 4, 1.5, '#e6b675');
      }
    }
    return;
  }
  const ink = c.createLinearGradient(0, 0, head + radius, 0);
  ink.addColorStop(0, '#100a2244');
  ink.addColorStop(0.65, '#362348dd');
  ink.addColorStop(1, '#171023');
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(head * 0.4, -radius * 0.15, head * 0.73, -radius, head + radius * 0.55, -radius * 0.47);
  c.bezierCurveTo(head * 0.95, radius, head * 0.45, radius * 0.27, 0, 0);
  c.fillStyle = ink;
  c.fill();
  glow(c, head, 0, radius * 1.6, '#513453a5');
  ellipse(c, head, 0, radius * 0.92, radius * 0.91, '#1c1429ed', 0, -0.31);
  const armCount = reduced ? 2 : 3;
  for (let arm = 0; arm < armCount; arm++) {
    c.beginPath();
    for (let sample = 0; sample <= 28; sample++) {
      const f = sample / 28;
      const angle = (arm * turn) / armCount + 1.3 * turn * f + (reduced ? 0 : 11 * t);
      const depth = radius * (0.12 + 0.91 * f);
      const x = head + Math.cos(angle) * depth - 19 * f;
      const yy = Math.sin(angle) * depth * 0.81;
      if (sample === 0) c.moveTo(x, yy);
      else c.lineTo(x, yy);
    }
    c.strokeStyle = arm === 0 ? '#e4bd86' : '#ae78b7';
    c.lineWidth = arm === 0 ? 3.7 : 2.5;
    c.stroke();
  }
  ellipse(c, head, 0, radius * 0.22, radius * 0.18, '#0b0913');
  if (!reduced) {
    for (let i = 0; i < 7; i++) {
      const angle = noise(fx.id + i) * turn + t * 5;
      const orbit = radius * (1.12 + i * 0.06);
      diamond(c, head + Math.cos(angle) * orbit, Math.sin(angle) * orbit * 0.83, 3.5, 1.5, i % 3 === 0 ? '#e4bd86' : '#776684');
    }
  }
}

function absorption(c: Canvas, fx: Effect, x: number, y: number, t: number, reduced: boolean, textured: boolean): void {
  const r = 10 + (1 - t) * 45;
  if (!textured) {
    glow(c, x, y, 54, '#8ae79f7a');
    ellipse(c, x, y, 8 + t * 4, 10 + t * 4, '#302737');
    ellipse(c, x, y, 8 + t * 4, 10 + t * 4, '#a9f0af', 1.7);
  } else {
    x += fx.facing * 14;
    y -= 13;
    c.globalAlpha *= 0.6;
  }
  for (let i = 0; i < (reduced ? 3 : 7); i++) {
    const a = (i * turn) / 7 + t * 2;
    const dx = Math.cos(a) * r;
    const dy = Math.sin(a) * r * 1.1;
    const size = 2 + noise(fx.id + i) * 4;
    ellipse(c, x + dx, y + dy, size, size * 0.8, '#c3fabd');
    trace(
      c,
      [
        [x + dx * 1.36, y + dy * 1.36],
        [x + dx, y + dy],
      ],
      '#81b996',
      1.5,
    );
  }
}

function slash(c: Canvas, fx: Effect, y: number, t: number, reduced: boolean): void {
  orient(c, fx, y + 3, 12);
  const end = Math.max(40, fx.w - 12);
  const texture = skillTexture('yuta-dash');
  if (texture !== undefined) {
    const sweep = 1 - (1 - clamp01(t * 5)) ** 3;
    const fade = clamp01((t - 0.37) / 0.63);
    const width = end * (reduced ? 1 : 0.87 + 0.13 * sweep);
    const height = reduced ? 92 : (96 + sweep * 10) * (1 - 0.47 * fade);
    const lead = reduced ? 0 : sweep * 15;
    c.drawImage(texture, lead - 9, -height * 0.79 - lead * 0.38, width, height);
    c.globalAlpha *= 1 - fade;
    if (t < 0.44) {
      trace(
        c,
        [
          [0, 16],
          [13, 5],
          [36, 0],
        ],
        '#fff3ec',
        2.4,
      );
    }
    if (!reduced) {
      for (let i = 0; i < 5; i++) {
        const v = i / 5;
        const px = width * (0.37 + v * 0.46) + lead;
        const py = -22 - (12 + 50 * v) * sweep + noise(fx.id + i) * 10;
        diamond(c, px, py, 3 + 6 * v, 1.8, i % 2 === 0 ? '#fff4ed' : '#f2a1bd');
      }
    }
    return;
  }
  const angle = -0.22 + t * 0.11;
  c.rotate(angle);
  const silver = c.createLinearGradient(0, 0, end, 0);
  silver.addColorStop(0, '#ee93b500');
  silver.addColorStop(0.32, '#fca4c6b5');
  silver.addColorStop(0.71, '#fff0eb');
  silver.addColorStop(1, '#fff3f544');
  c.beginPath();
  c.moveTo(0, 18);
  c.bezierCurveTo(end * 0.34, -51, end * 0.79, -58, end, -21);
  c.bezierCurveTo(end * 0.64, -41, end * 0.49, -13, 0, 18);
  c.fillStyle = silver;
  c.fill();
  curve(c, [0, 18], [end * 0.34, -51], [end * 0.79, -58], [end, -21], '#fffdf4', 3.4);
  if (!reduced) {
    curve(c, [end * 0.12, 31], [end * 0.52, -18], [end * 0.75, -26], [end * 0.96, -11], '#fa7eb0', 2.1);
    for (let i = 0; i < 5; i++) diamond(c, end * (0.42 + i * 0.13), -42 - noise(fx.id + i) * (12 + t * 17), 5 + i * 0.7, 2, '#ffe2cd');
  }
}

function turningSlash(c: Canvas, fx: Effect, x: number, y: number, t: number, reduced: boolean, textured: boolean): void {
  const radius = fx.w * (0.42 + 0.08 * Math.min(1, t * 6));
  c.translate(x, y);
  c.scale(fx.facing, 1);
  if (!textured) {
    for (const side of [-1, 1] as const) {
      c.beginPath();
      c.ellipse(0, -2, radius, 22, -0.09, side === 1 ? 0.12 : Math.PI + 0.18, side === 1 ? Math.PI - 0.16 : turn - 0.2);
      c.strokeStyle = side === 1 ? '#f5fcff' : '#96cefc';
      c.lineWidth = (side === 1 ? 4 : 2.4) * (1 - t * 0.65);
      c.stroke();
    }
  }
  if (reduced) return;
  c.globalAlpha *= 0.7;
  for (let i = 0; i < 4; i++) {
    const phase = (0.28 + i * 0.19 + t * 0.46) * turn;
    const px = Math.cos(phase) * radius;
    const py = Math.sin(phase) * (18 + 12 * t);
    diamond(c, px, py, 3.6 * (1 - t), 1.6, i % 2 === 0 ? '#dcfbff' : '#90c8ff');
  }
}

function speech(c: Canvas, fx: Effect, x: number, y: number, t: number, reduced: boolean, textured: boolean): void {
  const reach = fx.w * 0.49;
  glow(c, x, y, 55, '#fa9db787');
  diamond(c, x, y, 17 - t * 10, 6, '#fff2f9');
  if (textured) return;
  for (let i = 0; i < (reduced ? 3 : 5); i++) {
    const d = reach * Math.min(0.98, 0.23 + 0.17 * i + t * 0.5);
    const span = 14 + 3 * i + t * 8;
    for (const facing of [-1, 1] as const) {
      const px = x + d * facing;
      const inset = x + (d - 16 - i * 4) * facing;
      trace(
        c,
        [
          [inset, y - span],
          [px, y],
          [inset, y + span],
        ],
        i % 2 === 1 ? '#fc91c2' : '#ffe0eb',
        3 - 0.27 * i,
      );
    }
  }
}

function swords(c: Canvas, fx: Effect, x: number, floor: number, t: number, reduced: boolean): void {
  const range = fx.w * 0.49;
  c.translate(x, floor - 4);
  const textured = skillTexture('yuta-domain') !== undefined;
  if (!textured) ellipse(c, 0, 0, range, 18 + 5 * t, '#603b6270');
  const count = textured ? 0 : reduced ? 7 : 13;
  for (let i = 0; i < count; i++) {
    const u = i / (count - 1);
    const seed = noise(fx.id + i);
    const px = (u - 0.5) * range * 1.92;
    const height = (25 + 61 * seed) * Math.min(1, 0.35 + t * 7);
    c.save();
    c.translate(px, -seed * 11);
    c.rotate((seed - 0.5) * 0.55);
    trace(
      c,
      [
        [0, 0],
        [0, -height],
      ],
      '#ffe7ed',
      2.8,
    );
    trace(
      c,
      [
        [-7, -height * 0.76],
        [7, -height * 0.76],
      ],
      '#f2a9cc',
      2,
    );
    c.restore();
  }
  const crest = reduced ? 0.2 : Math.abs(Math.cos(t * Math.PI * 5));
  c.globalAlpha *= crest * 0.62;
  curve(c, [-range * 0.9, -13], [-range * 0.45, -118], [range * 0.57, -144], [range * 0.92, -34], '#fff4ee', 4.2);
  curve(c, [range * 0.88, -9], [range * 0.38, -130], [-range * 0.58, -132], [-range * 0.94, -27], '#e188ce', 2.6);
}

export function drawSkillBackdrop(c: Canvas, effects: readonly Effect[], camera: number, width: number, height: number, reduced: boolean): void {
  const shadow = skillTexture('megumi-domain');
  for (const fx of effects) {
    if (fx.kind === 'summon' || fx.skillId === undefined) continue;
    if (isLimitlessSkill(fx.skillId)) {
      if (fx.skillId === 'gojo-domain') drawGojoDomainBackdrop(c, fx, camera, width, height, reduced);
      else if (fx.skillId === 'gojo-purple' && fx.waveGround !== undefined) drawHollowFireBackdrop(c, fx, reduced);
      continue;
    }
    if (fx.progress < 0.32 && (fx.kind === 'beam' || fx.skillId === 'yuta-domain')) {
      const directional = fx.skillId !== 'yuta-domain';
      const x = fx.x + fx.w * (directional ? (fx.facing === 1 ? 0.27 : 0.73) : 0.5);
      c.save();
      c.globalAlpha *= (reduced ? 0.16 : 0.29) * (1 - fx.progress / 0.32) ** 2;
      glow(c, x, fx.y + fx.h * 0.54, directional ? 140 : 175, fx.color);
      c.restore();
    }
    if (fx.skillId === 'megumi-domain' && shadow !== undefined) shadowPool(c, fx, shadow, reduced);
    else drawFieldSheet(c, fx, reduced);
  }
}

export function drawSkillWindup(c: Canvas, player: Player, reduced: boolean): void {
  const pose = player.pose;
  if (pose?.skill === undefined || isLimitlessSkill(pose.skill.id)) return;
  const [x, y] = castPalm(player);
  const { id, color, kind } = pose.skill;
  if (pose.frame > pose.startup) {
    const age = pose.frame - pose.startup;
    if (age <= 6) {
      c.save();
      c.globalAlpha = (1 - age / 7) * (reduced ? 0.44 : 0.76);
      glow(c, x, y, 22 + age * 2, color);
      ellipse(c, x, y, 4 + age, 3 + age * 0.44, '#f8eeff');
      c.restore();
    }
    return;
  }
  const amount = clamp01(pose.frame / Math.max(1, pose.startup));
  if (amount < 0.16) return;
  c.save();
  c.globalAlpha = 0.25 + 0.62 * amount;
  if (id === 'megumi-domain' || id === 'megumi-combination') {
    const spread = 16 + 54 * amount;
    const floor = player.y - 3;
    ellipse(c, player.x, floor, spread, 4 + amount * 4, '#130c29a8');
    curve(
      c,
      [player.x - spread, floor],
      [player.x - spread * 0.31, floor + 7],
      [player.x + spread * 0.32, floor - 11],
      [player.x + spread, floor],
      '#b590f2',
      1.8,
    );
    if (!reduced) {
      for (const side of [-1, 1] as const) {
        const tip = player.x + side * spread * 0.66;
        curve(
          c,
          [tip - side * 11, floor],
          [tip, floor - amount * 15],
          [tip + side * 5, floor - amount * 26],
          [tip + side * 14, floor - amount * 11],
          '#8f73d4',
          1.5,
        );
      }
    }
  } else if (id === 'geto-uzumaki') {
    const radius = 6 + 17 * amount;
    glow(c, x, y, radius * 2.2, '#a6744d98');
    ellipse(c, x, y, radius, radius, '#241830');
    c.beginPath();
    const angle = reduced ? 0 : amount * turn;
    c.arc(x, y, radius, angle, angle + turn * 0.73);
    c.lineWidth = 2.2;
    c.strokeStyle = '#f5c77f';
    c.stroke();
    diamond(c, x, y, 2.5 + 3 * amount, 2 + 4 * amount, '#e7b074');
  } else if (id === 'geto-charge') {
    const clamp = 23 - 14 * amount;
    for (const side of [-1, 1] as const) {
      const start = x + player.facing * (6 + clamp * 0.81);
      const edge = y + side * clamp;
      curve(c, [start, edge], [x - player.facing * clamp, edge], [x - player.facing * 17, y], [x, y], '#ac6aba', 2.3);
      if (!reduced) shard(c, start, edge, -player.facing * 13, -side * (9 + 5 * amount), 0.32, '#e6b5ef');
    }
    ellipse(c, x, y, 5 + 7 * amount, 4 + 4 * amount, '#24132e');
    ellipse(c, x + player.facing * 2, y, 3 + 4 * amount, 2 + 3 * amount, '#f4d8f5');
  } else if (id === 'geto-scout') {
    const floor = player.y - 3;
    const r = 13 + 10 * amount;
    const px = player.x + player.facing * (28 + 8 * amount);
    ellipse(c, px, floor, r * 1.32, 4 + 2 * amount, '#2c1b39');
    ellipse(c, px, floor, r * 1.36, 4 + 2 * amount, '#a26bcd', 1.6);
    for (const side of [-1, 1] as const) {
      const shift = side * r;
      curve(
        c,
        [px + shift, floor],
        [px + shift * 0.8, floor - 21 * amount],
        [px - shift * 0.3, floor - 12 * amount],
        [px + shift * 0.1, floor - 17 * amount],
        '#bd83d4',
        1.8,
      );
    }
  } else if (id === 'yuta-sweep') {
    const hilt = player.x - 23 * player.facing;
    const steel = hilt - player.facing * (17 + 24 * amount);
    curve(c, [hilt, y + 27], [hilt - 10 * player.facing, y + 24], [steel + 9 * player.facing, y + 21], [steel, y + 15], '#d4f5ff', 1.7);
    if (!reduced) diamond(c, steel, y + 15, 4 * amount, 2, '#eafcff');
  } else if (id === 'yuta-dash') {
    const reach = player.facing * (22 + 17 * amount);
    curve(c, [x - reach, y + 25], [x - reach * 0.27, y + 19], [x + 5, y - 5], [x + reach, y - 8], '#fce6ed', 2.1);
    if (!reduced) diamond(c, x + reach, y - 8, 8 * amount, 4, '#f8b5d1');
  } else if (id === 'yuta-speech') {
    const mouth = player.x + 21 * player.facing;
    for (let i = 0; i < 3; i++) {
      const d = (9 + i * 7) * player.facing;
      const arc = (1 + i * 2) * (1 + amount);
      trace(
        c,
        [
          [mouth + d, y - arc],
          [mouth + d + 5 * player.facing, y],
          [mouth + d, y + arc],
        ],
        '#ffd5e8',
        1.9,
      );
    }
  } else if (id === 'geto-absorb') {
    const orbit = 25 - 16 * amount;
    ellipse(c, x, y + 9, 5 + 5 * amount, 5 + 5 * amount, '#201525');
    for (let i = 0; i < 3; i++) {
      const theta = (i * turn) / 3 + (reduced ? 0 : amount * 2);
      diamond(c, x + orbit * Math.cos(theta), y + 9 + orbit * Math.sin(theta), 2.8, 2.2, '#adf7ab');
    }
  } else if (kind === 'summon' || kind === 'swarm') {
    ellipse(c, player.x, player.y - 2, 18 + amount * 28, 4 + amount * 3, '#201a3cc4');
    ellipse(c, player.x, player.y - 2, 18 + amount * 28, 4 + amount * 3, color, 1.8);
    const origin = player.x + 30 * player.facing;
    if (id === 'megumi-nue') {
      const dx = player.facing * (7 + amount * 10);
      trace(
        c,
        [
          [origin - dx, y - 29],
          [origin, y - 16],
          [origin - dx / 2, y - 11],
          [origin + dx, y + 4],
        ],
        '#c6d3ff',
        2,
      );
    } else if (id === 'yuta-domain') {
      for (const side of [-1, 1] as const) {
        trace(
          c,
          [
            [player.x + side * 32, player.y - 5],
            [player.x + side * 52, player.y - 17 - 25 * amount],
          ],
          '#f5b0cb',
          2,
        );
      }
    }
  } else {
    glow(c, x, y, 15 + amount * 15, color);
    diamond(c, x, y, 3 + amount * 3.5, 4 + amount * 4, '#fff1f9');
  }
  c.restore();
}

export function drawSummonAura(c: Canvas, fx: Effect, x: number, base: number, reduced: boolean): void {
  const isRika = fx.summon === 'rika';
  const isCurse = fx.summon === 'spirit';
  const width = isRika ? 44 : isCurse ? 32 : 38;
  const pulse = reduced ? 1 : 1 + Math.sin(fx.progress * turn * 2) * 0.16;
  ellipse(c, x, base + 2, width, 8 * pulse, isRika ? '#4f2548a4' : '#100d2bcf');
  drawSummonEntrance(c, fx, x, base, reduced);
  if (drawCompanionSheet(c, fx, x, base, reduced)) return;
  if (isRika || isCurse || fx.summon === 'nue') glow(c, x, base - 23, 54, isRika ? '#e487a45e' : '#8943c874');
  if (isRika) {
    for (const side of [-1, 1] as const) {
      curve(c, [x + side * 30, base - 2], [x + side * 53, base - 10], [x + side * 51, base - 42], [x + side * 33, base - 53], '#ec9ab9', 2.2);
    }
  } else if (isCurse) {
    ellipse(c, x, base + 1, width * 0.87, 8, '#aa71cc', 1.5);
    diamond(c, x - width, base - 1, 3, 2, '#d9a0e7');
    diamond(c, x + width, base - 1, 3, 2, '#d9a0e7');
  } else {
    curve(c, [x - width, base + 1], [x - width * 0.37, base - 11], [x + width * 0.42, base + 9], [x + width, base - 2], fx.color, 2.3);
    if (fx.summon === 'nue')
      trace(
        c,
        [
          [x + 5, base - 17],
          [x - 5, base - 5],
          [x + 7, base - 10],
          [x + 2, base + 3],
        ],
        '#e6d6ff',
        1.8,
      );
  }
}

function summonStrike(c: Canvas, fx: Effect, kind: SummonKind, x: number, y: number, t: number, reduced: boolean): void {
  const reach = Math.min(96, fx.w * 0.45);
  c.translate(x, y + 18);
  c.scale(fx.facing, 1);
  switch (kind) {
    case 'nue': {
      const length = 75 - t * 17;
      glow(c, 23, -12, 60, '#9056ff96');
      bolt(c, -reach * 0.33, -length, reach * 0.99, length + 11, fx.id, '#865be9', '#fff5bb');
      if (!reduced) {
        bolt(c, 8, -length * 0.65, reach * 0.71, length * 0.42, fx.id + 4, '#434291', '#b9b9ff');
        for (let i = 0; i < 4; i++) {
          const z = seed01(fx.id + i * 13);
          shard(c, z * reach * 1.13, z * 24 + t * 13, z * 25 - 7, -21 * z - 6, 0.16, '#ded1ff');
        }
      }
      return;
    }
    case 'elephant': {
      for (let i = 0; i < 3; i++) {
        curve(c, [-20, -11 - i * 4], [4, -43 + i * 7], [reach * 0.69, -33 + i * 9], [reach, 2 + i * 7], i === 1 ? '#d2fbff' : '#62bfe9', 6.5 - i);
      }
      return;
    }
    case 'toad':
      curve(c, [0, -14], [reach * 0.47, -32], [reach * 0.7, 14], [reach, -3], '#b8f7ac', 5 - t * 2.5);
      ellipse(c, reach, -3, 5, 3, '#d2fec2');
      return;
    case 'rabbits':
      for (let i = 0; i < (reduced ? 3 : 5); i++) diamond(c, reach * (i / 5 - 0.45), -7 - Math.abs(Math.sin(t * 5 + i)) * 20, 4 + i * 0.44, 5, '#e9daff');
      return;
    case 'mahoraga':
      ellipse(c, 0, -21, 26, 26, '#e6d7b2', 2);
      for (let i = 0; i < 6; i++) {
        const a = (i * turn) / 6;
        diamond(c, Math.cos(a) * 30, -21 + Math.sin(a) * 30, 5, 5, '#fff1c8');
      }
      return;
    case 'serpent':
      for (const side of [-1, 1] as const) {
        curve(c, [-19, side * 28], [reach * 0.1, side * 34], [reach * 0.43, side * 23], [reach * 0.84, side * 6], '#d5a2ff', 4);
      }
      return;
    case 'dogs':
    case 'spirit': {
      const curse = kind === 'spirit';
      c.translate(reach * 0.12, -9);
      c.rotate(curse ? -0.47 : -0.63);
      for (let claw = 0; claw < (curse ? 2 : 3); claw++) {
        c.translate(0, claw === 0 ? 0 : 8);
        const span = reach * (1.31 - claw * 0.14) * (0.83 + t * 0.17);
        const rise = 17 + claw * 4;
        crescent(c, span, rise, '#1e102c', 0.72);
        crescent(c, span, rise, curse ? '#df8cce' : '#b392ff', 0.29);
        crescent(c, span * 0.88, rise, '#f8e9ff', 0.11);
      }
      return;
    }
    case 'rika': {
      glow(c, reach * 0.19, -12, 48, '#ff9ad98f');
      for (let i = 0; i < 3; i++) {
        const d = i * 13 + t * 6;
        curve(c, [-reach * 0.45 + d, 21], [-reach * 0.19 + d, 2], [reach * 0.13 + d, -16], [reach * 0.56 + d, -26], i === 1 ? '#fffaed' : '#ffb8d7', 4.2);
      }
    }
  }
}

function paintSkillEffect(c: Canvas, fx: Effect, reduced: boolean): boolean {
  const t = clamp01(fx.progress);
  const x = fx.x + fx.w / 2;
  const y = fx.y + fx.h / 2;
  const floor = fx.y + fx.h - 20;
  if (fx.kind === 'summon') return false;
  if (fx.summon !== undefined) {
    summonStrike(c, fx, fx.summon, x, y, t, reduced);
    return true;
  }
  if (fx.skillId === undefined) return false;
  const textured = drawReleaseSheet(c, fx, reduced);
  switch (fx.skillId) {
    case 'megumi-domain':
      shadowFlood(c, fx, x, floor, t, reduced, false);
      return true;
    case 'megumi-combination':
      shadowFlood(c, fx, x, floor, t, reduced, true);
      return true;
    case 'geto-charge':
      curseRush(c, fx, y, t, reduced, textured);
      return true;
    case 'geto-absorb':
      absorption(c, fx, x, y, t, reduced, textured);
      return true;
    case 'geto-uzumaki':
      curseVortex(c, fx, y, t, reduced);
      return true;
    case 'yuta-sweep':
      turningSlash(c, fx, x, y, t, reduced, textured);
      return true;
    case 'yuta-dash':
      slash(c, fx, y, t, reduced);
      return true;
    case 'yuta-speech':
      speech(c, fx, x, y, t, reduced, textured);
      return true;
    case 'yuta-domain':
      swords(c, fx, x, floor, t, reduced);
      return true;
    default:
      return false;
  }
}

export function drawSkillEffect(c: Canvas, fx: Effect, reduced: boolean): boolean {
  if (drawLimitlessRelease(c, fx, reduced)) return true;
  if (fx.echo === true) {
    const progress = easeOut(fx.progress);
    const sweep = fx.skillId === 'yuta-sweep';
    const pressure = fx.skillId === 'geto-charge';
    const origin = sweep ? fx.x + fx.w / 2 : fx.x + fx.w * (fx.facing > 0 ? 0.56 : 0.44);
    c.translate(origin, fx.y + fx.h * 0.54);
    c.scale(fx.facing, 1);
    c.globalAlpha *= (1 - fx.progress) * (reduced ? 0.64 : 0.86);
    if (pressure) {
      const spread = 10 + 26 * progress;
      for (const [offset, rise] of [
        [-16, 24],
        [4, 36],
        [22, 47],
      ] as const) {
        ellipse(c, offset + spread, 0, 3 + spread * 0.3, rise, fx.color, 2.1, -0.28);
      }
      ellipse(c, spread + 15, 0, 3.2 + spread * 0.15, 34, '#f8e8ff', 1.9, -0.28);
    } else {
      const width = fx.w * (0.45 + progress * 0.44);
      c.rotate(sweep ? 0.22 : -0.27);
      crescent(c, width, sweep ? 26 : 40, fx.color, 0.26);
      crescent(c, width * 0.92, sweep ? 25 : 39, '#f8f7ff', 0.09);
    }
    return true;
  }
  c.save();
  const drawn = paintSkillEffect(c, fx, reduced);
  c.restore();
  const id = fx.skillId;
  if (!drawn || id === undefined || fx.summon !== undefined) return drawn;
  c.save();
  if (id.startsWith('yuta-')) drawBladeAccent(c, fx, reduced);
  else drawInkAccent(c, fx, reduced);
  c.restore();
  return true;
}

export function drawContactImpact(c: Canvas, fx: Effect, x: number, y: number, progress: number, reduced: boolean): void {
  const hurt = fx.kind === 'hurt';
  const direction = hurt ? -fx.facing : fx.facing;
  const radius = Math.min(45, Math.max(fx.w, fx.h) * (hurt ? 0.43 : 0.58));
  const travel = reduced ? 0.57 : easeOut(progress * 1.95);
  const glare = decay(progress, 0.035, 0.36);
  c.save();
  c.translate(x, y);
  c.scale(direction, 1);
  c.globalAlpha *= reduced ? 0.74 : 0.92;
  for (let i = 0; i < (reduced ? 3 : 6); i++) {
    const z = seed01(fx.id + i * 14);
    const angle = (i - (reduced ? 1 : 2.5)) * (reduced ? 0.54 : 0.39) + 0.28 * z;
    const dx = Math.cos(angle) * radius;
    const dy = Math.sin(angle) * radius;
    const originX = dx * travel;
    const originY = dy * travel;
    const length = (0.52 + 0.61 * z) * (1 - travel * 0.65);
    shard(c, originX, originY, dx * length, dy * length, 0.23, i % 3 === 0 && !hurt ? '#ffecce' : fx.color);
  }
  if (glare > 0) {
    c.globalAlpha *= glare;
    shard(c, radius * 0.09, 0, radius * 0.75, -radius * 0.31, 0.34, hurt ? '#522235' : '#261a2c');
    shard(c, radius * 0.09, -1, radius * 0.59, -radius * 0.27, 0.2, hurt ? '#ffd7c8' : '#fffbe1');
  }
  c.restore();
}
