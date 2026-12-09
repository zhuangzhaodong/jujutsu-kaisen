import {
  drawBirdPuppetSilhouette,
  drawCelLightning,
  drawChimeraSpineSilhouette,
  drawFourClawRends,
  drawInkSplatter,
  drawWolfPuppetSilhouette,
} from './megumi-ink';
import { decay, disc, easeOut, line, ring, seed01, shard, TAU, unit, type Canvas } from './technique-brush';
import type { Effect, Player, SummonKind } from './types';

const FLOOR = 448;

function sumiWave(c: Canvas, width: number, height: number, fill: string, crestRim: string): void {
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(-width, 4);
  c.bezierCurveTo(-0.62 * width, -height * 0.58, -0.74 * width, -height * 1.48, -0.44 * width, -height * 1.22);
  c.bezierCurveTo(-0.18 * width, -height * 0.96, -0.1 * width, -height * 0.28, 0.2 * width, -height * 0.82);
  c.bezierCurveTo(0.54 * width, -height * 1.88, 0.86 * width, -height * 1.32, width, -height * 0.14);
  c.bezierCurveTo(0.76 * width, height * 0.14, 0.34 * width, height * 0.44, -width, 4);
  c.closePath();
  c.fill();
  // Dry-brush white/ash-teal calligraphy crest along wave peak (Hokusai sumi-e style!)
  c.strokeStyle = crestRim;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-0.64 * width, -height * 0.82);
  c.quadraticCurveTo(-0.56 * width, -height * 1.32, -0.36 * width, -height * 1.12);
  c.moveTo(0.32 * width, -height * 1.12);
  c.quadraticCurveTo(0.62 * width, -height * 1.72, 0.82 * width, -height * 0.96);
  c.stroke();
}

export function drawMegumiWindup(c: Canvas, player: Player, x: number, y: number, amount: number, reduced: boolean): void {
  const id = player.pose?.skill?.id ?? '';
  const build = easeOut(unit(amount * 1.15));
  const floor = player.y - 2;
  c.save();

  // Viscous pitch-black liquid shadow puddle pooling beneath Megumi (absorbs light, no neon glow!)
  const poolR = (id === 'megumi-combination' ? 92 : id === 'megumi-domain' ? 78 : 50) * (0.35 + build * 0.72);
  disc(c, player.x, floor + 2, poolR * 1.18, 8 + build * 7, '#030406f4');
  ring(c, player.x, floor + 2, poolR * 1.06, 6 + build * 5, 0.15, TAU - 0.15, '#e2e8e699', 1.8);

  // Rising anti-gravity black ink droplets pulling upward out of Megumi's shadow!
  if (!reduced) {
    const drops = id === 'megumi-domain' || id === 'megumi-combination' ? 12 : 7;
    for (let i = 0; i < drops; i++) {
      const z = seed01(i * 31.7 + 5);
      const lift = ((amount * 1.9 + z) % 1) * (62 + z * 54);
      const dx = (z - 0.5) * poolR * 1.75;
      const r = (1 - lift / 120) * (3 + z * 3.5);
      if (r > 0.6) {
        disc(c, player.x + dx, floor - lift, r, r * 1.45, '#050609');
        disc(c, player.x + dx - 0.6, floor - lift - 0.8, r * 0.35, r * 0.45, '#ecefe9');
      }
    }
  }

  // Canonical Japanese hand-shadow puppet projection (影絵) instead of Gojo starburst!
  if (id === 'megumi-nue') {
    drawBirdPuppetSilhouette(c, player.x, floor, player.facing, amount, reduced);
    if (!reduced && amount > 0.32) {
      drawCelLightning(c, x + player.facing * 24, y - 82, -player.facing * 18, 74, Math.floor(amount * 14) + 7, 2.2, false);
    }
  } else if (id === 'megumi-dogs') {
    drawWolfPuppetSilhouette(c, player.x, floor, player.facing, amount, reduced);
    if (!reduced) {
      drawInkSplatter(c, player.x, floor - 6, poolR * 0.9, Math.floor(amount * 10) + 3, 6, '#050609', '#d82236');
    }
  } else {
    // Chimera Shadow Garden / Ten Shadows Combination: giant shadow spine rising from ink ocean!
    drawChimeraSpineSilhouette(c, player.x - player.facing * 26, floor + 4, 155 * build, 0.72 * build, amount * 2.2);
    c.save();
    c.translate(player.x, floor + 2);
    sumiWave(c, poolR * 1.12, 22 + build * 26, '#050609ee', '#e8ede8bb');
    c.restore();
    if (id === 'megumi-combination' && !reduced) {
      drawWolfPuppetSilhouette(c, player.x + player.facing * 12, floor - 6, player.facing, amount, false);
      drawCelLightning(c, player.x - 44, floor - 118, 30, 108, Math.floor(amount * 14) + 19, 2.6, false);
    }
  }
  c.restore();
}

export function drawMegumiBackdrop(c: Canvas, fx: Effect, camera: number, width: number, height: number, reduced: boolean): void {
  const t = unit(fx.progress);
  const fade = easeOut(unit(t * 5.2)) * decay(t, 0.74, 0.26);
  if (fade <= 0.01) return;
  const combo = fx.skillId === 'megumi-combination';
  const cx = fx.x + fx.w * 0.5;
  const spread = fx.w * (0.48 + 0.16 * easeOut(t * 4.5));

  c.save();
  // Low-saturation Moonlit Sumi-e Ink Night (ink charcoal + moonlight fog, zero neon!)
  const atmos = c.createLinearGradient(0, 0, 0, height);
  atmos.addColorStop(0, combo ? '#05070bc8' : '#06080ca8');
  atmos.addColorStop(0.68, combo ? '#0d1218d4' : '#0e141ab8');
  atmos.addColorStop(1, '#020305fa');
  c.globalAlpha = fade * (reduced ? 0.58 : 0.94);
  c.fillStyle = atmos;
  c.fillRect(camera - 24, 0, width + 48, height);

  // Towering canonical Chimera Shadow Garden spinal-rib silhouette looming in the mist!
  drawChimeraSpineSilhouette(c, cx, FLOOR + 6, combo ? 310 : 250, fade * (reduced ? 0.45 : 0.82), t * 3.1);

  // Full-floor black liquid shadow swamp with pure white calligraphy wave crests
  c.translate(cx, FLOOR + 3);
  disc(c, 0, 4, spread * 1.22, 26, '#030407f6');
  sumiWave(c, spread * 1.1, combo ? 52 : 34, '#050609f2', '#eef2f0cc');
  if (!reduced) {
    // Boiling ink bubbles & rising shadow beads across the swamp surface
    for (let i = 0; i < 14; i++) {
      const z = seed01(fx.id + i * 23.1);
      const bx = (z - 0.5) * spread * 2.05;
      const cycle = (t * 2.4 + z * 1.7) % 1;
      const lift = cycle * (combo ? 120 : 86);
      const rad = (1 - cycle) * (3.2 + z * 4.2);
      disc(c, bx, -lift, rad, rad * 1.35, '#040508');
      disc(c, bx - 0.7, -lift - 0.8, rad * 0.35, rad * 0.4, '#eef2f0');
    }
  }
  c.restore();
}

export function drawMegumiRelease(c: Canvas, fx: Effect, reduced: boolean): void {
  const t = unit(fx.progress);
  const fade = decay(t, 0.72, 0.28);
  if (fade <= 0.01) return;
  const combo = fx.skillId === 'megumi-combination';
  const cx = fx.x + fx.w * 0.5;
  const reach = fx.w * (0.38 + 0.18 * easeOut(t * 7));
  const cel = reduced ? 0 : Math.floor(t * 22);

  c.save();
  c.globalAlpha *= fade;

  // 1. Erupting viscous black ink geysers & lashing shadow tendrils across the flooded floor
  const spikes = reduced ? 4 : combo ? 12 : 9;
  for (let i = 0; i < spikes; i++) {
    const z = seed01(fx.id + i * 29.3);
    const phase = (t * (combo ? 3.1 : 2.3) + z * 1.4) % 1;
    const surge = Math.sin(phase * Math.PI) ** 1.45;
    if (surge < 0.08) continue;
    const px = cx + (i / Math.max(1, spikes - 1) - 0.5) * reach * 1.95;
    const h = (42 + z * (combo ? 118 : 82)) * surge;
    const w = 16 + z * 20;
    c.save();
    c.translate(px, FLOOR + 4);
    c.rotate((z - 0.5) * 0.34);
    sumiWave(c, w, h, '#040508f5', combo && i % 3 === 0 ? '#e62238cc' : '#eaefedcc');
    c.restore();
  }

  // 2. Ten Shadows Combination: Cel-shaded black-outlined amber lightning + giant 4-claw werewolf rends!
  if (combo) {
    const bolts = reduced ? 2 : 4;
    for (let i = 0; i < bolts; i++) {
      const pPhase = (t * 2.7 + i * 0.26) % 1;
      const strike = decay(pPhase, 0.04, 0.44);
      if (strike <= 0.05) continue;
      const bx = cx + ((i + 0.5) / bolts - 0.5) * reach * 1.75;
      c.save();
      c.globalAlpha = fade * strike;
      drawCelLightning(c, bx + (i % 2 === 0 ? -18 : 18), 16, i % 2 === 0 ? 18 : -18, FLOOR - 18, fx.id + cel + i * 17, 5.2 * strike, reduced);
      drawInkSplatter(c, bx, FLOOR - 4, 48 * (1 - strike * 0.35), fx.id + i * 11, reduced ? 5 : 10, '#050609', '#ffbd3a');
      c.restore();
    }
    const slashPhase = (t * 3.2) % 1;
    if (slashPhase < 0.55) {
      c.save();
      c.translate(cx + Math.sin(t * 9) * reach * 0.45, FLOOR - 64);
      c.scale(Math.floor(t * 3.2) % 2 === 0 ? 1 : -1, 1);
      drawFourClawRends(c, 108, slashPhase / 0.55, reduced);
      c.restore();
    }
  } else if (!reduced) {
    // Chimera Shadow Garden: whipping black shadow tendrils with stark white dry-brush edges
    for (let i = 0; i < 4; i++) {
      const z = seed01(fx.id + i * 41);
      const ax = cx + (z - 0.5) * reach * 1.65;
      const dir = i % 2 === 0 ? 1 : -1;
      c.strokeStyle = '#040508';
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(ax, FLOOR);
      c.quadraticCurveTo(ax + dir * 48, FLOOR - 72 - i * 12, ax + dir * 96, FLOOR - 26 - Math.sin(t * 10 + i) * 26);
      c.stroke();
      c.strokeStyle = '#e4eae8';
      c.lineWidth = 1.8;
      c.stroke();
    }
  }
  c.restore();
}

export function drawMegumiSummonStrike(c: Canvas, fx: Effect, kind: SummonKind, x: number, y: number, t: number, reduced: boolean): void {
  const reach = Math.min(126, fx.w * 0.54);
  const fade = decay(t, 0.25, 0.75);
  c.save();
  c.translate(x, y + 14);
  c.scale(fx.facing, 1);
  c.globalAlpha *= fade;

  switch (kind) {
    case 'nue': {
      // Canonical MAPPA Cel-Shaded Black-Outlined Amber Forked Lightning + falling russet/ink feathers!
      const cel = fx.id + Math.floor(t * 16);
      drawCelLightning(c, -reach * 0.26, -158, reach * 0.72, 178, cel, 5.4 * fade, reduced);
      if (!reduced) {
        drawCelLightning(c, 8, -124, reach * 0.44, 138, cel + 13, 3.2 * fade, false);
        // Drifting burnt-orange & black ink feathers from Nue's dive
        for (let f = 0; f < 6; f++) {
          const z = seed01(fx.id + f * 17);
          const fxPos = (z - 0.2) * reach * 1.2 + t * 28;
          const fyPos = -64 + z * 82 + t * 34;
          shard(c, fxPos, fyPos, 14, -5 + z * 8, 0.24, f % 2 === 0 ? '#c45222' : '#08090e');
        }
      }
      // Charred ink ground crack splash (zero neon 3D ring!)
      drawInkSplatter(c, reach * 0.38, 16, 46 + easeOut(t * 2.4) * 32, fx.id + 5, reduced ? 5 : 11, '#06070a', '#ffbb38');
      break;
    }
    case 'dogs': {
      // Divine Dog: Totality savage 4-claw black-ink / bone-white / crimson laceration rends!
      c.translate(reach * 0.14, -14);
      drawFourClawRends(c, reach, t, reduced);
      drawInkSplatter(c, reach * 0.34, 4, 42 + easeOut(t * 2.8) * 34, fx.id + 9, reduced ? 5 : 12, '#050609', '#e02238');
      break;
    }
    case 'elephant': {
      // Sumi-e torrential water deluge with ink edges & white surf foam (not a sci-fi beam!)
      const len = reach * (1.15 + easeOut(t * 3) * 0.55);
      c.fillStyle = '#0a1c28dd';
      c.beginPath();
      c.moveTo(-14, -10);
      c.quadraticCurveTo(len * 0.45, -36 * fade, len + 20, -18 * fade);
      c.lineTo(len + 26, 22 * fade);
      c.quadraticCurveTo(len * 0.45, 34 * fade, -14, 12);
      c.closePath();
      c.fill();
      c.strokeStyle = '#d8f4f8';
      c.lineWidth = 3 * fade;
      c.stroke();
      drawInkSplatter(c, len * 0.75, 0, 44, fx.id + 3, reduced ? 4 : 9, '#19546e', '#effcff');
      break;
    }
    case 'serpent': {
      for (const side of [-1, 1] as const) {
        c.strokeStyle = '#05070b';
        c.lineWidth = 9;
        c.beginPath();
        c.moveTo(-22, side * 32);
        c.quadraticCurveTo(reach * 0.45, side * 38, reach * 0.94, side * 4);
        c.stroke();
        c.strokeStyle = '#8ad8cc';
        c.lineWidth = 2.6;
        c.stroke();
      }
      drawInkSplatter(c, reach * 0.72, 0, 36, fx.id + 7, reduced ? 4 : 8, '#05070b', '#7fd4c6');
      break;
    }
    case 'toad': {
      line(c, -8, -12, reach * 0.95, -4, '#080b0e', 9 * fade);
      line(c, -8, -12, reach * 0.95, -4, '#d9768a', 4.2 * fade);
      drawInkSplatter(c, reach * 0.95, -4, 30, fx.id + 2, reduced ? 4 : 7, '#06080b', '#e89aaa');
      break;
    }
    case 'rabbits': {
      for (let i = 0; i < (reduced ? 4 : 9); i++) {
        const z = seed01(fx.id + i * 19);
        const rx = (i / 8 - 0.45) * reach * 1.45;
        const ry = -8 - Math.abs(Math.sin(t * 7 + i)) * 28;
        shard(c, rx, ry, 18 * (z + 0.5), -10, 0.34, i % 2 === 0 ? '#eef3f2' : '#07090d');
      }
      break;
    }
    case 'mahoraga':
    case 'spirit':
    case 'rika': {
      ring(c, 0, -18, 28 + t * 18, 28 + t * 18, 0, TAU, '#d8b468', 3.4 * fade);
      drawInkSplatter(c, 0, -18, 48, fx.id + 15, reduced ? 4 : 8, '#06070a', '#ecd088');
      break;
    }
  }
  c.restore();
}
