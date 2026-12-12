import { decay, disc, seed01, shard, unit, type Canvas } from './technique-brush';
import type { Effect } from './types';

/**
 * Restores the classic Version 1 Hollow Purple ground-fracture scar effect:
 * broken dark-plum / earthy stone slabs, crisp dark ground cracks, lofted shards, and trailing dust.
 */
export function drawPurpleGroundPlow(c: Canvas, fx: Effect, ground: NonNullable<Effect['waveGround']>, reduced: boolean): void {
  const span = Math.abs(ground.endX - ground.startX);
  const width = 20;
  const count = Math.ceil(span / width);
  const phase = fx.progress * 125;
  c.save();
  c.translate(ground.startX, ground.y);
  c.scale(fx.facing, 1);

  for (let i = Math.max(0, Math.floor(ground.clear * count) - 1); i < count; i++) {
    const deposit = seed01(fx.id * 11 + i * 47);
    const x = i * width;
    const fringe = unit((x - span * ground.clear + width) / (width * 2.2));
    const near = 1 - unit((span - x) / 109);
    const crack = 14 + deposit * 15 + near * 24;
    const shaken = !reduced && ground.clear === 0;
    const drift = shaken ? (phase * (8 + deposit * 9) + deposit * 49) % 60 : 0;
    c.save();
    c.globalAlpha *= fringe;
    c.fillStyle = '#614b52c9';
    c.beginPath();
    c.moveTo(x - 12, -2);
    c.lineTo(x - 8, -crack * 0.32);
    c.lineTo(x + 15, -crack * 0.57);
    c.lineTo(x + 26, 2);
    c.lineTo(x + 20, 8 + deposit * 10);
    c.lineTo(x - 4, 5);
    c.fill();
    c.fillStyle = i % 3 === 0 ? '#927268bd' : '#73596abd';
    c.beginPath();
    c.moveTo(x - 10, 0);
    c.lineTo(x + deposit * 7, -crack * (0.52 + near * 0.25));
    c.lineTo(x + 12, -crack * 0.3);
    c.lineTo(x + 21, 0);
    c.lineTo(x + 4, 4);
    c.fill();
    c.strokeStyle = '#261d30ec';
    c.lineWidth = 1.9 + near * 1.14;
    c.beginPath();
    c.moveTo(x - 3, 3);
    c.lineTo(x + 6, -3);
    c.lineTo(x + 11, 1);
    c.lineTo(x + 22, -1);
    c.moveTo(x + 6, -3);
    c.lineTo(x + 3, -8 - deposit * 6);
    c.stroke();

    const travel = span - x;
    const loft = shaken ? near * (7 + deposit * 18) * (drift / 23) : near * 4.4;
    shard(c, x + 5, -2 - loft, 4 + deposit * 11, -3 + deposit * 7, 1 + near * 0.8, i % 3 === 0 ? '#a17f77d9' : '#735065d4');
    if (shaken && travel < 86) {
      c.globalAlpha *= decay(drift / 60, 0.19, 0.81);
      disc(c, x - drift * 0.4, -3 - loft - drift * 0.37, 12 + deposit * 17, 4 + deposit * 9, '#a0809670');
      shard(c, x + 11 + drift * 0.5, -12 - loft - drift * 0.4, 4 + deposit * 9, -3, 0.83, '#ad849ad9');
    }
    c.restore();
  }
  c.restore();
}
