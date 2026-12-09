import { BOSS_TECHNIQUE } from './boss-techniques';
import { drawStageBackdrop } from './stage-art';
import type { BattleState, Facing, HeroId, Pose } from './types';
import { PLAYER_CINEMATICS, type UltimateCue } from './ultimate-cues';

type Plate = 'shadow' | 'spiral' | 'blades';
const shrine: UltimateCue = { scene: 'shrine', name: '伏魔御厨子', tint: '#ffc1aa', duration: 35 };
const heroPlates: Readonly<Record<Exclude<HeroId, 'gojo'>, Plate>> = { megumi: 'shadow', geto: 'spiral', yuta: 'blades' };
const sources = import.meta.glob<string>('@/assets/ultimate-scenes/{shadow,spiral,blades}.webp', { eager: true, import: 'default', query: '?url' });
const plates = new Map<Plate, HTMLImageElement>();
const loading = new Map<Plate, Promise<void>>();
const tau = Math.PI * 2;
const unit = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (value: number) => {
  const t = unit(value);
  return t * t * (3 - 2 * t);
};

export function preloadUltimatePlate(hero: HeroId): Promise<void> {
  if (hero === 'gojo') return Promise.resolve();
  const id = heroPlates[hero];
  const existing = loading.get(id);
  if (existing !== undefined) return existing;
  const source = sources[`/src/assets/ultimate-scenes/${id}.webp`];
  if (source === undefined || typeof Image === 'undefined') return Promise.resolve();
  const image = new Image();
  image.decoding = 'async';
  const ready = new Promise<void>((resolve) => {
    image.onload = () => {
      plates.set(id, image);
      resolve();
    };
    image.onerror = () => {
      loading.delete(id);
      resolve();
    };
  });
  loading.set(id, ready);
  image.src = source;
  return ready;
}

interface Shot extends UltimateCue {
  start: number;
  x: number;
  facing: Facing;
}

export class UltimateCinematics {
  private cast: Pose | null = null;
  private previousFrame = -1;
  private gojoReleaseId = -1;
  private shrineZones = new Set<number>();
  private shot: Shot | undefined;

  sample(state: BattleState): void {
    if (state.frame < this.previousFrame) {
      this.cast = null;
      this.gojoReleaseId = -1;
      this.shrineZones.clear();
      this.shot = undefined;
    }
    this.previousFrame = state.frame;
    if (state.phase !== 'fight' || (state.endless?.choices.length ?? 0) > 0) {
      this.shot = undefined;
      return;
    }
    const { frame, player } = state;
    const pose = player.pose;
    if (pose !== null && pose !== this.cast && pose.frame > pose.startup) {
      this.cast = pose;
      const cue = pose.skill === undefined ? undefined : PLAYER_CINEMATICS[pose.skill.id];
      if (cue !== undefined && cue.scene !== 'purple') this.shot = { ...cue, start: frame, x: player.x, facing: player.facing };
    }
    for (const fx of state.effects) {
      if (fx.id <= this.gojoReleaseId || fx.progress > 0.12) continue;
      if (fx.skillId !== 'gojo-purple' || fx.kind !== 'beam') continue;
      const cue = PLAYER_CINEMATICS['gojo-purple'];
      if (cue === undefined) continue;
      const x = fx.facing === 1 ? fx.x : fx.x + fx.w;
      this.gojoReleaseId = fx.id;
      this.shot = { ...cue, start: frame, x, facing: fx.facing };
    }
    const zones = state.hazards.filter((zone) => zone.source === 'sukuna' && zone.attack === BOSS_TECHNIQUE.sukunaDomain && zone.afterglow !== true);
    const activated = zones.some((zone) => zone.active) && !zones.some((zone) => this.shrineZones.has(zone.id));
    if (activated) {
      const caster = state.enemies.find((actor) => actor.kind === 'sukuna');
      if (caster !== undefined) this.shot = { ...shrine, start: frame, x: caster.x, facing: caster.facing };
    }
    if (activated || zones.length === 0) this.shrineZones = new Set(zones.map((zone) => zone.id));
  }

  cameraPush(frame: number): { x: number; amount: number } | undefined {
    const shot = this.shot;
    if (shot === undefined) return undefined;
    const age = frame - shot.start;
    if (age < 0 || age >= shot.duration) return undefined;
    if (shot.scene === 'purple') {
      const travel = smooth(age / 11);
      const recoil = 1 - smooth((age - 3) / 12);
      return { x: shot.x + shot.facing * travel * 118, amount: 0.116 * smooth((age + 1) / 4) * recoil };
    }
    const hold = 7;
    const pull = 1 - smooth((age - hold) / (shot.duration - hold));
    return { x: shot.x, amount: 0.078 * (0.48 + 0.52 * smooth(age / hold)) * pull };
  }

  draw(c: CanvasRenderingContext2D, frame: number, camera: number, width: number, height: number, reduced: boolean): void {
    const shot = this.shot;
    if (shot === undefined) return;
    const age = frame - shot.start;
    if (age < 0 || age >= shot.duration) return;
    const time = age / shot.duration;
    const strength = smooth(age / 7) * (1 - smooth((time - 0.32) / 0.68));
    if (strength === 0) return;
    const x = Math.max(width * 0.25, Math.min(width * 0.75, shot.x - camera));
    c.save();
    if (!reduced) {
      if (shot.scene === 'purple') {
        this.paintPurpleAtmosphere(c, shot, x, width, height, strength, time);
      } else {
        c.globalAlpha *= strength * 0.78;
        this.paintBackground(c, shot, camera, width, height, time);
      }
    }
    c.restore();
    c.save();
    c.globalAlpha *= strength * (reduced ? 0.84 : 0.96);
    this.paintTitle(c, shot, x, height, reduced ? 0 : time);
    c.restore();
  }

  private paintPurpleAtmosphere(c: CanvasRenderingContext2D, shot: Shot, x: number, width: number, height: number, strength: number, time: number): void {
    const cy = height * 0.56;
    const outer = Math.hypot(width, height) * 0.72;
    const vignette = c.createRadialGradient(x, cy, width * 0.16, x, cy, outer);
    vignette.addColorStop(0, '#440e8e00');
    vignette.addColorStop(0.58, '#2d086832');
    vignette.addColorStop(1, '#12032998');
    c.save();
    c.globalAlpha *= strength * 0.92;
    c.fillStyle = vignette;
    c.fillRect(0, 0, width, height);

    // Subtle kinetic energy speedlines converging along the Hollow Purple firing corridor.
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha *= 0.44 * (1 - time * 0.6);
    c.lineCap = 'round';
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * tau + time * 0.35;
      const innerR = width * (0.26 + (i % 3) * 0.06);
      const outerR = outer * (0.78 + (i % 2) * 0.18);
      c.strokeStyle = i % 3 === 0 ? '#74dcff' : i % 3 === 1 ? '#ff5978' : '#e68aff';
      c.lineWidth = i % 2 === 0 ? 2.4 : 1.3;
      c.beginPath();
      c.moveTo(x + Math.cos(angle) * innerR, cy + Math.sin(angle) * innerR * 0.7);
      c.lineTo(x + Math.cos(angle) * outerR, cy + Math.sin(angle) * outerR * 0.7);
      c.stroke();
    }
    void shot;
    c.restore();
  }

  private paintBackground(c: CanvasRenderingContext2D, shot: Shot, camera: number, width: number, height: number, time: number): void {
    if (shot.scene === 'purple') return;
    c.save();
    c.beginPath();
    c.rect(-16, -16, width + 32, height + 32);
    c.clip();
    const plate = shot.scene === 'shrine' || shot.scene === 'shadow' ? undefined : plates.get(shot.scene);
    if (plate !== undefined && plate.naturalWidth > 0) {
      const scale = Math.max((width + 40) / plate.naturalWidth, (height + 32) / plate.naturalHeight) * (1 + time * 0.044);
      const w = plate.naturalWidth * scale;
      const h = plate.naturalHeight * scale;
      c.drawImage(plate, (width - w) / 2, (height - h) * 0.43, w, h);
    } else if (shot.scene === 'shrine') {
      drawStageBackdrop(c, 'shrine', camera, width, height, false);
    } else if (shot.scene === 'shadow') {
      // Cold moonlit sumi-e ink wash (replaces purple shadow.webp plate)
      const grad = c.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, '#04080de8');
      grad.addColorStop(0.65, '#0b161dd8');
      grad.addColorStop(1, '#020406f6');
      c.fillStyle = grad;
      c.fillRect(0, 0, width, height);
    } else {
      c.fillStyle = '#0a0c1e';
      c.fillRect(0, 0, width, height);
    }
    c.restore();
    const x = Math.max(width * 0.22, Math.min(width * 0.78, shot.x - camera));
    const y = height * 0.42;
    c.save();
    c.globalAlpha *= 0.37 * (1 - time);
    c.strokeStyle = shot.tint;
    if (shot.scene === 'spiral' || shot.scene === 'shadow') {
      const spread = 22 + time * 56;
      const ratio = shot.scene === 'shadow' ? 0.14 : 0.83;
      for (let layer = 0; layer < 5; layer++) {
        const radius = (layer + 1) * spread;
        const turn = time * (shot.scene === 'spiral' ? 4 : -2);
        c.beginPath();
        c.ellipse(
          x,
          shot.scene === 'shadow' ? height * 0.78 : y,
          radius,
          radius * ratio,
          shot.scene === 'shadow' ? 0 : -0.12,
          turn + layer,
          turn + layer + tau * 0.61,
        );
        c.lineWidth = layer % 2 === 0 ? 2.2 : 0.9;
        c.stroke();
      }
    } else {
      for (let index = 0; index < 8; index++) {
        const direction = index % 2 === 0 ? 1 : -1;
        const left = x + (index - 3.5) * width * 0.14;
        const top = y + Math.sin(index * 19.2) * height * 0.35;
        const length = width * (0.035 + time * 0.12);
        c.beginPath();
        c.moveTo(left - length, top - direction * length * 0.68);
        c.lineTo(left + length, top + direction * length * 0.68);
        c.lineWidth = index % 3 === 0 ? 3 : 1.1;
        c.stroke();
      }
    }
    c.restore();
  }

  private paintTitle(c: CanvasRenderingContext2D, shot: Shot, x: number, height: number, time: number): void {
    const y = height * 0.29 - time * 5;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'bold 29px "Songti SC", "Noto Serif CJK SC", serif';
    c.strokeStyle = '#090916dd';
    c.lineWidth = 5;
    c.strokeText(shot.name, x, y);
    c.fillStyle = shot.tint;
    c.fillText(shot.name, x, y);
    c.beginPath();
    c.moveTo(x - 43 - time * 63, y + 22);
    c.lineTo(x + 43 + time * 63, y + 22);
    c.lineWidth = 1.2;
    c.strokeStyle = shot.tint;
    c.stroke();
  }
}
