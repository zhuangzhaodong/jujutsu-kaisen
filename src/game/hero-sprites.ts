import { GOJO_PURPLE_STARTUP, hollowPurpleChargeFrames } from './hollow-purple-timing';
import { LIMITLESS_RELEASE_PALMS } from './limitless-origin';
import type { ActorMotion } from './renderer';
import { HERO_IDS, type BattleState, type HeroId, type Player, type Pose, type SkillAction } from './types';

interface SpriteFrame {
  x: number;
  y: number;
  w: number;
  h: number;
  anchorX: number;
  anchorY: number;
  palm?: readonly [number, number];
}

type PhaseFrames = readonly [startup: number, active: number, recovery: number];

interface SpriteClip {
  image: string;
  frames: readonly SpriteFrame[];
  fps?: number;
  phases?: PhaseFrames;
}

interface SpriteManifest {
  version: 1;
  scale?: number;
  clips: Partial<Record<ActorMotion, SpriteClip>>;
}

interface SpritePack {
  manifest: SpriteManifest;
  urls: ReadonlyMap<string, string>;
}

interface LoadedPack {
  pack: SpritePack;
  textures: ReadonlyMap<string, HTMLImageElement>;
  ready: Promise<void>;
}

const manifests = import.meta.glob<SpriteManifest>('@/assets/{gojo,megumi,geto,yuta}-sprites/manifest.json', { eager: true, import: 'default' });
const atlasUrls = import.meta.glob<string>('@/assets/{gojo,megumi,geto,yuta}-sprites/*.{png,webp}', { eager: true, import: 'default', query: '?url' });
const packs = new Map<HeroId, SpritePack>();
for (const heroId of HERO_IDS) {
  const folder = `/assets/${heroId}-sprites/`;
  const manifest = Object.entries(manifests).find(([path]) => path.endsWith(`${folder}manifest.json`))?.[1];
  if (manifest?.version !== 1) continue;
  const urls = new Map<string, string>();
  for (const [path, url] of Object.entries(atlasUrls)) {
    if (path.includes(folder)) urls.set(path.slice(path.lastIndexOf('/') + 1), url);
  }
  packs.set(heroId, { manifest, urls });
}

const substitutes: Partial<Record<ActorMotion, readonly ActorMotion[]>> = {
  'idle-gesture': ['idle'],
  guard: ['idle'],
  walk: ['run'],
  run: ['walk'],
  jump: ['run', 'walk'],
  'blue-flight': ['jump'],
  'blue-hover': ['skill1'],
  'blue-land': ['skill1'],
  down: ['hurt'],
};

function loadPack(heroId: HeroId): LoadedPack | undefined {
  const pack = packs.get(heroId);
  if (pack === undefined || typeof Image === 'undefined') return undefined;
  const textures = new Map<string, HTMLImageElement>();
  const loading: Promise<void>[] = [];
  for (const clip of Object.values(pack.manifest.clips)) {
    const url = pack.urls.get(clip.image);
    if (url === undefined || textures.has(clip.image)) continue;
    const image = new Image();
    image.decoding = 'async';
    textures.set(clip.image, image);
    loading.push(
      new Promise<void>((resolve) => {
        image.onload = () => {
          resolve();
        };
        image.onerror = () => {
          resolve();
        };
        image.src = url;
      }).then(async () => {
        if (image.naturalWidth > 0 && typeof image.decode === 'function') await image.decode().catch(() => undefined);
      }),
    );
  }
  return { pack, textures, ready: Promise.all(loading).then(() => undefined) };
}

function frameInPhase(elapsed: number, duration: number, artFrames: number): number {
  return Math.min(artFrames - 1, Math.max(0, Math.floor((elapsed * artFrames) / Math.max(1, duration))));
}

function castFrame(pose: Pose, length: number, phases: PhaseFrames | undefined): number {
  const { frame, startup, active, recovery } = pose;
  if (phases === undefined) return frameInPhase(frame, startup + active + recovery, length);
  const skillId = pose.skill?.id;
  if (skillId === 'gojo-red' && length === 9) {
    // Stage 1 star flash poised (0), Stage 2 air-ring coil (1), Stage 3 outstretched fingertip crimson gather (2), explosive shockwave recoil (3 -> 4 -> 5), smooth settle (6 -> 7 -> 8).
    if (frame <= startup) {
      if (frame < startup * 0.34) return 0;
      return frame < startup * 0.5 ? 1 : 2;
    }
    if (frame <= startup + active) {
      const a = frame - startup;
      if (a <= 2) return 3;
      return a <= 5 ? 4 : 5;
    }
    return 6 + frameInPhase(frame - startup - active - 1, recovery, 3);
  }
  if (skillId === 'gojo-purple' && length === 9) {
    // Slow deliberate charge (0 -> 1 -> held 2 during voice -> 3 pre-thrust), explosive palm thrust (4 -> 5), slow settle (6 -> 7 -> 8).
    if (frame <= startup) {
      if (frame < startup * 0.16) return 0;
      if (frame < startup * (hollowPurpleChargeFrames.red / GOJO_PURPLE_STARTUP)) return 1;
      return frame < startup * 0.9 ? 2 : 3;
    }
    if (frame <= startup + active) {
      const a = frame - startup;
      return a <= Math.max(10, Math.round(active * 0.68)) ? 4 : 5;
    }
    return 6 + frameInPhase(frame - startup - active - 1, recovery, 3);
  }
  if (skillId === 'gojo-domain' && length === 8) {
    // Center singularity chest draw (0) -> iconic Unlimited Void crossed two-finger seal through voice (1 -> 2) -> release & impact finale (3 -> 4) -> dismissal settle (5 -> 6 -> 7).
    if (frame <= startup) {
      if (frame < startup * 0.24) return 0;
      return frame < startup * 0.86 ? 1 : 2;
    }
    if (frame <= startup + active) {
      const a = frame - startup;
      return a <= 100 ? 3 : 4;
    }
    return 5 + frameInPhase(frame - startup - active - 1, recovery, 3);
  }
  const [windup, strike, aftermath] = phases;
  if (frame <= startup) return frameInPhase(frame - 1, startup, windup);
  if (frame <= startup + active) return skillId === 'gojo-blue' ? windup : windup + frameInPhase(frame - startup - 1, active, strike);
  return windup + strike + frameInPhase(frame - startup - active - 1, recovery, aftermath);
}

const gojoPalms: Readonly<Record<string, readonly (readonly [number, number])[]>> = {
  'gojo-blue': [
    [11, -61],
    [29, -78],
    [8, -66],
    [10, -47],
  ],
  'gojo-red': [
    [25, -80],
    [39, -81],
    [12, -70],
    [10, -47],
  ],
  'gojo-purple': [
    [12, -48],
    [14, -49],
    [16, -59],
    [14, -71],
    [39, -81],
    [47, -77],
    [48, -77],
    [43, -72],
    [27, -69],
    [17, -54],
    [13, -48],
    [9, -47],
  ],
  'gojo-domain': [
    [16, -82],
    [7, -89],
    [7, -82],
    [13, -48],
  ],
};

const otherPalms: Record<Exclude<HeroId, 'gojo'>, Record<SkillAction, readonly (readonly [number, number])[]>> = {
  megumi: {
    skill1: [
      [16, -80],
      [7, -78],
      [7, -78],
      [23, -103],
      [23, -103],
      [23, -100],
      [21, -51],
      [21, -51],
    ],
    skill2: [
      [23, -55],
      [7, -66],
      [7, -66],
      [40, -68],
      [40, -68],
      [38, -68],
      [13, -70],
      [13, -70],
    ],
    skill3: [
      [14, -33],
      [6, -46],
      [6, -46],
      [5, -8],
      [5, -8],
      [8, -14],
      [28, -55],
      [28, -55],
    ],
    skill4: [
      [26, -53],
      [9, -83],
      [9, -83],
      [41, -76],
      [41, -76],
      [38, -74],
      [28, -48],
      [28, -48],
    ],
  },
  geto: {
    skill1: [
      [21, -80],
      [43, -82],
      [46, -87],
      [1, -47],
    ],
    skill2: [
      [28, -48],
      [38, -79],
      [41, -83],
      [27, -49],
    ],
    skill3: [
      [24, -48],
      [18, -76],
      [12, -98],
      [16, -42],
    ],
    skill4: [
      [36, -60],
      [22, -57],
      [47, -86],
      [21, -40],
    ],
  },
  yuta: {
    skill1: [
      [-1, -47],
      [-15, -58],
      [20, -79],
      [14, -50],
    ],
    skill2: [
      [-8, -39],
      [-27, -53],
      [37, -39],
      [-9, -23],
    ],
    skill3: [
      [9, -78],
      [13, -82],
      [16, -84],
      [7, -46],
    ],
    skill4: [
      [15, -44],
      [9, -59],
      [-15, -95],
      [7, -40],
    ],
  },
};

export function crouchBend(player: Player): number {
  const movement = player.movement;
  if (movement?.kind !== 'crouch') return 0;
  const progress = Math.min(1, movement.frame / Math.max(1, movement.duration));
  if (player.pose?.skill?.id === 'gojo-blue') return Math.sin(Math.PI * Math.max(0, (progress - 0.72) / 0.28)) * 0.1;
  return Math.sin(Math.PI * progress) * 0.12;
}

function blueHoverFrame(pose: Pose | null): 0 | 1 {
  return pose !== null && pose.frame > pose.startup ? 1 : 0;
}

export function castPalm(player: Player): readonly [number, number] {
  const { pose } = player;
  if (player.movement?.kind === 'blue-hover') {
    const [x, y] = blueHoverFrame(pose) === 0 ? [20, -73] : LIMITLESS_RELEASE_PALMS['gojo-blue'];
    return [player.x + player.facing * x, player.y + y];
  }
  if (pose?.skill !== undefined && pose.action !== 'attack') {
    const skillId = pose.skill.id;
    const hero = HERO_IDS.find((id) => skillId.startsWith(id + '-'));
    const manifest = hero === undefined ? undefined : packs.get(hero)?.manifest;
    const clip = manifest?.clips[pose.action];
    const frame = clip?.frames[castFrame(pose, clip.frames.length, clip.phases)];
    const bend = crouchBend(player);
    if (frame?.palm !== undefined) {
      const scale = (manifest?.scale ?? 1) * 0.85;
      return [
        player.x + player.facing * (frame.palm[0] - frame.anchorX) * scale * (1 + bend * 0.28),
        player.y + (frame.palm[1] - frame.anchorY) * scale * (1 - bend),
      ];
    }
    const palms = hero === undefined ? undefined : hero === 'gojo' ? gojoPalms[pose.skill.id] : otherPalms[hero][pose.action];
    const ratio = (manifest?.scale ?? 0.6) / 0.6;
    if (palms !== undefined) {
      const count = palms.length;
      const point = palms[castFrame(pose, count, clip?.phases)];
      if (point !== undefined) {
        return [player.x + player.facing * point[0] * ratio * (1 + bend * 0.28), player.y + point[1] * ratio * (1 - bend)];
      }
    }
  }
  return [player.x + 48 * player.facing, player.y - 102];
}

function locateClip(loaded: LoadedPack, motion: ActorMotion): { motion: ActorMotion; clip: SpriteClip; image: HTMLImageElement } | undefined {
  for (const candidate of [motion, ...(substitutes[motion] ?? [])]) {
    const clip = loaded.pack.manifest.clips[candidate];
    if (clip === undefined || clip.frames.length === 0) continue;
    const image = loaded.textures.get(clip.image);
    if (image?.complete === true && image.naturalWidth > 0) return { motion: candidate, clip, image };
  }
  return undefined;
}

export class HeroSprites {
  private heroId: HeroId | undefined;
  private loaded: LoadedPack | undefined;
  private room = -1;
  private previousX = 0;
  private distance = 0;
  private airborneSince: number | null = null;

  preload(heroId: HeroId): Promise<void> {
    if (this.heroId !== heroId) {
      this.heroId = heroId;
      this.loaded = loadPack(heroId);
      this.room = -1;
      this.airborneSince = null;
    }
    return this.loaded?.ready ?? Promise.resolve();
  }

  get knockoutDuration(): number {
    const clip = this.loaded === undefined ? undefined : locateClip(this.loaded, 'down');
    return clip?.motion === 'down' ? Math.max(180, (clip.clip.frames.length * 1000) / (clip.clip.fps ?? 12)) : 0;
  }

  draw(
    context: CanvasRenderingContext2D,
    state: BattleState,
    motion: ActorMotion,
    worldScale: number,
    reducedMotion: boolean,
    knockoutElapsed?: number,
  ): boolean {
    if (this.heroId !== state.config.heroId) void this.preload(state.config.heroId);
    const loaded = this.loaded;
    if (loaded === undefined) return false;
    const sprite = locateClip(loaded, motion);
    const { player, frame, room } = state;
    const dx = Math.abs(player.x - this.previousX);
    if (room !== this.room || dx > 85) this.distance = 0;
    else if (motion === 'walk' || motion === 'run') this.distance += dx;
    this.room = room;
    this.previousX = player.x;
    this.airborneSince = player.grounded ? null : (this.airborneSince ?? frame);
    if (sprite === undefined) return false;

    const count = sprite.clip.frames.length;
    let index: number;
    if (motion === 'down') {
      index = knockoutElapsed === undefined ? count - 1 : Math.min(count - 1, Math.floor((knockoutElapsed * (sprite.clip.fps ?? 12)) / 1000));
    } else if (motion === 'blue-hover' && sprite.motion === motion) index = blueHoverFrame(player.pose);
    else if (motion === 'hurt') index = frameInPhase(42 - player.invulnerable, 24, count);
    else if (motion === 'jump') {
      const justLaunched = this.airborneSince !== null && frame - this.airborneSince < 3;
      index = justLaunched ? 0 : frameInPhase(player.vy + 15, 30, count);
    } else if (player.pose !== null && sprite.motion !== 'idle') index = castFrame(player.pose, count, sprite.clip.phases);
    else if (sprite.motion === 'run' || sprite.motion === 'walk') {
      const stride = sprite.motion === 'run' ? 128 : state.config.heroId === 'gojo' ? 176 : 92;
      index = Math.floor(((this.distance % stride) * count) / stride);
    } else index = Math.floor((frame * (sprite.clip.fps ?? 12)) / 60) % count;

    const frameData = sprite.clip.frames[index];
    if (frameData === undefined) return false;
    const scale = worldScale * (loaded.pack.manifest.scale ?? 1);
    context.save();
    context.translate(player.x, player.y);
    context.scale(player.facing, 1);
    if (!reducedMotion && (motion === 'run' || motion === 'walk')) {
      const speedFrac = Math.min(1, Math.abs(player.vx) / 4.8);
      context.rotate(speedFrac * (motion === 'run' ? 0.055 : 0.028));
      context.translate(0, -Math.abs(Math.sin((this.distance / 28) * Math.PI)) * 2.4 * speedFrac);
    } else if (!reducedMotion && player.pose?.action === 'attack') {
      const active = player.pose.frame > player.pose.startup && player.pose.frame <= player.pose.startup + player.pose.active;
      if (active) context.rotate(0.05 + ((player.pose.combo ?? 1) - 1) * 0.025);
    }
    if (motion === 'idle' && count === 1 && !reducedMotion) {
      // Scale around the feet to keep the standing pose planted.
      context.scale(1, 1 + Math.sin(frame * ((2 * Math.PI) / 210)) * 0.004);
    }
    if (sprite.motion !== motion) {
      if (motion === 'hurt') context.rotate(-0.14);
      if (motion === 'down') context.rotate(-Math.PI * 0.46);
    }
    context.drawImage(
      sprite.image,
      frameData.x,
      frameData.y,
      frameData.w,
      frameData.h,
      -frameData.anchorX * scale,
      -frameData.anchorY * scale,
      frameData.w * scale,
      frameData.h * scale,
    );
    context.restore();
    return true;
  }
}
