import { drawCrossStarburst, drawShockRing3D } from './limitless-sakuga';
import { bolt, crescent, decay, disc, easeOut, line, ring, seed01, shard, TAU, unit, type Canvas } from './technique-brush';
import type { Effect, Player, SummonKind } from './types';

const FLOOR = 448;

function shadowFlameWave(c: Canvas, width: number, height: number, color: string): void {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(-width, 3);
  c.bezierCurveTo(-0.55 * width, -height * 0.62, -0.62 * width, -height * 1.48, -0.38 * width, -height * 1.18);
  c.bezierCurveTo(-0.14 * width, -height * 0.9, -0.08 * width, -height * 0.35, 0.24 * width, -height * 0.85);
  c.bezierCurveTo(0.56 * width, -height * 1.85, 0.82 * width, -height * 1.38, width, -height * 0.14);
  c.bezierCurveTo(0.72 * width, height * 0.14, 0.36 * width, height * 0.44, -width, 3);
  c.closePath();
  c.fill();
}

export function drawMegumiWindup(c: Canvas, player: Player, x: number, y: number, amount: number, reduced: boolean): void {
  const id = player.pose?.skill?.id ?? '';
  const build = easeOut(unit(amount * 1.12));
  const floor = player.y - 2;
  c.save();

  // Boiling abyssal Ten Shadows ink pool beneath Megumi.
  const poolR = (id === 'megumi-combination' ? 76 : id === 'megumi-domain' ? 66 : 42) * (0.35 + build * 0.72);
  c.globalAlpha = 0.72 + build * 0.25;
  disc(c, player.x, floor, poolR * 1.12, 6 + build * 6, '#05030ee6');
  drawShockRing3D(c, player.x, floor, poolR, 5 + build * 4, 0, '#7848ff', '#e4d8ff', 2.2, build * 0.9);

  if (id === 'megumi-nue' || id === 'megumi-combination') {
    // Violet-gold cross starburst + converging thunder arcs!
    const star = Math.sin(amount * Math.PI) ** 0.7;
    drawCrossStarburst(c, x, y - 6, (reduced ? 56 : 112) * star, (reduced ? 38 : 74) * star, 6 + 6 * star, '#7a44ff', '#ffe98c', 0.1, star, reduced);
    if (!reduced) {
      c.globalCompositeOperation = 'lighter';
      bolt(c, x + player.facing * 26, y - 92, -player.facing * 22, 86, Math.floor(amount * 14) + 3, '#8450ff', '#fff4b8');
      if (id === 'megumi-combination') {
        bolt(c, player.x - 42, floor - 108, 34, 102, Math.floor(amount * 16) + 9, '#9860ff', '#ffffff');
      }
    }
  } else {
    // Abyssal shadow fissure + beast-eye / shadow-seal starburst glint!
    const star = Math.sin(amount * Math.PI) ** 0.75;
    drawCrossStarburst(c, x, y, (reduced ? 48 : 96) * star, (reduced ? 32 : 64) * star, 5 + 5 * star, '#5e34e6', '#d6c2ff', -0.08, star, reduced);
    if (!reduced) {
      for (const side of [-1, 1] as const) {
        const sx = player.x + side * poolR * 0.65;
        shard(c, sx, floor, side * 12, -(22 + build * 38), 0.28, '#0c0620');
        shard(c, sx, floor - 4, side * 8, -(16 + build * 30), 0.14, '#a682ff');
      }
    }
  }
  c.restore();
}

export function drawMegumiBackdrop(c: Canvas, fx: Effect, camera: number, width: number, height: number, reduced: boolean): void {
  const t = unit(fx.progress);
  const fade = easeOut(unit(t * 5.2)) * decay(t, 0.72, 0.28);
  if (fade <= 0.01) return;
  const combo = fx.skillId === 'megumi-combination';
  const cx = fx.x + fx.w * 0.5;
  const spread = fx.w * (0.44 + 0.14 * easeOut(t * 4.5));

  c.save();
  // Darkening shadow-garden atmosphere across the battlefield.
  const atmos = c.createLinearGradient(0, 0, 0, height);
  atmos.addColorStop(0, combo ? '#090418a8' : '#08051870');
  atmos.addColorStop(0.75, combo ? '#15082ecc' : '#110a2896');
  atmos.addColorStop(1, '#04020cf0');
  c.globalAlpha = fade * (reduced ? 0.55 : 0.92);
  c.fillStyle = atmos;
  c.fillRect(camera - 24, 0, width + 48, height);

  // Liquid abyssal shadow ocean on the ground plane.
  c.translate(cx, FLOOR + 2);
  disc(c, 0, 2, spread * 1.16, 22, '#04020cf2');
  drawShockRing3D(c, 0, 0, spread * 1.06, 15, 0, '#7242f5', '#dfd0ff', combo ? 3.8 : 2.6, fade * 0.92);
  shadowFlameWave(c, spread * 1.04, combo ? 48 : 30, '#070414ee');
  if (!reduced) {
    c.globalCompositeOperation = 'lighter';
    drawShockRing3D(c, 0, -2, spread * (0.55 + ((t * 2.2) % 0.5)), 11, 0, '#9664ff', '#ffffff', 2, fade * 0.7);
  }
  c.restore();
}

export function drawMegumiRelease(c: Canvas, fx: Effect, reduced: boolean): void {
  const t = unit(fx.progress);
  const fade = decay(t, 0.72, 0.28);
  if (fade <= 0.01) return;
  const combo = fx.skillId === 'megumi-combination';
  const cx = fx.x + fx.w * 0.5;
  const reach = fx.w * (0.34 + 0.18 * easeOut(t * 7));
  const cel = reduced ? 0 : Math.floor(t * 26);

  c.save();
  c.globalAlpha *= fade;

  // 1. Erupting obsidian shadow fangs & liquid ink columns bursting upward across the domain!
  const spikes = reduced ? 4 : combo ? 12 : 8;
  for (let i = 0; i < spikes; i++) {
    const z = seed01(fx.id + i * 29.3);
    const phase = (t * (combo ? 3.2 : 2.4) + z * 1.4) % 1;
    const surge = Math.sin(phase * Math.PI) ** 1.6;
    if (surge < 0.08) continue;
    const px = cx + (i / Math.max(1, spikes - 1) - 0.5) * reach * 1.9;
    const h = (38 + z * (combo ? 112 : 76)) * surge;
    const w = 15 + z * 18;
    c.save();
    c.translate(px, FLOOR + 2);
    c.rotate((z - 0.5) * 0.26);
    shadowFlameWave(c, w, h, '#060312f5');
    c.strokeStyle = combo && i % 3 === 0 ? '#ffe888' : '#a87dff';
    c.lineWidth = combo ? 2.6 : 1.9;
    c.beginPath();
    c.moveTo(-w * 0.55, 0);
    c.quadraticCurveTo(-w * 0.1, -h * 0.72, 0, -h * 1.15);
    c.quadraticCurveTo(w * 0.2, -h * 0.6, w * 0.5, 0);
    c.stroke();
    c.restore();
  }

  // 2. Ten Shadows Combination: sky-piercing violet-gold thunder pillars + obsidian claw cross-slashes!
  if (combo) {
    const pillars = reduced ? 2 : 4;
    if (!reduced) c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < pillars; i++) {
      const pPhase = (t * 2.8 + i * 0.27) % 1;
      const strike = decay(pPhase, 0.04, 0.42);
      if (strike <= 0.04) continue;
      const bx = cx + ((i + 0.5) / pillars - 0.5) * reach * 1.75;
      c.save();
      c.globalAlpha = fade * strike;
      const col = c.createLinearGradient(bx - 24, 0, bx + 24, 0);
      col.addColorStop(0, '#7844ff00');
      col.addColorStop(0.35, '#925cffaa');
      col.addColorStop(0.5, '#ffffff');
      col.addColorStop(0.65, '#ffe57aaa');
      col.addColorStop(1, '#7844ff00');
      c.fillStyle = col;
      c.fillRect(bx - 24 * strike, 18, 48 * strike, FLOOR - 16);
      bolt(c, bx, 20, (seed01(fx.id + cel + i * 17) - 0.5) * 32, FLOOR - 20, fx.id + cel + i * 11, '#8450ff', '#fff7cc');
      drawShockRing3D(c, bx, FLOOR - 4, 24 + (1 - strike) * 74, 12 + (1 - strike) * 20, 0, '#965cff', '#ffffff', 3.4 * strike, strike);
      drawCrossStarburst(c, bx, FLOOR - 18, 68 * strike, 44 * strike, 9 * strike, '#8c52ff', '#fff0a0', 0, strike, reduced);
      c.restore();
    }
  } else if (!reduced) {
    // Chimera Shadow Garden: crackling violet cursed arcs skimming across the shadow sea.
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const ax = cx + (seed01(fx.id + cel * 7 + i * 23) - 0.5) * reach * 1.5;
      bolt(c, ax, FLOOR - 8, (seed01(fx.id + i * 13) - 0.5) * 110, -48 - i * 14, fx.id + cel + i * 5, '#7648f2', '#e8ddff');
    }
  }
  c.restore();
}

export function drawMegumiSummonStrike(c: Canvas, fx: Effect, kind: SummonKind, x: number, y: number, t: number, reduced: boolean): void {
  const reach = Math.min(118, fx.w * 0.52);
  const fade = decay(t, 0.25, 0.75);
  c.save();
  c.translate(x, y + 14);
  c.scale(fx.facing, 1);
  c.globalAlpha *= fade;

  switch (kind) {
    case 'nue': {
      // Sky-splitting violet-gold thunderbolt + electric ground shock ring!
      if (!reduced) c.globalCompositeOperation = 'lighter';
      bolt(c, -reach * 0.22, -168, reach * 0.68, 186, fx.id + Math.floor(t * 14), '#8048ff', '#fff6c4');
      if (!reduced) {
        bolt(c, 6, -135, reach * 0.45, 146, fx.id + 17, '#a874ff', '#ffffff');
      }
      drawCrossStarburst(c, reach * 0.35, 12, (reduced ? 56 : 112) * fade, (reduced ? 42 : 76) * fade, 10 * fade, '#844aff', '#ffeb88', 0.15, fade, reduced);
      drawShockRing3D(c, reach * 0.35, 18, 22 + easeOut(t * 2.5) * 68, 12 + easeOut(t * 2.5) * 22, 0, '#905cff', '#fff4c2', 3.4 * fade, fade);
      break;
    }
    case 'dogs': {
      // High-contrast triple obsidian-ink + violet-white beast claw rends!
      c.translate(reach * 0.1, -10);
      c.rotate(-0.56);
      for (let claw = 0; claw < 3; claw++) {
        c.translate(0, claw === 0 ? 0 : 10);
        const span = reach * (1.42 - claw * 0.14) * (0.76 + easeOut(t * 4) * 0.28);
        const rise = 20 + claw * 4.5;
        crescent(c, span * 1.06, rise * 1.14, '#070412', 0.84);
        crescent(c, span, rise, '#8f5aff', 0.44);
        crescent(c, span * 0.92, rise * 0.88, '#ffffff', 0.17);
      }
      drawCrossStarburst(c, reach * 0.28, -8, 64 * fade, 36 * fade, 7 * fade, '#7844ff', '#e4d6ff', -0.4, fade, reduced);
      break;
    }
    case 'elephant': {
      // High-pressure hydro blast beam + 3D water shock rings!
      const len = reach * (1.2 + easeOut(t * 3) * 0.55);
      const beam = c.createLinearGradient(0, -28, 0, 28);
      beam.addColorStop(0, '#30a4ff00');
      beam.addColorStop(0.32, '#4cc4ffdd');
      beam.addColorStop(0.5, '#ffffff');
      beam.addColorStop(0.68, '#4cc4ffdd');
      beam.addColorStop(1, '#30a4ff00');
      c.fillStyle = beam;
      c.fillRect(-16, -26 * fade, len + 24, 52 * fade);
      drawShockRing3D(c, len * 0.4, 0, 14, 34, 0, '#44b8ff', '#ffffff', 3.2 * fade, fade);
      drawShockRing3D(c, len * 0.82, 0, 18, 42, 0, '#44b8ff', '#ffffff', 2.8 * fade, fade);
      break;
    }
    case 'serpent': {
      for (const side of [-1, 1] as const) {
        c.strokeStyle = '#0c0520';
        c.lineWidth = 8;
        c.beginPath();
        c.moveTo(-22, side * 32);
        c.quadraticCurveTo(reach * 0.45, side * 36, reach * 0.92, side * 4);
        c.stroke();
        c.strokeStyle = '#c888ff';
        c.lineWidth = 3.2;
        c.stroke();
      }
      drawCrossStarburst(c, reach * 0.72, 0, 52 * fade, 38 * fade, 6 * fade, '#8b46ff', '#f0dcff', 0, fade, reduced);
      break;
    }
    case 'toad': {
      line(c, -8, -12, reach * 0.95, -4, '#1b4a26', 8 * fade);
      line(c, -8, -12, reach * 0.95, -4, '#b8ffb0', 3.6 * fade);
      drawShockRing3D(c, reach * 0.95, -4, 16 + t * 24, 16 + t * 24, 0, '#72e884', '#ffffff', 2.4 * fade, fade);
      break;
    }
    case 'rabbits': {
      for (let i = 0; i < (reduced ? 4 : 8); i++) {
        const z = seed01(fx.id + i * 19);
        const rx = (i / 7 - 0.45) * reach * 1.4;
        const ry = -8 - Math.abs(Math.sin(t * 7 + i)) * 28;
        shard(c, rx, ry, 18 * (z + 0.5), -10, 0.34, i % 2 === 0 ? '#ffffff' : '#b89eff');
      }
      break;
    }
    case 'mahoraga':
    case 'spirit':
    case 'rika': {
      ring(c, 0, -18, 28 + t * 18, 28 + t * 18, 0, TAU, '#ffe8aa', 3 * fade);
      drawCrossStarburst(c, 0, -18, 66 * fade, 66 * fade, 9 * fade, '#d8b062', '#fff6d0', t, fade, reduced);
      break;
    }
  }
  c.restore();
}
