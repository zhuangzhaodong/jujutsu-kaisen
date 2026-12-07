import type { BossId, Enemy } from './types';

const strides: Record<BossId, number> = { calamity: 60, hanami: 52, mahito: 64, kenjaku: 59, sukuna: 65 };
const settleTicks = 5;

export interface BossGait {
  phase: number;
  moving: boolean;
}

interface Footing extends BossGait {
  x: number;
  frame: number;
  stoppedAt: number | undefined;
}

export class BossGaits {
  private readonly footing = new Map<number, Footing>();

  reset(): void {
    this.footing.clear();
  }

  sample(kind: BossId, unit: Enemy, frame: number): BossGait {
    const previous = this.footing.get(unit.id);
    if (previous?.frame === frame) return previous;
    const elapsed = previous === undefined ? 1 : Math.max(1, Math.min(4, frame - previous.frame));
    const traveled = previous === undefined ? Math.abs(unit.vx) : Math.abs(unit.x - previous.x);
    const canWalk = unit.pose === 'move' && traveled < 12 * elapsed;
    const moved = canWalk && traveled > 0.12 && Math.abs(unit.vx) > 0.12;
    let phase = previous?.phase ?? 0.25;
    let moving = moved;
    let stoppedAt: number | undefined;
    if (moved) {
      phase = (phase + traveled / strides[kind]) % 1;
    } else if (canWalk && previous?.moving === true) {
      stoppedAt = previous.stoppedAt ?? previous.frame;
      moving = frame - stoppedAt < settleTicks;
      // Finish on the closest passing pose before switching to the standing frame.
      const passing = phase < 0.5 ? 0.25 : 0.75;
      const ticksLeft = Math.max(1, settleTicks - (previous.frame - stoppedAt));
      phase += (passing - phase) * Math.min(1, elapsed / ticksLeft);
    } else {
      phase = phase < 0.5 ? 0.25 : 0.75;
    }
    const gait = { x: unit.x, frame, phase, moving, stoppedAt };
    this.footing.set(unit.id, gait);
    return gait;
  }
}
