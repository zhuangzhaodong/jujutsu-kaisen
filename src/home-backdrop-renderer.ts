interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
  width: number;
}

interface MistPuff {
  x: number;
  y: number;
  rx: number;
  ry: number;
  speed: number;
  alpha: number;
  phase: number;
  hue: 'violet' | 'slate' | 'deep';
}

interface Ripple {
  x: number;
  y: number;
  phase: number;
  speed: number;
  maxR: number;
}

interface VortexMote {
  angle: number;
  dist: number;
  speed: number;
  size: number;
  bright: boolean;
}

export interface HomeBackdropScene {
  drops: readonly RainDrop[];
  mists: readonly MistPuff[];
  ripples: readonly Ripple[];
  motes: readonly VortexMote[];
}

const IMG_W = 1600;
const IMG_H = 900;
// Exact rift portal center in night-rift.webp (1600x900) synced with CSS object-position: 57% center.
const RIFT_U = 0.756;
const RIFT_V = 0.402;
const RIFT_RADIUS_U = 0.116;
const OBJ_POS_X = 0.57;
const OBJ_POS_Y = 0.5;
const TAU = Math.PI * 2;

function seed(n: number): number {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return v - Math.floor(v);
}

export function createHomeBackdropScene(): HomeBackdropScene {
  const drops: RainDrop[] = Array.from({ length: 78 }, (_, i) => {
    const depth = 0.35 + seed(i * 5 + 1) * 0.65;
    return {
      x: seed(i * 5 + 2),
      y: seed(i * 5 + 3),
      len: 16 + depth * 28,
      speed: 0.15 + depth * 0.17,
      alpha: 0.08 + depth * 0.14,
      width: 0.6 + depth * 0.65,
    };
  });

  const mists: MistPuff[] = Array.from({ length: 14 }, (_, i) => ({
    x: seed(i * 7 + 11),
    y: 0.12 + seed(i * 7 + 12) * 0.78,
    rx: 0.16 + seed(i * 7 + 13) * 0.2,
    ry: 0.07 + seed(i * 7 + 14) * 0.09,
    speed: 0.008 + seed(i * 7 + 15) * 0.012,
    alpha: 0.075 + seed(i * 7 + 16) * 0.075,
    phase: seed(i * 7 + 17) * TAU,
    hue: i % 3 === 0 ? 'violet' : i % 3 === 1 ? 'slate' : 'deep',
  }));

  const ripples: Ripple[] = Array.from({ length: 10 }, (_, i) => ({
    x: 0.24 + seed(i * 11 + 21) * 0.7,
    y: 0.75 + seed(i * 11 + 22) * 0.22,
    phase: seed(i * 11 + 23),
    speed: 0.26 + seed(i * 11 + 24) * 0.22,
    maxR: 12 + seed(i * 11 + 25) * 14,
  }));

  const motes: VortexMote[] = Array.from({ length: 24 }, (_, i) => ({
    angle: seed(i * 13 + 31) * TAU,
    dist: 0.32 + seed(i * 13 + 32) * 1.12,
    speed: 0.32 + seed(i * 13 + 33) * 0.56,
    size: 1 + seed(i * 13 + 34) * 2.1,
    bright: i % 3 === 0,
  }));

  return { drops, mists, ripples, motes };
}

function drawBlackHole(c: CanvasRenderingContext2D, cx: number, cy: number, radius: number, t: number, motes: readonly VortexMote[]): void {
  const pulse = 1 + Math.sin(t * 1.55) * 0.035;
  const r = radius * pulse;

  c.save();
  c.translate(cx, cy);

  // Soft outer gravitational violet-indigo aura breathing around the rift.
  const outerHalo = c.createRadialGradient(0, 0, r * 0.24, 0, 0, r * 1.65);
  outerHalo.addColorStop(0, 'rgba(6, 4, 16, 0.78)');
  outerHalo.addColorStop(0.28, 'rgba(34, 18, 72, 0.42)');
  outerHalo.addColorStop(0.58, 'rgba(104, 72, 224, 0.24)');
  outerHalo.addColorStop(0.84, 'rgba(72, 118, 255, 0.09)');
  outerHalo.addColorStop(1, 'rgba(20, 18, 48, 0)');
  c.fillStyle = outerHalo;
  c.beginPath();
  c.arc(0, 0, r * 1.65, 0, TAU);
  c.fill();

  // Outer rotating swirling spiral accretion arms (clockwise).
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.rotate(t * 0.44);
  for (let arm = 0; arm < 6; arm++) {
    const baseAngle = (arm / 6) * TAU;
    c.save();
    c.rotate(baseAngle);
    c.beginPath();
    for (let step = 0; step <= 26; step++) {
      const f = step / 26;
      const spiralR = r * (0.26 + f * 1.06);
      const a = f * 2.25;
      const px = Math.cos(a) * spiralR;
      const py = Math.sin(a) * spiralR * 0.92;
      if (step === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    const grad = c.createLinearGradient(0, 0, r * 1.2, 0);
    grad.addColorStop(0, arm % 2 === 0 ? 'rgba(226, 208, 255, 0.46)' : 'rgba(136, 186, 255, 0.42)');
    grad.addColorStop(0.55, arm % 2 === 0 ? 'rgba(128, 88, 245, 0.24)' : 'rgba(84, 126, 240, 0.2)');
    grad.addColorStop(1, 'rgba(70, 56, 175, 0)');
    c.strokeStyle = grad;
    c.lineWidth = r * (arm % 2 === 0 ? 0.085 : 0.055);
    c.lineCap = 'round';
    c.stroke();
    c.restore();
  }

  // Inner brighter faster swirling filaments hugging the event horizon.
  c.rotate(t * 0.38);
  for (let arm = 0; arm < 4; arm++) {
    const baseAngle = (arm / 4) * TAU + 0.4;
    c.save();
    c.rotate(baseAngle);
    c.beginPath();
    for (let step = 0; step <= 20; step++) {
      const f = step / 20;
      const spiralR = r * (0.22 + f * 0.64);
      const a = f * 2.65;
      const px = Math.cos(a) * spiralR;
      const py = Math.sin(a) * spiralR * 0.95;
      if (step === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.strokeStyle = arm % 2 === 0 ? 'rgba(232, 224, 255, 0.44)' : 'rgba(150, 206, 255, 0.38)';
    c.lineWidth = Math.max(1.5, r * 0.032);
    c.lineCap = 'round';
    c.stroke();
    c.restore();
  }

  // Subtle luminous photon ring encircling the abyssal center.
  const ringGrad = c.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 0.52);
  ringGrad.addColorStop(0, 'rgba(16, 8, 36, 0)');
  ringGrad.addColorStop(0.52, 'rgba(196, 178, 255, 0.34)');
  ringGrad.addColorStop(0.74, 'rgba(116, 152, 255, 0.16)');
  ringGrad.addColorStop(1, 'rgba(84, 70, 190, 0)');
  c.fillStyle = ringGrad;
  c.beginPath();
  c.arc(0, 0, r * 0.52, 0, TAU);
  c.fill();

  // Slowly orbiting cursed embers pulled gently into the black hole.
  for (const mote of motes) {
    const pull = ((mote.dist - ((t * 0.08 * mote.speed) % 0.95) + 0.95) % 1.15) + 0.25;
    const angle = mote.angle + t * mote.speed * (1.25 / pull);
    const mx = Math.cos(angle) * r * pull;
    const my = Math.sin(angle) * r * pull * 0.92;
    const fade = Math.sin(Math.min(1, Math.max(0, (pull - 0.25) / 1.15)) * Math.PI);
    c.globalAlpha = fade * (mote.bright ? 0.68 : 0.42);
    c.fillStyle = mote.bright ? '#efeaff' : '#9ebeff';
    c.beginPath();
    c.arc(mx, my, mote.size * (0.65 + fade * 0.5), 0, TAU);
    c.fill();
  }
  c.restore();

  // Deep abyssal black hole event horizon core (keeps the center dark & hypnotic).
  const core = c.createRadialGradient(0, 0, 0, 0, 0, r * 0.37);
  core.addColorStop(0, 'rgba(4, 3, 10, 0.94)');
  core.addColorStop(0.68, 'rgba(10, 7, 24, 0.78)');
  core.addColorStop(1, 'rgba(18, 12, 42, 0)');
  c.fillStyle = core;
  c.beginPath();
  c.arc(0, 0, r * 0.37, 0, TAU);
  c.fill();

  c.restore();
}

function drawMistClouds(c: CanvasRenderingContext2D, w: number, h: number, t: number, mists: readonly MistPuff[]): void {
  c.save();
  for (const puff of mists) {
    const px = (((puff.x + t * puff.speed) % 1.44) - 0.22) * w;
    const py = puff.y * h + Math.sin(t * 0.38 + puff.phase) * 14;
    const rx = puff.rx * w;
    const ry = puff.ry * h;
    const color =
      puff.hue === 'violet'
        ? `rgba(128, 114, 178, ${String(puff.alpha)})`
        : puff.hue === 'slate'
          ? `rgba(164, 182, 214, ${String(puff.alpha * 0.85)})`
          : `rgba(42, 36, 74, ${String(puff.alpha * 1.15)})`;

    c.save();
    c.translate(px, py);
    c.scale(1, ry / Math.max(1, rx));
    const grad = c.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
    grad.addColorStop(0, color);
    grad.addColorStop(0.55, color.replace(/[\d.]+\)$/, `${String(puff.alpha * 0.38)})`));
    grad.addColorStop(1, 'rgba(20, 22, 40, 0)');
    c.fillStyle = grad;
    c.beginPath();
    c.arc(0, 0, rx, 0, TAU);
    c.fill();
    c.restore();
  }
  c.restore();
}

function drawMistyRain(c: CanvasRenderingContext2D, w: number, h: number, t: number, drops: readonly RainDrop[], ripples: readonly Ripple[]): void {
  c.save();
  c.lineCap = 'round';
  const slant = -0.17;
  for (const drop of drops) {
    const travel = drop.y + t * drop.speed;
    const py = ((travel % 1.16) - 0.08) * h;
    const px = ((((drop.x + travel * slant * 0.36) % 1.12) + 1.12) % 1.12) * w - w * 0.06;
    const dx = drop.len * slant;
    const dy = drop.len;
    const grad = c.createLinearGradient(px, py, px + dx, py + dy);
    grad.addColorStop(0, 'rgba(196, 212, 242, 0)');
    grad.addColorStop(0.65, `rgba(198, 216, 246, ${String(drop.alpha)})`);
    grad.addColorStop(1, `rgba(226, 236, 255, ${String(drop.alpha * 1.15)})`);
    c.strokeStyle = grad;
    c.lineWidth = drop.width;
    c.beginPath();
    c.moveTo(px, py);
    c.lineTo(px + dx, py + dy);
    c.stroke();
  }

  // Soft quiet wet-ground puddle ripples along the lower alley floor.
  for (const ripple of ripples) {
    const p = (ripple.phase + t * ripple.speed) % 1;
    const alpha = (1 - p) ** 1.7 * 0.2;
    if (alpha <= 0.01) continue;
    const r = 2 + p * ripple.maxR;
    c.strokeStyle = `rgba(196, 214, 245, ${String(alpha)})`;
    c.lineWidth = 0.9;
    c.beginPath();
    c.ellipse(ripple.x * w, ripple.y * h, r, r * 0.28, 0, 0, TAU);
    c.stroke();
  }
  c.restore();
}

/**
 * Draws the animated atmospheric layer aligned over night-rift.webp (object-fit: cover; object-position: 57% center).
 */
export function renderHomeBackdropFrame(c: CanvasRenderingContext2D, cssW: number, cssH: number, dpr: number, timeSec: number, scene: HomeBackdropScene): void {
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, cssW, cssH);

  const coverScale = Math.max(cssW / IMG_W, cssH / IMG_H);
  const drawnW = IMG_W * coverScale;
  const drawnH = IMG_H * coverScale;
  const offsetX = (cssW - drawnW) * OBJ_POS_X;
  const offsetY = (cssH - drawnH) * OBJ_POS_Y;
  const holeX = offsetX + RIFT_U * drawnW;
  const holeY = offsetY + RIFT_V * drawnH;
  const holeR = RIFT_RADIUS_U * drawnW;

  drawBlackHole(c, holeX, holeY, holeR, timeSec, scene.motes);
  drawMistClouds(c, cssW, cssH, timeSec, scene.mists);
  drawMistyRain(c, cssW, cssH, timeSec, scene.drops, scene.ripples);
}
