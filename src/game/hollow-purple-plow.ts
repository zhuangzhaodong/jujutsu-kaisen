import { decay, disc, seed01, shard, unit, type Canvas } from './technique-brush';
import type { Effect } from './types';

function drawFacetedRock(c: Canvas, x: number, y: number, sz: number, spin: number, rim: string, fill: string): void {
  c.save();
  c.translate(x, y);
  c.rotate(spin);
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(-sz * 0.95, -sz * 0.22);
  c.lineTo(-sz * 0.25, -sz * 0.96);
  c.lineTo(sz * 0.78, -sz * 0.62);
  c.lineTo(sz * 1.02, sz * 0.28);
  c.lineTo(sz * 0.22, sz * 0.88);
  c.lineTo(-sz * 0.74, sz * 0.56);
  c.closePath();
  c.fill();

  // Sharp violet-white rim highlight on the side illuminated by Hollow Purple!
  c.strokeStyle = rim;
  c.lineWidth = Math.max(1.1, sz * 0.16);
  c.beginPath();
  c.moveTo(-sz * 0.25, -sz * 0.96);
  c.lineTo(sz * 0.78, -sz * 0.62);
  c.lineTo(sz * 1.02, sz * 0.28);
  c.stroke();
  c.restore();
}

/**
 * Draws Hollow Purple's massive ground-plowing canyon trench, surging bow-wave of upheaved earth slabs,
 * and dozens of tumbling 3D-lit boulders & ground rubble (巨大紫球犁地推进 + 地面碎石翻涌).
 */
export function drawPurpleGroundPlow(c: Canvas, fx: Effect, ground: NonNullable<Effect['waveGround']>, headX: number | undefined, reduced: boolean): void {
  const span = Math.abs(ground.endX - ground.startX);
  if (span < 8) return;
  const dir = fx.facing;
  const clear = unit(ground.clear);
  const fade = decay(clear, 0, 1);
  if (fade <= 0.01) return;

  const phase = fx.progress * 150;
  const step = 22;
  const count = Math.ceil(span / step);

  c.save();
  c.translate(ground.startX, ground.y);
  c.scale(dir, 1);

  // 1. Deep gouged dark-violet scorched earth canyon running along the plow path.
  const canyon = c.createLinearGradient(0, -18, 0, 16);
  c.save();
  c.globalAlpha *= fade * (reduced ? 0.62 : 0.94);
  canyon.addColorStop(0, '#c24cff00');
  canyon.addColorStop(0.42, '#c84aff8c');
  canyon.addColorStop(0.66, '#1c0c2ee6');
  canyon.addColorStop(1, '#12081f00');
  c.fillStyle = canyon;
  c.fillRect(-16, -18, span + 42, 34);
  c.restore();

  // 2. Churning shattered earth ridges, glowing violet fissures, and upheaved rock chunks along the trail.
  const startIdx = Math.max(0, Math.floor(clear * count) - 1);
  for (let i = startIdx; i < count; i++) {
    const s = fx.id * 13 + i * 47.3;
    const deposit = seed01(s);
    const x = i * step;
    const fringe = unit((x - span * clear + step) / (step * 2.4));
    const nearFront = 1 - unit((span - x) / 170);
    const ridgeH = 16 + deposit * 20 + nearFront * 34;
    const activePlow = !reduced && clear < 0.08;
    const cycle = activePlow ? (phase * (0.28 + deposit * 0.24) + deposit * 11) % 1 : 0.35;

    c.save();
    c.globalAlpha *= fringe * fade;

    // Jagged upheaved dark bedrock slab flanking the gouged plow trench.
    c.fillStyle = i % 2 === 0 ? '#1b1428eb' : '#2a1d3ce0';
    c.beginPath();
    c.moveTo(x - 14, 2);
    c.lineTo(x - 9, -ridgeH * 0.48);
    c.lineTo(x + 4 + deposit * 8, -ridgeH * (0.72 + nearFront * 0.32));
    c.lineTo(x + 19, -ridgeH * 0.36);
    c.lineTo(x + 28, 3);
    c.lineTo(x + 18, 10 + deposit * 8);
    c.lineTo(x - 6, 6);
    c.closePath();
    c.fill();

    // Glowing magenta-white fracture seam along the cracked ground.
    c.strokeStyle = nearFront > 0.22 ? '#f08cffec' : '#7432b5cc';
    c.lineWidth = 1.8 + nearFront * 1.8;
    c.beginPath();
    c.moveTo(x - 4, 2);
    c.lineTo(x + 5, -4);
    c.lineTo(x + 12, 1);
    c.lineTo(x + 24, -2);
    c.stroke();

    // Churning airborne rubble boulders erupting continuously along the plow wake!
    if (!reduced && (nearFront > 0.08 || i % 2 === 0)) {
      const arc = 4 * cycle * (1 - cycle);
      const lift = (14 + deposit * 42 + nearFront * 46) * (activePlow ? arc : 0.25);
      const backDrift = activePlow ? -cycle * (24 + deposit * 36) : 0;
      const sz = (3.8 + deposit * 6.8) * (0.7 + nearFront * 0.65);
      const spin = (activePlow ? cycle * 6.5 : deposit * 4) * (i % 2 === 0 ? 1 : -1);
      drawFacetedRock(c, x + 8 + backDrift, -6 - lift, sz, spin, nearFront > 0.4 ? '#ffffffd8' : '#e68affb8', i % 3 === 0 ? '#120d1f' : '#241a36');
    }

    // Violet-tinted pulverized earth dust cloud billowing behind the plowing head.
    if (activePlow && nearFront > 0.15) {
      c.globalAlpha *= (1 - cycle) * 0.7;
      disc(c, x - cycle * 32, -8 - cycle * 44, 14 + deposit * 24, 9 + deposit * 14, '#703d9e62');
      disc(c, x + 6 - cycle * 24, -14 - cycle * 52, 2.4 + deposit * 3.2, 2.4 + deposit * 3.2, '#ffd6ff');
    }

    c.restore();
  }

  // 3. Towering churning bow-wave of shattered bedrock slabs & flying boulders right in front of the Giant Purple Sphere!
  if (headX !== undefined && clear < 0.2) {
    const localHead = (headX - ground.startX) * dir;
    const bowFade = decay(clear, 0, 0.2);

    c.save();
    c.globalAlpha *= bowFade;

    // Massive dark-violet dust & debris curl erupting up the front curve of the giant sphere!
    const dustCount = reduced ? 3 : 8;
    for (let i = 0; i < dustCount; i++) {
      const s = fx.id * 31 + i * 19.7;
      const cycle = (phase * 0.34 + seed01(s)) % 1;
      const dx = localHead + 34 - cycle * 92 + (seed01(s + 2) - 0.5) * 34;
      const dy = -12 - Math.sin(cycle * Math.PI) * (58 + seed01(s + 4) * 52);
      const r = 16 + seed01(s + 6) * 26;
      c.globalAlpha = bowFade * Math.sin(cycle * Math.PI) * (reduced ? 0.38 : 0.64);
      disc(c, dx, dy, r * 1.25, r * 0.85, i % 2 === 0 ? '#3a1a5e8c' : '#964ce066');
    }

    // 14 large tumbling boulders violently kicked up in a churning wave around the sphere's base!
    const rockCount = reduced ? 6 : 16;
    for (let i = 0; i < rockCount; i++) {
      const s = fx.id * 53 + i * 29.1;
      const cycle = (phase * (0.32 + seed01(s) * 0.28) + seed01(s + 2)) % 1;
      const forwardBoost = (seed01(s + 4) - 0.36) * 115;
      const bx = localHead + forwardBoost - cycle * (42 + seed01(s + 6) * 76);
      const by = -4 - 4 * cycle * (1 - cycle) * (48 + seed01(s + 8) * 86);
      const sz = (5.5 + seed01(s + 10) * 9.5) * (1 - cycle * 0.3);
      const spin = cycle * (5 + seed01(s + 12) * 7) * (i % 2 === 0 ? 1 : -1);
      c.globalAlpha = bowFade * (1 - cycle * 0.45);
      drawFacetedRock(c, bx, by, sz, spin, i % 3 === 0 ? '#ffffff' : '#ea84ff', i % 2 === 0 ? '#140e22' : '#291e3e');
    }

    // Blazing violet-white friction sparks shearing off the ground contact point!
    if (!reduced) {
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 10; i++) {
        const s = fx.id * 71 + Math.floor(phase * 0.5) * 17 + i * 13;
        const sx = localHead + (seed01(s) - 0.35) * 90;
        const sy = -2 - seed01(s + 2) * 28;
        c.globalAlpha = bowFade * 0.9;
        shard(c, sx, sy, -22 - seed01(s + 4) * 44, -12 - seed01(s + 6) * 32, 0.26, i % 2 === 0 ? '#ffffff' : '#e072ff');
      }
    }

    c.restore();
  }

  c.restore();
}
