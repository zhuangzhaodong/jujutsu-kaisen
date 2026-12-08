import { isLimitlessSkill, type LimitlessSkill } from './limitless-origin';
import { drawGojoDomainImpact } from './limitless-domain';
import { CURSES } from './data';
import { line, ring, shard } from './technique-brush';
import type { BattleHit, Enemy, Facing } from './types';

const strengths = {
  light: { hold: 48, shake: 3, sparks: 20, flash: 34, size: 0.85 },
  medium: { hold: 76, shake: 7, sparks: 34, flash: 45, size: 1 },
  heavy: { hold: 110, shake: 13, sparks: 54, flash: 51, size: 1.27 },
} as const;

const TWO_PI = Math.PI * 2;

type Spark = { at: number; x: number; y: number; vx: number; vy: number; size: number; life: number; color: string };
type Contact = {
  at: number;
  x: number;
  y: number;
  amount: number;
  size: number;
  color: string;
  direction: Facing;
  reduced: boolean;
  skill: LimitlessSkill | undefined;
  targetId: number | undefined;
};
type Flash = { until: number; life: number };

function colorFor(hit: BattleHit): string {
  switch (hit.skillId ?? '') {
    case 'gojo-blue':
      return '#72c8ff';
    case 'gojo-red':
      return '#ff425a';
    case 'gojo-purple':
      return '#eb94ff';
    case 'gojo-domain':
      return '#dff4ff';
    default:
      return hit.outgoing ? '#ffd6a9' : '#ff809b';
  }
}

function edgeImpact(c: CanvasRenderingContext2D, contact: Contact, age: number): void {
  c.save();
  c.translate(contact.x, contact.y);
  c.scale(contact.direction * contact.size, contact.size);
  const peak = (1 - age / 76) ** 2;
  if (contact.reduced) {
    c.globalAlpha = peak * 0.68;
    shard(c, 0, 0, 17, -3, 0.9, '#fff5ff');
  } else {
    const spread = 1 + age / 96;
    c.globalAlpha = peak * 0.88;
    shard(c, -1, 2, 57 * spread, -15 * spread, 0.81, '#11101e');
    shard(c, -4, 4, 44 * spread, -12 * spread, 0.39, contact.color);
    shard(c, 0, 0, 45 * spread, -12 * spread, 0.3, '#fffaff');
    shard(c, 2, -1, 20 * spread, -32 * spread, 0.24, '#eeeaff');
    shard(c, -2, 1, 19 * spread, 24 * spread, 0.19, '#fff7ef');
    shard(c, -2, 1, -27 * spread, 6, 0.5, '#fffaff');
  }
  c.restore();
}

function limitlessImpact(c: CanvasRenderingContext2D, contact: Contact, age: number): void {
  const ageFraction = age / (contact.skill === 'gojo-red' ? 255 : 155);
  c.save();
  c.translate(contact.x, contact.y);
  c.scale(contact.size * contact.direction, contact.size);
  c.globalAlpha = (1 - ageFraction) ** 1.85 * (contact.reduced ? 0.5 : 0.94);
  if (contact.skill === 'gojo-blue') {
    const r = 13 + 32 * (1 - ageFraction);
    for (let n = 0; n < 4; n++) {
      const a = (n * Math.PI) / 2 + 0.6;
      shard(c, Math.cos(a) * r, Math.sin(a) * r, -Math.cos(a) * 13, -Math.sin(a) * 13, 0.43, '#8ae9ff');
    }
    ring(c, 0, 0, r * 0.42, r * 0.38, 0, TWO_PI, '#dff9ff', 2);
  } else if (contact.skill === 'gojo-red') {
    const radius = 22 + 114 * (1 - (1 - ageFraction) ** 1.9);
    if (ageFraction < 0.52 && !contact.reduced) {
      const glare = c.createRadialGradient(0, 0, 2, 0, 0, radius * 1.15);
      glare.addColorStop(0, '#ffffffe8');
      glare.addColorStop(0.35, '#ff5c72b8');
      glare.addColorStop(0.72, '#d80b2650');
      glare.addColorStop(1, '#7a001400');
      c.save();
      c.globalAlpha *= (1 - ageFraction / 0.52) * 0.95;
      c.fillStyle = glare;
      c.fillRect(-radius * 1.15, -radius * 1.15, radius * 2.3, radius * 2.3);
      c.restore();
    }
    ring(c, 0, 0, radius * 0.72, radius * 0.96, 0, TWO_PI, '#ff2640', 4.2 * (1 - ageFraction) + 0.9);
    ring(c, 0, 0, radius * 0.56, radius * 0.78, 0, TWO_PI, '#ffffff', 2.2 * (1 - ageFraction) + 0.6);
    if (!contact.reduced) {
      shard(c, -8, 0, radius * 1.15, -radius * 0.16, 0.62, '#ff1832');
      shard(c, -4, 0, radius * 0.88, -radius * 0.12, 0.28, '#ffffff');
      shard(c, 0, 0, radius * 0.72, radius * 0.32, 0.36, '#ff687c');
    }
  } else if (contact.skill === 'gojo-purple') {
    const r = 1 + ageFraction * 1.25;
    ring(c, 0, 0, 22 * r, 22 * r, 0, TWO_PI, '#e87aff', 3.4 * (1 - ageFraction) + 0.8);
    if (!contact.reduced) {
      ring(c, 0, 0, 34 * r, 14 * r, 0, TWO_PI, '#70dcff', 2.1 * (1 - ageFraction) + 0.6);
    }
    shard(c, 0, 0, 58 * r, -9 * r, 0.82, '#c834ff');
    shard(c, 0, 0, 48 * r, -8 * r, 0.42, '#ffffff');
    shard(c, 0, 0, -40 * r, 7 * r, 0.54, '#ff5c7c');
    line(c, -4, -26 * r, 4, 24 * r, '#fceeff', 2.4);
  }
  c.restore();
}

export class CombatFeedback {
  private readonly sparks: Spark[] = Array.from({ length: 160 }, () => ({
    at: -Infinity,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 0,
    life: 0,
    color: '',
  }));
  private readonly contacts: Contact[] = Array.from({ length: 20 }, () => ({
    at: -Infinity,
    x: 0,
    y: 0,
    amount: 0,
    size: 0,
    color: '',
    direction: 1,
    reduced: false,
    skill: undefined,
    targetId: undefined,
  }));
  private readonly flashes = new Map<number, Flash>();
  private sparkIndex = 0;
  private contactIndex = 0;
  private lastSequence = 0;
  private lastHold = -Infinity;
  private chain = 0;
  private holdUntil = 0;
  private slowUntil = 0;
  private shakeAt = -Infinity;
  private trauma = 0;
  private shakeDirection = 1;
  private now = 0;

  advance(now: number): void {
    this.now = now;
    for (const [id, flash] of this.flashes) if (flash.until <= now) this.flashes.delete(id);
  }

  get timeScale(): number {
    return this.now < this.holdUntil ? 0.05 : this.now < this.slowUntil ? 0.34 : 1;
  }

  receive(hits: readonly BattleHit[], reduce: boolean): BattleHit | undefined {
    let strongest: BattleHit | undefined;
    let redImpact = false;
    for (const hit of hits) {
      if (hit.sequence <= this.lastSequence) continue;
      this.lastSequence = hit.sequence;
      if (hit.periodic !== true) {
        if (hit.skillId === 'gojo-red') redImpact = true;
        if (strongest === undefined || strengths[hit.power].hold > strengths[strongest.power].hold) strongest = hit;
      }
      const tuning = strengths[hit.power];
      const color = colorFor(hit);
      const contact = this.contacts[this.contactIndex];
      this.contactIndex = (this.contactIndex + 1) % this.contacts.length;
      if (contact !== undefined) {
        contact.at = this.now;
        contact.x = hit.x;
        contact.y = hit.y;
        contact.amount = hit.amount;
        contact.size = tuning.size;
        contact.color = color;
        contact.direction = hit.direction;
        contact.reduced = reduce;
        contact.skill = hit.periodic !== true && isLimitlessSkill(hit.skillId) ? hit.skillId : undefined;
        contact.targetId = hit.targetId;
      }
      const target = hit.outgoing ? hit.targetId : -1;
      if (target !== undefined) this.flashes.set(target, { until: this.now + tuning.flash, life: tuning.flash });
      const count = reduce || hit.periodic === true ? 5 : tuning.sparks;
      for (let index = 0; index < count; index++) {
        const spark = this.sparks[this.sparkIndex];
        this.sparkIndex = (this.sparkIndex + 1) % this.sparks.length;
        if (spark === undefined) continue;
        const angle = (Math.random() - 0.5) * 2.45;
        const speed = (60 + Math.random() * 260) * tuning.size;
        spark.at = this.now;
        spark.x = hit.x;
        spark.y = hit.y;
        spark.vx = Math.cos(angle) * speed * hit.direction;
        spark.vy = Math.sin(angle) * speed - 65;
        spark.size = 1 + 2.7 * Math.random();
        spark.life = 180 + Math.random() * 250;
        spark.color = index % 3 === 0 ? '#fff5ed' : color;
      }
    }
    if (strongest === undefined) return undefined;
    const { hold, shake } = strengths[strongest.power];
    this.chain = this.now - this.lastHold < 1000 ? Math.min(4, this.chain + 1) : 0;
    if (this.now - this.lastHold >= 110 || strongest.skillId === 'gojo-purple') {
      const length = hold * 0.7 ** this.chain * (reduce ? 0.64 : 1);
      this.holdUntil = this.now + length;
      this.lastHold = this.now;
      if (!reduce && strongest.skillId === 'gojo-purple') this.slowUntil = this.holdUntil + 135;
    }
    if (!reduce) {
      this.trauma = Math.max(this.liveTrauma, Math.sqrt(Math.max(shake, redImpact ? 13.5 : 0) / 16));
      this.shakeAt = this.now;
      this.shakeDirection = strongest.direction;
    }
    return strongest;
  }

  private get liveTrauma(): number {
    return this.trauma * Math.max(0, 1 - (this.now - this.shakeAt) / 285);
  }

  get shake(): readonly [number, number] {
    const age = this.now - this.shakeAt;
    if (age < 0 || age >= 285) return [0, 0];
    const magnitude = this.liveTrauma ** 2 * 16;
    return [magnitude * (Math.sin(age * 0.071 + 1.1) * 0.78 + this.shakeDirection * 0.22), magnitude * Math.sin(age * 0.097 + 0.6) * 0.65];
  }

  flash(id: number): number {
    const pulse = this.flashes.get(id);
    return pulse === undefined ? 0 : Math.max(0, ((pulse.until - this.now) / pulse.life) ** 2);
  }

  draw(c: CanvasRenderingContext2D, enemies: readonly Enemy[] = []): void {
    c.save();
    for (const spark of this.sparks) {
      const age = this.now - spark.at;
      if (age >= spark.life) continue;
      const unit = 1 - age / spark.life;
      const seconds = age / 1000;
      const x = spark.x + spark.vx * seconds;
      const y = spark.y + spark.vy * seconds + 420 * seconds ** 2;
      c.globalAlpha = unit ** 1.5;
      c.fillStyle = spark.color;
      c.beginPath();
      c.moveTo(x + spark.vx * 0.026 * unit, y + spark.vy * 0.026 * unit);
      c.lineTo(x, y + spark.size * unit);
      c.lineTo(x, y - spark.size * unit);
      c.closePath();
      c.fill();
    }
    for (const contact of this.contacts) {
      const age = this.now - contact.at;
      if (age >= 520) continue;
      if (contact.skill === 'gojo-domain' && age < 235) {
        const target = enemies.find(({ id }) => id === contact.targetId);
        c.save();
        c.globalAlpha = 1;
        drawGojoDomainImpact(
          c,
          target?.x ?? contact.x,
          target === undefined ? contact.y : target.y - CURSES[target.kind].height * 0.58,
          age / 235,
          contact.direction,
          contact.reduced,
        );
        c.restore();
      } else if (contact.skill !== undefined && age < (contact.skill === 'gojo-red' ? 255 : 155)) limitlessImpact(c, contact, age);
      if (contact.skill === undefined && age < 76) edgeImpact(c, contact, age);
      if (contact.skill === undefined && age < 140) {
        const progress = age / 140;
        const radius = (7 + 42 * progress) * contact.size;
        c.globalAlpha = (1 - progress) ** 2 * 0.9;
        c.strokeStyle = contact.color;
        c.lineWidth = 2.5 * (1 - progress) + 0.5;
        c.beginPath();
        c.ellipse(contact.x, contact.y, radius * 0.75, radius, contact.direction * 0.42, 0, TWO_PI);
        c.stroke();
      }
      const progress = age / 520;
      const x = contact.x + contact.direction * progress * 9;
      const y = contact.y - 9 - 30 * progress;
      c.globalAlpha = Math.min(1, (1 - progress) * 2.6);
      c.font = `900 ${String((15 + Math.max(0, 1 - age / 115) * 6) * contact.size)}px system-ui,sans-serif`;
      c.textAlign = 'center';
      c.lineWidth = 3;
      c.strokeStyle = '#171220';
      c.fillStyle = contact.color;
      const number = String(contact.amount);
      c.strokeText(number, x, y);
      c.fillText(number, x, y);
    }
    c.restore();
  }
}

export class ActorFlash {
  private buffer: HTMLCanvasElement | undefined;

  draw(c: CanvasRenderingContext2D, x: number, y: number, opacity: number, sprite: (target: CanvasRenderingContext2D) => void): void {
    if (opacity <= 0.025 || typeof document === 'undefined') return;
    if (this.buffer === undefined) {
      this.buffer = document.createElement('canvas');
      this.buffer.width = 288;
      this.buffer.height = 256;
    }
    const tile = this.buffer.getContext('2d');
    if (tile === null) return;
    const left = x - this.buffer.width / 2;
    const top = y - this.buffer.height + 55;
    tile.resetTransform();
    tile.clearRect(0, 0, this.buffer.width, this.buffer.height);
    tile.save();
    tile.translate(-left, -top);
    sprite(tile);
    tile.restore();
    tile.globalCompositeOperation = 'source-in';
    tile.fillStyle = '#fffaff';
    tile.fillRect(0, 0, this.buffer.width, this.buffer.height);
    tile.globalCompositeOperation = 'source-over';
    c.save();
    c.globalAlpha *= opacity;
    c.drawImage(this.buffer, left, top);
    c.restore();
  }
}
