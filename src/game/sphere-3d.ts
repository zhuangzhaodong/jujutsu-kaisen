import { disc, seed01, TAU, unit, type Canvas } from './technique-brush';

export interface Sphere3DPalette {
  core: string;
  mid: string;
  rim: string;
  glow: string;
  deep: string;
  haze: string;
  spark: string;
  sparkAlt?: string;
}

export const SPHERE_3D_BLUE: Sphere3DPalette = {
  core: '#f4feff',
  mid: '#1f78ff',
  rim: '#8cecff',
  glow: '#2b8cff',
  deep: '#071c78',
  haze: '#06134a00',
  spark: '#b8f5ff',
};

export const SPHERE_3D_RED: Sphere3DPalette = {
  core: '#fff7ee',
  mid: '#ff1f38',
  rim: '#ff9cab',
  glow: '#ff3650',
  deep: '#6e0516',
  haze: '#38020a00',
  spark: '#ffd2d8',
};

export const SPHERE_3D_PURPLE: Sphere3DPalette = {
  core: '#fff9ff',
  mid: '#c834ff',
  rim: '#f5b8ff',
  glow: '#b42cff',
  deep: '#24055c',
  haze: '#15023600',
  spark: '#8ae8ff',
  sparkAlt: '#ff5272',
};

export interface Sphere3DOptions {
  x: number;
  y: number;
  radius: number;
  phase: number;
  palette: Sphere3DPalette;
  reduced: boolean;
  rings?: number;
  sparks?: number;
  singularity?: boolean;
  intensity?: number;
  tilt?: number;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

function rotateVec3(x: number, y: number, z: number, rx: number, ry: number, rz: number): Vec3 {
  // X rotation
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const y1 = y * cx - z * sx;
  const z1 = y * sx + z * cx;
  // Y rotation
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  const x2 = x * cy + z1 * sy;
  const z2 = -x * sy + z1 * cy;
  // Z rotation
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);
  return {
    x: x2 * cz - y1 * sz,
    y: x2 * sz + y1 * cz,
    z: z2,
  };
}

function projectPoint(v: Vec3, radius: number): { x: number; y: number; z: number; scale: number } {
  const focal = Math.max(96, radius * 3.8);
  const persp = focal / Math.max(focal * 0.35, focal - v.z);
  return { x: v.x * persp, y: v.y * persp, z: v.z, scale: persp };
}

function drawRingHalf(
  c: Canvas,
  cx: number,
  cy: number,
  radius: number,
  orbitRadius: number,
  rx: number,
  ry: number,
  rz: number,
  front: boolean,
  stroke: string,
  lineWidth: number,
  alpha: number,
): void {
  const steps = 40;
  let drawing = false;
  c.save();
  c.strokeStyle = stroke;
  c.lineWidth = Math.min(18, Math.max(0.75, lineWidth));
  c.lineCap = 'round';
  c.globalAlpha *= alpha;
  c.beginPath();
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * TAU;
    const v = rotateVec3(Math.cos(a) * orbitRadius, Math.sin(a) * orbitRadius, 0, rx, ry, rz);
    const p = projectPoint(v, radius);
    const matchesSide = front ? p.z >= 0 : p.z < 0;
    if (matchesSide) {
      if (!drawing) {
        c.moveTo(cx + p.x, cy + p.y);
        drawing = true;
      } else {
        c.lineTo(cx + p.x, cy + p.y);
      }
    } else if (drawing) {
      drawing = false;
    }
  }
  c.stroke();
  c.restore();
}

function drawOrbitBeads(
  c: Canvas,
  cx: number,
  cy: number,
  radius: number,
  orbitRadius: number,
  rx: number,
  ry: number,
  rz: number,
  phase: number,
  front: boolean,
  color: string,
): void {
  for (let b = 0; b < 2; b++) {
    const angle = phase + b * Math.PI;
    const v = rotateVec3(Math.cos(angle) * orbitRadius, Math.sin(angle) * orbitRadius, 0, rx, ry, rz);
    if (v.z >= 0 !== front) continue;
    const p = projectPoint(v, radius);
    const size = Math.min(22, Math.max(1.8, radius * 0.08 * p.scale));
    c.save();
    c.globalAlpha *= front ? 0.96 : 0.36;
    disc(c, cx + p.x, cy + p.y, size * 2.1, size * 2.1, color + '88');
    disc(c, cx + p.x, cy + p.y, size, size, '#ffffff');
    c.restore();
  }
}

function drawSurfaceMeridians(c: Canvas, cx: number, cy: number, radius: number, phase: number, palette: Sphere3DPalette, reduced: boolean): void {
  const bands = reduced ? 2 : 4;
  c.save();
  c.beginPath();
  c.arc(cx, cy, Math.max(1, radius * 0.985), 0, TAU);
  c.clip();
  for (let i = 0; i < bands; i++) {
    const rx = 0.55 + i * 0.72 + (reduced ? 0 : phase * (i % 2 === 0 ? 0.42 : -0.35));
    const ry = phase * (i % 2 === 0 ? 0.65 : -0.58) + i * 1.1;
    const rz = i * 0.68;
    const surfR = radius * (0.93 - i * 0.04);
    drawRingHalf(c, cx, cy, radius, surfR, rx, ry, rz, true, i === 0 ? '#ffffff' : palette.rim, Math.min(14, Math.max(1, radius * 0.038)), 0.48);
  }
  c.restore();
}

/**
 * Renders a depth-sorted, perspective-projected 3D glowing energy sphere directly on Canvas 2D:
 * back-hemisphere geodesic rings & sparks -> volumetric Fresnel-lit 3D orb with surface meridians
 * -> front-hemisphere depth-occluded energy rings, orbital beads, and sparks.
 */
export function drawGlowingSphere3D(c: Canvas, opts: Sphere3DOptions): void {
  const { x, y, radius, phase, palette, reduced, rings = 3, sparks = 14, singularity = false, intensity = 1, tilt = 0 } = opts;
  if (radius <= 0.5 || intensity <= 0.01) return;

  const baseAlpha = c.globalAlpha * unit(intensity);
  const ringCount = reduced ? Math.min(2, rings) : rings;
  const sparkCount = reduced ? Math.min(5, sparks) : sparks;

  c.save();

  // 1. Volumetric atmospheric 3D bloom halo.
  if (!reduced) c.globalCompositeOperation = 'lighter';
  const bloomR = radius * (singularity ? 2.45 : 2.15);
  const bloom = c.createRadialGradient(x, y, radius * 0.2, x, y, bloomR);
  bloom.addColorStop(0, palette.rim + 'dd');
  bloom.addColorStop(0.32, palette.glow + 'aa');
  bloom.addColorStop(0.68, palette.deep + '52');
  bloom.addColorStop(1, palette.haze);
  c.globalAlpha = baseAlpha * 0.92;
  disc(c, x, y, bloomR, bloomR, bloom);

  // Precompute 3D great-circle orbit configurations.
  const orbits = Array.from({ length: ringCount }, (_, i) => ({
    r: radius * (1.16 + i * 0.2),
    rx: tilt + 0.58 + i * 0.85 + Math.sin(phase * 0.45 + i) * 0.24,
    ry: phase * (i % 2 === 0 ? 0.82 : -0.68) + i * 1.12,
    rz: i * 0.94 + Math.cos(phase * 0.35 + i) * 0.2,
    beadPhase: phase * (i % 2 === 0 ? 1.8 : -1.55) + i * 2.1,
    color: i === 0 ? palette.rim : palette.glow,
  }));

  // Precompute 3D orbiting plasma sparks.
  const sparkPoints: { px: number; py: number; z: number; scale: number; size: number; color: string }[] = [];
  for (let i = 0; i < sparkCount; i++) {
    const s = 17.3 + i * 31.7;
    const lat = (seed01(s) - 0.5) * Math.PI * 0.9;
    const lon = phase * (0.9 + seed01(s + 2) * 0.9) * (i % 2 === 0 ? 1 : -1) + seed01(s + 4) * TAU;
    const dist = radius * (1.12 + seed01(s + 6) * 0.62);
    const v = rotateVec3(
      Math.cos(lat) * Math.cos(lon) * dist,
      Math.sin(lat) * dist,
      Math.cos(lat) * Math.sin(lon) * dist,
      tilt + 0.32,
      phase * 0.3,
      seed01(s + 8) * 0.6,
    );
    const proj = projectPoint(v, radius);
    const color = i % 3 === 0 ? '#ffffff' : i % 4 === 1 && palette.sparkAlt !== undefined ? palette.sparkAlt : palette.spark;
    sparkPoints.push({ px: x + proj.x, py: y + proj.y, z: proj.z, scale: proj.scale, size: Math.min(14, (1.5 + seed01(s + 10) * 2.2) * proj.scale), color });
  }

  // 2. Back-hemisphere 3D rings & sparks (occluded behind sphere body).
  c.globalAlpha = baseAlpha;
  for (const orb of orbits) {
    drawRingHalf(c, x, y, radius, orb.r, orb.rx, orb.ry, orb.rz, false, orb.color, radius * 0.045, 0.32);
    if (!reduced) drawOrbitBeads(c, x, y, radius, orb.r, orb.rx, orb.ry, orb.rz, orb.beadPhase, false, orb.color);
  }
  for (const sp of sparkPoints) {
    if (sp.z >= 0) continue;
    c.globalAlpha = baseAlpha * 0.35;
    disc(c, sp.px, sp.py, sp.size, sp.size, sp.color);
  }

  // 3. 3D-shaded spherical core body (key-lit upper-left spherical gradient + deep limb darkening + Fresnel rim).
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = baseAlpha;
  if (singularity) {
    const horizon = c.createRadialGradient(x, y, radius * 0.72, x, y, radius * 1.18);
    horizon.addColorStop(0, '#09021800');
    horizon.addColorStop(0.55, '#090218e2');
    horizon.addColorStop(0.84, palette.glow + 'd8');
    horizon.addColorStop(1, palette.haze);
    disc(c, x, y, radius * 1.18, radius * 1.18, horizon);
  }

  const keyX = x - radius * 0.3;
  const keyY = y - radius * 0.32;
  const sphereGrad = c.createRadialGradient(keyX, keyY, radius * 0.06, x, y, radius * 1.03);
  sphereGrad.addColorStop(0, '#ffffff');
  sphereGrad.addColorStop(0.24, palette.core);
  sphereGrad.addColorStop(0.56, palette.mid);
  sphereGrad.addColorStop(0.86, palette.deep);
  sphereGrad.addColorStop(1, '#040312');
  disc(c, x, y, radius, radius, sphereGrad);

  // Surface-wrapping 3D latitude/longitude plasma meridians across the globe face.
  if (!reduced) c.globalCompositeOperation = 'lighter';
  c.globalAlpha = baseAlpha;
  drawSurfaceMeridians(c, x, y, radius, phase, palette, reduced);

  // Glossy Fresnel rim highlight framing the 3D curvature + curved upper-left specular glint.
  const fresnel = c.createRadialGradient(x, y, radius * 0.45, x, y, radius);
  fresnel.addColorStop(0, '#ffffff00');
  fresnel.addColorStop(0.68, palette.glow + '38');
  fresnel.addColorStop(0.89, palette.rim + 'cc');
  fresnel.addColorStop(0.97, '#ffffffef');
  fresnel.addColorStop(1, palette.rim + '00');
  c.globalAlpha = baseAlpha * 0.94;
  disc(c, x, y, radius, radius, fresnel);

  c.strokeStyle = '#ffffffd8';
  c.lineWidth = Math.max(1.3, radius * 0.065);
  c.lineCap = 'round';
  c.beginPath();
  c.arc(x, y, radius * 0.78, -Math.PI * 0.85, -Math.PI * 0.25);
  c.stroke();

  // Soft elliptical specular hot-spot near key-light center.
  c.save();
  c.translate(keyX, keyY);
  c.rotate(-0.55);
  disc(c, 0, 0, radius * 0.26, radius * 0.14, '#ffffffd8');
  c.restore();

  // 4. Front-hemisphere 3D rings, orbital beads, and close sparks in front of the globe!
  c.globalAlpha = baseAlpha;
  for (let i = 0; i < orbits.length; i++) {
    const orb = orbits[i];
    if (orb === undefined) continue;
    drawRingHalf(c, x, y, radius, orb.r, orb.rx, orb.ry, orb.rz, true, orb.color, radius * 0.055, 0.88);
    if (!reduced) {
      drawRingHalf(c, x, y, radius, orb.r, orb.rx, orb.ry, orb.rz, true, '#ffffff', radius * 0.024, 0.72);
      drawOrbitBeads(c, x, y, radius, orb.r, orb.rx, orb.ry, orb.rz, orb.beadPhase, true, orb.color);
    }
  }

  for (const sp of sparkPoints) {
    if (sp.z < 0) continue;
    c.globalAlpha = baseAlpha * 0.92;
    disc(c, sp.px, sp.py, sp.size * 2.1, sp.size * 2.1, palette.glow + '88');
    disc(c, sp.px, sp.py, sp.size, sp.size, sp.color);
  }

  c.restore();
}
