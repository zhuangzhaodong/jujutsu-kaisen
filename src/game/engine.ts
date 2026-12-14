import { purpleOrbScale } from './hollow-purple-crackle';
import { CURSES, HEROES, STAGES } from './data';
import { RAINBOW_DRAGON_LAUNCH_FRAC, RAINBOW_DRAGON_LIFE } from './geto-summons-art';
import {
  BOSS_SECOND_PHASE_DELAY,
  BOSS_SECOND_PHASE_HP,
  bossOpeningReach,
  bossSignatureNames,
  bossStrikePlan,
  DUEL_BOSS_HP_SCALE,
  isBossTechniqueSource,
} from './boss-techniques';
import { pickBossTaunt } from './boss-taunts';
import { ENEMY_FLOOR, ENEMY_LEFT, ENEMY_RIGHT, knockdownPath, knockdownPose, knockdownPosition, type KnockdownPath } from './enemy-knockdown';
import { PLAYER_CINEMATICS } from './ultimate-cues';
import { createEndlessRandom, endlessEncounter, endlessSkillCooldown, endlessSkillCost, offersUpgrade, rollUpgrades, UPGRADES } from './endless';
import type { EndlessCheckpoint } from './endless-checkpoint';
import {
  GOJO_DOMAIN_ACTIVE_FRAMES,
  GOJO_DOMAIN_BLITZ_END,
  GOJO_DOMAIN_BLITZ_START,
  GOJO_DOMAIN_IMPACT_START,
  GOJO_DOMAIN_SLASH_FRAMES,
  GOJO_DOMAIN_VISUAL_FRAMES,
  gojoDomainContains,
  gojoDomainSize,
  gojoDomainTouches,
} from './gojo-domain-field';
import { GOJO_PURPLE_BURST_FRAME, GOJO_PURPLE_CONTACT_FRAMES, hollowPurpleChargeCues } from './hollow-purple-timing';
import { GOJO_BLUE_CHARGE, GOJO_BLUE_GATHER, GOJO_BLUE_HOLD, GOJO_BLUE_LAND, isLimitlessSkill, LIMITLESS_RELEASE_PALMS } from './limitless-origin';
import { GOJO_BLUE_ORB_LINGER, UNLIMITED_PURPLE_FUSION_FRAMES, UNLIMITED_PURPLE_TOTAL_FRAMES } from './unlimited-purple-vfx';
import {
  SKILL_ACTIONS,
  type Action,
  type BattleHit,
  type BattleSoundEvent,
  type BattleState,
  type BossId,
  type Box,
  type DomainSlash,
  type Effect,
  type Enemy,
  type EnemyKind,
  type Facing,
  type Hazard,
  type HeroId,
  type Input,
  type Player,
  type Pose,
  type RunConfig,
  type Skill,
  type SkillAction,
  type SummonAttackStyle,
  type SummonKind,
  type SummonMotion,
  type UpgradeId,
} from './types';

const FLOOR = ENEMY_FLOOR;
const LEFT = ENEMY_LEFT;
const RIGHT = 1720;
const GATE = 1645;
const VIEW = 960;
const MAX_CE = 100;
const DUEL_MAX_CE = 200;
const PASSIVE_CE_PER_TICK = 0.03;
const DUEL_PASSIVE_CE_PER_TICK = 0.18;
const TECHNIQUE_DAMAGE_SCALE = 0.72;
const PLAYER_WIDTH = 44;
const PLAYER_HEIGHT = 100;
const KB_FRICTION = 0.74;
const SUMMON_VANISH_FRAMES = 18;
const ENTRANCE_DURATION_FRAMES = 102;
const NORMAL_STREAK_WINDOW = 68;
/** Character-specific normal-attack on-hit flash tints. */
const NORMAL_HIT_TINT: Record<RunConfig['heroId'], string> = { gojo: '#8aeaff', megumi: '#dce6e4', geto: '#ff525e', yuta: '#fff6fb' };
const SUPER_ARMOR_SKILLS = new Set(['megumi-domain', 'megumi-combination', 'geto-uzumaki', 'yuta-domain', 'yuta-speech', 'gojo-unlimited-purple']);
const CINEMATIC_WAIT_SKILLS = new Set(['megumi-combination', 'geto-uzumaki', 'yuta-domain', 'gojo-unlimited-purple']);
const GOJO_BLUE_LIFE = 52;
const GOJO_BLUE_WAVE_FRAMES = 7;
const GOJO_RED_WAVE_SPEED = 58;
const GOJO_RED_HOMING_SPEED = 32;
const GOJO_RED_CONTACT_FRAMES = 28;
const GOJO_RED_PULSE_INTERVAL = 14;
const GOJO_PURPLE_WAVE_SPEED = 17;
const GOJO_PURPLE_PULSE_INTERVAL = 10;
const GOJO_PURPLE_SCAR_FADE = 40;
const COMBO = [
  { startup: 4, active: 4, recovery: 10, multiplier: 1, energyGain: 5 },
  { startup: 5, active: 5, recovery: 11, multiplier: 1.24, energyGain: 6 },
  { startup: 7, active: 6, recovery: 15, multiplier: 1.72, energyGain: 9 },
] as const;
const YUTA_COMBO = [
  { startup: 4, active: 4, recovery: 9, multiplier: 0.96, energyGain: 5 },
  { startup: 4, active: 5, recovery: 10, multiplier: 1.12, energyGain: 6 },
  { startup: 5, active: 5, recovery: 10, multiplier: 1.24, energyGain: 6 },
  { startup: 6, active: 6, recovery: 12, multiplier: 1.42, energyGain: 7 },
  { startup: 7, active: 6, recovery: 15, multiplier: 1.76, energyGain: 9 },
] as const;

type Attack = Exclude<Action, 'jump'>;
type HeroCast = { action: Attack; expires: number };
type EnemyUnit = Enemy & {
  stun: number;
  delay: number;
  sequence: number;
  move: Strike | null;
  launch: { speed: number; bounced: boolean } | null;
  kbVx: number;
  evadeCooldown: number;
  dashCooldown: number;
  dashTimer: number;
  dashVx: number;
  normalStreak: number;
  normalStreakUntil: number;
  knockdownPath?: KnockdownPath;
  windDamage?: { damage: number; direction: Facing; color: string; next: number; remaining: number };
};
type Strike = {
  elapsed: number;
  warning: number;
  active: number;
  recovery: number;
  zones: StrikeZone[];
  damage: number;
  technique?: number;
  cast?: () => void;
  trail?: number;
  damageScale?: number;
  isMelee?: true;
};
type StrikeZone = Hazard & { offset: number; length: number; didHit: boolean };
type EnemyBolt = {
  id: number;
  x: number;
  y: number;
  speed: number;
  life: number;
  damage: number;
  color: string;
  width: number;
  source: EnemyKind;
  attack: number;
};
type Visual = Effect & { age: number; life: number; contact?: { age: number; duration: number } };
type FollowThrough = {
  frame: number;
  area: Box;
  skill: Skill;
  amount: number;
  push: number;
  stun: number;
  facing: Facing;
  power?: 'medium' | 'heavy';
  knockdown?: true;
};
type DragonWave = {
  visual: Visual;
  originX: number;
  facing: Facing;
  span: number;
  damage: number;
  launched: boolean;
  prevX: number;
  roarHitIds: Set<number>;
  hitIds: Set<number>;
};
type SwordRain = {
  visual: Visual;
  area: Box;
  facing: Facing;
  damage: number;
  color: string;
  stage: number;
};
type YutaTempest = {
  visual: Visual;
  originX: number;
  endX: number;
  facing: Facing;
  damage: number;
  color: string;
  shredHits: Map<number, number>;
  detonated: boolean;
};
type Field = {
  x: number;
  y: number;
  radius: number;
  life: number;
  age: number;
  damage: number;
  color: string;
  facing: Facing;
  skillId: string;
} & (
  | { kind: 'pull' | 'swarm' }
  | { kind: 'domain'; pulses: Map<number, number>; visual: Visual; originX: number; originFacing: Facing; slashIndex: number; slashes: DomainSlash[] }
);
type BlueWave = { visual: Visual; field: Field };
type ActiveBlueOrb = { x: number; y: number; visual: Visual };
type RedWave = {
  visual: Visual;
  damage: number;
  endX: number;
  hitIds: Set<number>;
  targetBlue?: { x: number; y: number; minFrames: number };
};
type UnlimitedPurple = { x: number; y: number; facing: Facing; visual: Visual; damage: number; age: number };
type PurpleContact = { target: EnemyUnit | undefined; x: number; y: number; pushTo: number; age: number };
type PurpleWave = {
  visual: Visual;
  damage: number;
  endX: number;
  plowHits: Map<number, number>;
  plowTicks?: number;
  contact?: PurpleContact;
  missAge?: number;
};
type HitDetails = Pick<BattleHit, 'power' | 'source' | 'direction' | 'skillId'> & {
  penetrate?: boolean;
  launch?: { speed: number; lift: number };
  rupture?: true;
  periodic?: true;
  crit?: true;
  ultimate?: true;
  unblockable?: true;
};
type Companion = {
  id: number;
  kind: SummonKind;
  x: number;
  y: number;
  facing: Facing;
  age: number;
  life: number;
  damage: number;
  color: string;
  range: number;
  interval: number;
  skillId: Skill['id'];
  moving: boolean;
  attackStyle: SummonAttackStyle;
  cooldown: number;
  strikeAge: number;
  strikesDone: number;
  maxStrikes: number;
  vanishAge?: number;
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function toward(value: number, target: number, step: number): number {
  return value + clamp(target - value, -step, step);
}

function smoothStep(value: number): number {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

function intersects(a: Box, b: Box): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function facingOf(x: number): Facing {
  return x < 0 ? -1 : 1;
}

function front(x: number, feet: number, facing: Facing, range: number, height = 104): Box {
  return { x: facing === 1 ? x : x - range, y: feet - height, w: range, h: height + 10 };
}

function around(x: number, y: number, radius: number, h: number): Box {
  return { x: x - radius, y, w: radius * 2, h };
}

function enemyBox(enemy: Enemy): Box {
  const stats = CURSES[enemy.kind];
  const w = stats.width * 1.15;
  const h = stats.height * 1.15;
  return { x: enemy.x - w / 2, y: enemy.y - h, w, h };
}

const summonMotion: Record<SummonKind, { life: number; interval: number; maxStrikes: number }> = {
  dogs: { life: 295, interval: 40, maxStrikes: 6 },
  'dogs-white': { life: 275, interval: 34, maxStrikes: 7 },
  nue: { life: 285, interval: 42, maxStrikes: 6 },
  serpent: { life: 72, interval: 36, maxStrikes: 2 },
  toad: { life: 95, interval: 30, maxStrikes: 3 },
  elephant: { life: 100, interval: 28, maxStrikes: 3 },
  rabbits: { life: 130, interval: 22, maxStrikes: 5 },
  mahoraga: { life: 140, interval: 30, maxStrikes: 4 },
  spirit: { life: 195, interval: 32, maxStrikes: 5 },
  rika: { life: 275, interval: 38, maxStrikes: 5 },
};

function summonTiming(kind: SummonKind): { warn: number; strike: number; total: number } {
  if (kind === 'rika') {
    return { warn: 14, strike: 24, total: 36 };
  }
  if (kind === 'dogs' || kind === 'dogs-white' || kind === 'nue') {
    return { warn: 11, strike: 16, total: 25 };
  }
  return { warn: 6, strike: 8, total: 12 };
}

function nextAttackStyle(kind: SummonKind, prev: SummonAttackStyle, seed: number): SummonAttackStyle {
  const count = kind === 'dogs' || kind === 'dogs-white' ? 4 : 3;
  const options: SummonAttackStyle[] = [];
  for (let i = 0; i < count; i++) {
    if (i !== prev) options.push(i as SummonAttackStyle);
  }
  const roll = Math.abs(Math.floor(Math.sin(seed * 91.37 + Math.random() * 100) * 1000)) % options.length;
  return options[roll] ?? 0;
}

function companionMotion(ally: Companion): SummonMotion {
  if (ally.vanishAge !== undefined) return 'idle';
  const timing = summonTiming(ally.kind);
  if (ally.strikeAge > 0) {
    if (ally.strikeAge <= timing.strike) return 'strike';
    if (ally.strikeAge <= timing.total) return 'recover';
  }
  if (ally.cooldown > 0 && ally.cooldown <= timing.warn) return 'warn';
  return ally.moving || ally.kind === 'nue' ? 'walk' : 'idle';
}

export class Battle {
  readonly state: BattleState;
  private readonly hero: (typeof HEROES)[RunConfig['heroId']];
  private readonly stage: (typeof STAGES)[RunConfig['stageId']];
  private readonly endlessRandom: ReturnType<typeof createEndlessRandom> | undefined;
  private readonly onCheckpoint: ((checkpoint: EndlessCheckpoint | null) => void) | undefined;
  private endlessHealthScale = 1;
  private endlessDamageScale = 1;
  private endlessRewardAt = 0;
  private cinematicUntil = 0;
  private units: EnemyUnit[] = [];
  private knockedOut: { actor: EnemyUnit; start: number }[] = [];
  private projectiles: EnemyBolt[] = [];
  private visuals: Visual[] = [];
  private followThroughs: FollowThrough[] = [];
  private fields: Field[] = [];
  private companions: Companion[] = [];
  private cast: HeroCast | null = null;
  private attackHits = new Set<number>();
  private combo = 0;
  private comboUntil = 0;
  private jumpBuffer = 0;
  private coyote = 5;
  private stun = 0;
  private buffUntil = 0;
  private noticeUntil = 0;
  private mobWave = 0;
  private spawnIn = 12;
  private pendingGate = 0;
  private nextId = 1;
  private holdFrames = 0;
  private hitSequence = 0;
  private readonly hits: BattleHit[] = [];
  private readonly cues: BattleSoundEvent[] = [];
  private entranceQueue: { side: 'hero' | 'boss'; actorId: HeroId | BossId }[] = [];
  private entranceNextId = 1;
  private tauntNextId = 1;
  private dashFrames = 0;
  private dashSpeed = 0;
  private blueLinkUntil = 0;
  private blueWave: BlueWave | undefined;
  private activeBlueOrb: ActiveBlueOrb | undefined;
  private redWave: RedWave | undefined;
  private purpleWave: PurpleWave | undefined;
  private unlimitedPurple: UnlimitedPurple | undefined;
  private dragonWave: DragonWave | undefined;
  private swordRain: SwordRain | undefined;
  private yutaTempest: YutaTempest | undefined;

  constructor(
    config: RunConfig,
    { checkpoint, onCheckpoint }: { checkpoint?: EndlessCheckpoint; onCheckpoint?: (checkpoint: EndlessCheckpoint | null) => void } = {},
  ) {
    this.hero = HEROES[config.heroId];
    this.stage = STAGES[config.stageId];
    const endless = config.mode === 'endless';
    const duel = config.mode === 'duel';
    const duelBoss = duel ? (config.duelBoss ?? this.stage.boss) : undefined;
    const saved = endless ? checkpoint : undefined;
    const x = saved === undefined ? (endless ? 800 : duel ? 320 : 110) : clamp(saved.x, LEFT, GATE - 45);
    const maxHp = duel ? Math.round(this.hero.hp * 1.25) : this.hero.hp;
    const maxEnergy = duel ? DUEL_MAX_CE : MAX_CE;
    this.endlessRandom = endless ? createEndlessRandom(saved?.randomState ?? config.seed) : undefined;
    this.onCheckpoint = endless ? onCheckpoint : undefined;
    this.state = {
      config,
      frame: saved?.frame ?? 0,
      phase: 'fight',
      room: duel ? 1 : 0,
      wavesRemaining: endless ? 1 : duel ? 0 : this.stage.waves.length,
      player: {
        x,
        y: FLOOR,
        facing: saved?.facing ?? 1,
        hp: saved?.hp ?? maxHp,
        maxHp,
        vx: 0,
        vy: 0,
        energy: saved?.energy ?? (duel ? maxEnergy : 70),
        maxEnergy,
        grounded: true,
        guard: 0,
        invulnerable: 0,
        cooldowns: saved?.cooldowns ?? [0, 0, 0, 0],
        pose: null,
      },
      enemies: [],
      hazards: [],
      effects: [],
      hits: this.hits,
      platforms: duel ? [] : this.stage.platforms,
      cameraX: clamp(x - 430, 0, RIGHT + 38 - VIEW),
      gateX: GATE,
      notice: duel && duelBoss !== undefined ? `挑战模式 · ${this.hero.name} VS ${CURSES[duelBoss].name}` : '消灭本区咒灵，解除右侧结界。',
    };
    this.noticeUntil = 148;
    // Queue character entrance introduction on every battle start.
    this.queueEntrance('hero', config.heroId);
    if (duel && duelBoss !== undefined) {
      this.spawnIn = 0;
      this.mobWave = 1;
      this.spawn(duelBoss, 760);
      const bossUnit = this.units[0];
      if (bossUnit !== undefined) bossUnit.delay = 54;
      this.state.enemies = this.units;
      this.queueEntrance('boss', duelBoss);
    } else if (endless) {
      const wave = saved?.wave ?? 1;
      const choices = saved?.choices ?? [];
      this.state.endless = {
        wave,
        cleared: choices.length > 0 ? wave : wave - 1,
        kills: saved?.kills ?? 0,
        score: saved?.score ?? 0,
        boss: null,
        choices,
        upgrades: { ...saved?.upgrades },
      };
      if (choices.length > 0) {
        this.spawnIn = 0;
        this.state.wavesRemaining = 0;
        this.show('试炼清场 · 选择一项强化', 1);
      } else {
        this.prepareEndlessWave(wave);
      }
    }
  }

  chooseUpgrade(id: UpgradeId): boolean {
    const { endless, phase } = this.state;
    if (phase !== 'fight' || endless === undefined || !endless.choices.includes(id)) return false;
    const rank = this.upgradeRank(id);
    if (rank >= UPGRADES[id].maxRank) return false;
    endless.upgrades = { ...endless.upgrades, [id]: rank + 1 };
    this.nextEndlessWave();
    return true;
  }

  get soundEvents(): readonly BattleSoundEvent[] {
    return this.cues;
  }

  step(input: Input): void {
    const state = this.state;
    this.hits.length = 0;
    this.cues.length = 0;
    if (state.phase === 'won' || state.phase === 'lost' || (state.endless?.choices.length ?? 0) > 0) return;
    const player = state.player;
    state.frame++;
    this.tickEntrance();
    this.tickKnockedOut();
    const accelerated = this.fields.some(
      (field) => field.kind === 'domain' && gojoDomainContains(gojoDomainSize(field.radius, field.age), player.x - field.x, player.y - 60 - field.y),
    );
    player.cooldowns = player.cooldowns.map((time, slot) => {
      const id = state.config.loadout[slot]?.id;
      return Math.max(0, time - (accelerated && (id === 'gojo-blue' || id === 'gojo-red') ? 2 : 1));
    });
    player.invulnerable = Math.max(0, player.invulnerable - 1);
    player.guard = Math.max(0, player.guard - 1);
    this.stun = Math.max(0, this.stun - 1);
    this.jumpBuffer = Math.max(0, this.jumpBuffer - 1);
    if (input.actions.includes('jump')) this.jumpBuffer = 7;
    this.bufferAttack(input);
    this.tickVisuals();
    if (state.frame >= this.noticeUntil) state.notice = '';
    this.movePlayer(input);
    this.tickPlayerPose();
    this.tickTechniqueWaves();
    this.tickFollowThroughs();
    this.tickFields();
    this.tickCompanions();

    if (state.phase === 'gate') {
      if (player.x >= GATE - 25) this.passGate();
    } else {
      this.updateFight();
    }
    this.publishEffects();
    this.publishKnockedOut();
    state.enemies = this.units;
    if (state.bossCue !== undefined && !state.enemies.some((enemy) => enemy.id === state.bossCue?.enemyId && (enemy.pose === 'warn' || enemy.pose === 'hit'))) {
      delete state.bossCue;
    }
    if (
      state.bossTaunt !== undefined &&
      (state.frame - state.bossTaunt.frame > state.bossTaunt.duration || !state.enemies.some((enemy) => enemy.id === state.bossTaunt?.enemyId && enemy.hp > 0))
    ) {
      delete state.bossTaunt;
    }
    const domainBlitz = this.fields.find((field) => field.kind === 'domain' && field.age >= GOJO_DOMAIN_BLITZ_START && field.age < GOJO_DOMAIN_BLITZ_END);
    const focusX = domainBlitz?.kind === 'domain' ? domainBlitz.originX : player.x;
    const targetCamera = clamp(focusX - 430, 0, RIGHT + 38 - VIEW);
    state.cameraX += (targetCamera - state.cameraX) * 0.13;
  }

  private bufferAttack(input: Input): void {
    const frame = this.state.frame;
    const player = this.state.player;
    this.holdFrames = input.attackHeld ? this.holdFrames + 1 : 0;
    let action: Attack | undefined;
    for (const candidate of input.actions) {
      if (candidate === 'jump') continue;
      if (action === undefined || candidate !== 'attack') action = candidate;
    }
    if (action !== undefined) {
      this.cast = { action, expires: frame + (this.hero.id === 'gojo' ? 34 : 14) };
    } else if (this.holdFrames >= 15 && this.cast === null && player.pose === null) {
      this.cast = { action: 'attack', expires: frame + 1 };
    }
    if (this.cast !== null && this.cast.expires < frame) this.cast = null;
  }

  private movePlayer(input: Input): void {
    const { player } = this.state;
    const axis = clamp(input.axis, -1, 1);
    if (
      player.pose?.skill?.id === 'gojo-domain' &&
      player.pose.frame > player.pose.startup &&
      player.pose.frame <= player.pose.startup + GOJO_DOMAIN_IMPACT_START
    ) {
      player.vx = 0;
      player.vy = 0;
      return;
    }
    if (this.stun === 0 && this.cast !== null && (player.pose === null || this.canCancel(player.pose, this.cast.action))) {
      const action = this.cast.action;
      this.cast = null;
      const oldFacing = player.facing;
      if (Math.abs(axis) > 0.08) player.facing = facingOf(axis);
      if (!this.beginAttack(action)) player.facing = oldFacing;
    }
    if (this.jumpBuffer > 0 && this.stun === 0 && (player.grounded || this.coyote > 0) && (player.pose === null || this.canCancel(player.pose))) {
      player.pose = null;
      delete player.movement;
      player.vy = -14.8;
      player.grounded = false;
      this.coyote = 0;
      this.jumpBuffer = 0;
    }
    if (player.movement?.kind === 'flyby') {
      this.advanceBlueFlyby(player, player.movement);
      return;
    }
    if (player.movement?.kind === 'blue-hover') {
      this.advanceBlueHover(player, player.movement);
      return;
    }
    if (player.movement?.kind === 'blue-land') {
      this.advanceBlueLand(player, player.movement);
      return;
    }
    if (!input.jumpHeld && player.vy < -6) player.vy = -6;
    const restricted = this.stun > 0 || (player.pose !== null && (player.grounded || player.pose.skill?.id === 'gojo-blue'));
    const target = ((restricted ? 0 : axis) * this.hero.speed * 1.08) / 60;
    const turning = player.grounded && target !== 0 && player.vx * target < 0;
    const accel = turning ? 3.8 : player.grounded ? 2.4 : 1.08;
    player.vx = player.movement === undefined ? toward(player.vx, target, accel) : this.advanceTechniqueMovement(player);
    if (Math.abs(axis) > 0.08 && player.pose === null && this.stun === 0) player.facing = facingOf(axis);
    const edge = this.state.phase === 'gate' ? RIGHT : GATE - 48;
    const dash = this.dashFrames > 0 ? this.dashSpeed : 0;
    this.dashFrames = Math.max(0, this.dashFrames - 1);
    player.x = clamp(player.x + player.vx + dash, LEFT, edge);
    const priorY = player.y;
    const wasGrounded = player.grounded;
    const landing = this.landingHeight(player.x, priorY);
    const nextY = priorY + player.vy;
    player.grounded = player.vy >= 0 && nextY >= landing;
    if (player.grounded) {
      if (!wasGrounded && player.vy >= 5) this.cues.push({ kind: 'landing' });
      player.y = landing;
      player.vy = 0;
      this.coyote = 5;
    } else {
      player.y = nextY;
      player.vy = Math.min(14.2, player.vy + 0.79);
      this.coyote = wasGrounded ? 5 : Math.max(0, this.coyote - 1);
    }
  }

  private landingHeight(x: number, priorY: number): number {
    let landing = FLOOR;
    for (const platform of this.state.platforms) {
      if (x + 12 > platform.x && x - 12 < platform.x + platform.w && priorY <= platform.y) landing = Math.min(landing, platform.y);
    }
    return landing;
  }

  private comboMoves(): readonly {
    readonly startup: number;
    readonly active: number;
    readonly recovery: number;
    readonly multiplier: number;
    readonly energyGain: number;
  }[] {
    return this.hero.id === 'yuta' ? YUTA_COMBO : COMBO;
  }

  private canCancel(pose: Pose, next?: Attack): boolean {
    const activeEnd = pose.startup + pose.active;
    const remaining = activeEnd + pose.recovery - pose.frame;
    const nextSlot = this.state.config.loadout.find((_, slot) => SKILL_ACTIONS[slot] === next);
    const lastCombo = this.comboMoves().length - 1;
    if (this.hero.id === 'gojo') {
      if (pose.skill?.id === 'gojo-blue' && pose.frame <= activeEnd + GOJO_BLUE_LAND) return false;
      if (pose.frame >= activeEnd && pose.action === 'attack' && this.combo === lastCombo && (nextSlot?.id === 'gojo-blue' || nextSlot?.id === 'gojo-red'))
        return true;
    }
    if (pose.skill !== undefined && next !== 'attack') return pose.frame >= activeEnd;
    // Allow snappy normal-to-normal combo chaining once active frames finish, and instant normal-to-skill cancel on hit or late recovery!
    if (pose.action === 'attack' && next === 'attack') {
      return pose.frame >= activeEnd + (this.combo === lastCombo ? 6 : 2);
    }
    return pose.action === 'attack' && next !== 'attack' && (this.attackHits.size > 0 || remaining <= 9) && pose.frame >= activeEnd;
  }

  private advanceTechniqueMovement(player: Player): number {
    const movement = player.movement;
    if (movement === undefined) return 0;
    const fraction = movement.frame / movement.duration;
    movement.frame++;
    if (movement.frame >= movement.duration) delete player.movement;
    if (movement.kind === 'backhop') return -player.facing * (5.6 - 3.7 * fraction);
    if (movement.kind === 'step') return player.facing * movement.drive * (1 - fraction);
    return 0;
  }

  private advanceBlueFlyby(player: Player, movement: Extract<NonNullable<Player['movement']>, { kind: 'flyby' }>): void {
    const pose = player.pose;
    if (pose === null) return;
    const target = this.units.find((unit) => unit.id === pose.targetId && unit.hp > 0);
    const { fromX, toX, fromY, toY, duration } = movement;
    const age = ++movement.frame;
    const phase = age / duration;
    // Snappy instantaneous space-compression warp (瞬移绕背) — holds 2f compression, snaps across by frame 8.
    const snap = smoothStep(clamp((phase - 0.14) / 0.72, 0, 1));
    const x = fromX + (toX - fromX) * snap;
    const arcLift = Math.sin(snap * Math.PI) * 28;
    const y = fromY + (toY - fromY) * snap - arcLift;
    player.vx = x - player.x;
    player.vy = y - player.y;
    player.x = x;
    player.y = y;
    player.grounded = false;
    this.coyote = 0;
    if (age < duration) return;
    this.beginBlueHover(pose, target, toY, 1);
  }

  private advanceBlueHover(player: Player, movement: Extract<NonNullable<Player['movement']>, { kind: 'blue-hover' }>): void {
    const rise = smoothStep(++movement.frame / 7);
    const y = movement.fromY + (movement.toY - movement.fromY) * rise;
    player.vx = 0;
    player.vy = y - player.y;
    player.y = y;
    player.grounded = false;
    this.coyote = 0;
  }

  private advanceBlueLand(player: Player, movement: Extract<NonNullable<Player['movement']>, { kind: 'blue-land' }>): void {
    const phase = ++movement.frame / movement.duration;
    const drift = 1 - (1 - phase) ** 1.7;
    const x = movement.fromX + (movement.toX - movement.fromX) * drift;
    const y = movement.fromY + (movement.toY - movement.fromY) * phase ** 1.46;
    player.vx = x - player.x;
    player.vy = y - player.y;
    player.x = x;
    player.y = y;
    player.grounded = phase >= 1;
    if (!player.grounded) return;
    player.vx = 0;
    player.vy = 0;
    this.coyote = 5;
    this.cues.push({ kind: 'technique', cue: 'blue-land' });
    delete player.movement;
  }

  private beginAttack(action: Attack): boolean {
    const { player, frame } = this.state;
    if (action === 'attack') {
      const moves = this.comboMoves();
      this.combo = frame <= this.comboUntil ? (this.combo + 1) % moves.length : 0;
      this.comboUntil = frame + 56;
      const move = moves[this.combo] ?? COMBO[0];
      const pose: Pose = {
        action,
        combo: this.combo + 1,
        frame: 0,
        startup: move.startup,
        active: move.active,
        recovery: move.recovery,
      };
      player.pose = pose;
      delete player.movement;
      this.attackHits.clear();
      return true;
    }
    const index = SKILL_ACTIONS.indexOf(action);
    const skill = this.state.config.loadout[index];
    if (skill === undefined) return false;
    if ((player.cooldowns[index] ?? 0) > 0) return false;
    if (skill.grounded === true && !player.grounded) {
      this.show('着地后可以展开此术式。', 65);
      return false;
    }
    const cost = this.skillCost(skill);
    if (player.energy < cost) {
      this.show('咒力不足，普攻命中可回充。', 85);
      return false;
    }
    player.energy -= cost;
    player.cooldowns = player.cooldowns.map((left, slot) => (slot === index ? this.skillCooldown(skill) : left));
    this.startTechnique(action, skill);
    return true;
  }

  private liveBlueOrbTarget(): { x: number; y: number } | undefined {
    const orb = this.activeBlueOrb;
    if (orb !== undefined && orb.visual.age < orb.visual.life) return { x: orb.x, y: orb.y };
    const blueField = this.fields.find((field) => field.kind === 'pull' && field.skillId === 'gojo-blue' && field.age < field.life);
    if (blueField !== undefined) {
      return { x: blueField.x, y: clamp(blueField.y - 148, 128, FLOOR - 132) };
    }
    return undefined;
  }

  private startTechnique(action: SkillAction, skill: Skill): void {
    const { player, frame } = this.state;
    const blueTarget = skill.id === 'gojo-red' ? this.liveBlueOrbTarget() : undefined;
    const amplified = skill.id === 'gojo-red' && (blueTarget !== undefined || (this.blueLinkUntil > 0 && frame <= this.blueLinkUntil));
    if (this.hero.id === 'gojo' && skill.id !== 'gojo-blue' && skill.id !== 'gojo-red') this.blueLinkUntil = 0;
    const startup = amplified ? Math.min(skill.startup, 32) : skill.startup;
    if (amplified && blueTarget !== undefined) {
      if (Math.abs(blueTarget.x - player.x) > 12) player.facing = facingOf(blueTarget.x - player.x);
      if (this.activeBlueOrb !== undefined) {
        this.activeBlueOrb.visual.life = Math.max(this.activeBlueOrb.visual.life, this.activeBlueOrb.visual.age + startup + 54);
        this.activeBlueOrb.visual.enhanced = true;
      }
    }
    player.pose = {
      action,
      frame: 0,
      startup,
      active: skill.active,
      recovery: skill.recovery,
      skill,
      ...(amplified ? { amplified: true } : {}),
    };
    this.cues.push({ kind: 'cast', pose: player.pose });
    this.attackHits.clear();
    delete player.movement;
    if (skill.id === 'gojo-blue') {
      player.vx = 0;
      player.pose.recovery = Math.max(skill.recovery, GOJO_BLUE_LAND + 4);
      player.movement = { kind: 'crouch', frame: 0, duration: GOJO_BLUE_CHARGE + 1 };
      this.cues.push({ kind: 'technique', cue: 'blue-gather' });
    }
  }

  private blueTarget(): EnemyUnit | undefined {
    const { player } = this.state;
    let best: EnemyUnit | undefined;
    let score = -Infinity;
    for (const target of this.units) {
      if (target.hp <= 0) continue;
      const offset = (target.x - player.x) * player.facing;
      const priority = Math.abs(offset) + (offset >= 0 ? RIGHT : 0);
      if (priority <= score) continue;
      best = target;
      score = priority;
    }
    return best;
  }

  private launchBlueFlyby(pose: Pose, target = this.blueTarget()): boolean {
    const { player, phase } = this.state;
    const edge = phase === 'gate' ? RIGHT : GATE - 48;
    const direction = target === undefined ? player.facing : facingOf(target.x === player.x ? player.facing : target.x - player.x);
    const toX =
      target === undefined ? clamp(player.x + direction * 125, LEFT, edge) : clamp(target.x + direction * (CURSES[target.kind].width / 2 + 54), LEFT, edge);
    const duration = target === undefined ? 8 : 10;
    const approachX = (player.x + toX) * 0.5;
    const toY = this.landingHeight(toX, player.y) - 34;
    pose.startup = pose.frame + duration + GOJO_BLUE_GATHER;
    if (target !== undefined) pose.targetId = target.id;
    else delete pose.targetId;
    player.facing = direction;
    player.movement = { kind: 'flyby', frame: 0, duration, approachX, approachFrames: 3, fromX: player.x, toX, fromY: player.y, toY };
    this.cues.push({ kind: 'technique', cue: 'blue-flight' });
    return true;
  }

  private beginBlueHover(pose: Pose, target: EnemyUnit | undefined, height: number, untilPoseTick = 0): void {
    const { player } = this.state;
    if (target !== undefined) {
      const { facing } = player;
      // A target at the extreme wall may have less than ten pixels of space on its far side.
      if ((player.x - target.x) * facing < 10) target.x = clamp(player.x - facing * 12, LEFT, GATE - 12);
      player.facing = facingOf(target.x - player.x);
      pose.targetId = target.id;
    } else {
      delete pose.targetId;
    }
    pose.startup = pose.frame + GOJO_BLUE_GATHER + untilPoseTick;
    player.movement = { kind: 'blue-hover', frame: 0, duration: GOJO_BLUE_GATHER + pose.active + 1, fromY: player.y, toY: height };
    player.grounded = false;
    player.vx = 0;
    player.vy = 0;
    this.coyote = 0;
  }

  private beginBlueLand(player: Player): void {
    const toX = clamp(player.x - player.facing * 42, LEFT, this.state.phase === 'gate' ? RIGHT : GATE - 48);
    const toY = this.landingHeight(toX, player.y);
    player.movement = { kind: 'blue-land', frame: 0, duration: GOJO_BLUE_LAND, fromX: player.x, toX, fromY: player.y, toY };
  }

  private tickPlayerPose(): void {
    const { player } = this.state;
    const pose = player.pose;
    const passiveCe = this.state.config.mode === 'duel' ? DUEL_PASSIVE_CE_PER_TICK : PASSIVE_CE_PER_TICK;
    if (pose === null) {
      player.energy = Math.min(player.maxEnergy, player.energy + passiveCe);
      return;
    }
    pose.frame++;
    if (pose.skill?.id === 'gojo-blue') {
      if (pose.frame === GOJO_BLUE_CHARGE) this.launchBlueFlyby(pose);
      if (pose.frame === pose.startup + pose.active + 1) {
        this.beginBlueLand(player);
      }
    }
    if (pose.skill?.id === 'gojo-purple' && pose.frame <= pose.startup) {
      const { blue, red, fusion } = hollowPurpleChargeCues(pose.startup);
      if (pose.frame === blue) this.cues.push({ kind: 'technique', cue: 'purple-blue' });
      if (pose.frame === red) this.cues.push({ kind: 'technique', cue: 'purple-red' });
      if (pose.frame === fusion) {
        this.cues.push({ kind: 'technique', cue: 'purple-fusion' });
        if (pose.linked !== true) this.cues.push({ kind: 'voice', pose });
      }
    }
    if (pose.skill?.id === 'gojo-domain' && pose.frame === 5) this.cues.push({ kind: 'voice', pose });
    if (pose.frame > pose.startup + pose.active) player.energy = Math.min(player.maxEnergy, player.energy + passiveCe);
    if (pose.frame > pose.startup && pose.frame <= pose.startup + pose.active) {
      if (pose.frame === pose.startup + 1) {
        this.stepIntoRelease(pose);
        this.cues.push({ kind: 'release', pose });
      }
      if (pose.skill === undefined) this.hitNormal();
      else if (pose.frame === pose.startup + 1) {
        const cinematic = PLAYER_CINEMATICS[pose.skill.id];
        if (cinematic !== undefined) this.cinematicUntil = Math.max(this.cinematicUntil, this.state.frame + cinematic.duration);
        this.releaseSkill(pose.skill);
      }
    }
    if (pose.frame >= pose.startup + pose.active + pose.recovery) {
      player.pose = null;
      delete player.movement;
    }
  }

  private stepIntoRelease(pose: Pose): void {
    const { player } = this.state;
    const skill = pose.skill;
    if (skill?.id === 'gojo-blue') {
      player.vx = 0;
      return;
    }
    if (skill?.id === 'gojo-red' && player.grounded) {
      player.movement = { kind: 'step', frame: 0, duration: 7, drive: 5.4 };
      return;
    }
    if (skill?.id === 'gojo-purple') {
      if (player.grounded) player.movement = { kind: 'step', frame: 0, duration: 6, drive: 3.3 };
      return;
    }
    if (player.movement !== undefined || !player.grounded || skill?.id === 'gojo-red' || skill?.id === 'gojo-domain' || skill?.kind === 'dash') return;
    const drive = skill === undefined ? 3.4 + this.combo * 1.05 : skill.kind === 'heal' || skill.kind === 'guard' ? -1.8 : 2.35;
    player.movement = { kind: 'step', frame: 0, duration: 6, drive };
  }

  private hitNormal(): void {
    const { player } = this.state;
    const moves = this.comboMoves();
    const lastCombo = moves.length - 1;
    const move = moves[this.combo] ?? COMBO[0];
    const blackFlash = this.combo === lastCombo ? this.upgradeRank('blackFlash') : 0;
    const damage = this.hero.power * move.multiplier * (1 + blackFlash * 0.35);
    const reachBoost = this.hero.id === 'yuta' && this.combo === 3 ? 28 : this.combo * 10;
    const box = front(player.x, player.y - 5, player.facing, this.hero.attackRange * 1.12 + reachBoost);
    const duelGainBoost = this.state.config.mode === 'duel' ? 1.4 : 1;
    for (const target of this.units) {
      if (this.attackHits.has(target.id) || target.hp <= 0 || !intersects(box, enemyBox(target))) continue;
      if (this.attackHits.size === 0) {
        player.energy = Math.min(player.maxEnergy, player.energy + Math.round(move.energyGain * duelGainBoost) + 2 * this.upgradeRank('momentum'));
        if (blackFlash > 0) {
          const impact = around(target.x + player.facing * 8, target.y - CURSES[target.kind].height * 0.73 - 23, 35, 62);
          this.effect({ ...impact, color: '#b62145', facing: player.facing, kind: 'impact', label: '黑闪', progress: 0 }, 14);
        }
      }
      this.attackHits.add(target.id);
      if (this.state.frame > target.normalStreakUntil) target.normalStreak = 0;
      const nextStreak = target.normalStreak + 1;
      const willKnockdown = nextStreak >= 3;
      const power = willKnockdown ? 'heavy' : this.combo === 0 ? 'light' : this.combo < lastCombo ? 'medium' : 'heavy';
      const kbDistance = willKnockdown ? 72 : this.combo === 0 ? 24 : this.combo < lastCombo ? 38 : 62;
      const landed = this.hitEnemy(
        target,
        damage,
        blackFlash > 0 ? '#fa648f' : NORMAL_HIT_TINT[this.state.config.heroId],
        player.facing * kbDistance,
        willKnockdown ? 24 : this.combo === lastCombo ? 20 : 10,
        {
          power,
          source: 'normal',
          direction: player.facing,
          ...(willKnockdown ? { penetrate: true } : {}),
          ...(blackFlash > 0 ? { crit: true as const } : {}),
        },
      );
      if (!landed) continue;
      if (willKnockdown) {
        target.normalStreak = 0;
        target.normalStreakUntil = 0;
        const boss = this.isBoss(target);
        this.knockDown(target, player.facing, boss ? 58 : 72, boss ? 9.2 : 10.8);
      } else {
        target.normalStreak = nextStreak;
        target.normalStreakUntil = this.state.frame + NORMAL_STREAK_WINDOW;
      }
    }
  }

  private releaseSkill(skill: Skill): void {
    const { player } = this.state;
    const facing = player.facing;
    const y = player.y;
    const x = player.x;
    const hitBox = front(x, y, facing, skill.range, skill.kind === 'beam' ? 130 : 112);
    const centered = around(x, y - 150, skill.range, 170);
    const damage = skill.damage;
    const palm = isLimitlessSkill(skill.id) ? LIMITLESS_RELEASE_PALMS[skill.id] : undefined;
    const info = {
      color: skill.color,
      facing,
      skillId: skill.id,
      progress: 0,
      ...(palm === undefined ? {} : { castOrigin: { x: x + facing * palm[0], y: y + palm[1] } }),
    };
    const hit = { source: 'skill', power: 'medium', direction: facing, skillId: skill.id } as const satisfies HitDetails;
    this.show(skill.name, 64);
    switch (skill.kind) {
      case 'guard':
        player.guard = Math.max(100, skill.active);
        this.effect({ ...info, ...around(x, y - 94, 52, 98), kind: 'guard' }, 28);
        return;
      case 'pull': {
        if (this.activeBlueOrb !== undefined) {
          this.activeBlueOrb.visual.age = this.activeBlueOrb.visual.life;
          this.activeBlueOrb = undefined;
        }
        const target = this.units.find((unit) => unit.id === player.pose?.targetId && unit.hp > 0);
        const center = clamp(target?.x ?? x + facing * Math.min(160, skill.range * 0.43), LEFT, GATE - 82);
        const fieldY = target?.y ?? y;
        const field: Field = {
          x: center,
          y: fieldY,
          radius: skill.range * 0.6,
          life: GOJO_BLUE_LIFE,
          age: 0,
          damage,
          color: skill.color,
          facing,
          kind: 'pull',
          skillId: skill.id,
        };
        this.blueLinkUntil = this.state.frame + GOJO_BLUE_HOLD + GOJO_BLUE_ORB_LINGER;
        const waveHead = info.castOrigin ?? { x, y: y - 70 };
        const visualY = Math.min(fieldY - 64, Math.max(fieldY - 122, waveHead.y + 14));
        const visual = this.effect({ ...info, ...around(center, visualY - 80, field.radius, 160), kind: 'pull', waveHead }, GOJO_BLUE_HOLD);
        this.blueWave = { field, visual };
        return;
      }
      case 'repulse': {
        const blueTarget = skill.id === 'gojo-red' ? this.liveBlueOrbTarget() : undefined;
        const lockTarget =
          blueTarget !== undefined && (this.state.player.pose?.amplified === true || (blueTarget.x - x) * facing >= -80) ? blueTarget : undefined;
        const enhanced = skill.id === 'gojo-red' && (lockTarget !== undefined || this.state.player.pose?.amplified === true);
        this.blueLinkUntil = 0;
        if (skill.id === 'gojo-red') {
          if (lockTarget !== undefined) {
            const aimFacing = Math.abs(lockTarget.x - x) > 12 ? facingOf(lockTarget.x - x) : facing;
            player.facing = aimFacing;
            const redPalm = LIMITLESS_RELEASE_PALMS['gojo-red'];
            const origin = { x: x + aimFacing * redPalm[0], y: y + redPalm[1] };
            const waveHead = { ...origin };
            const minX = Math.min(origin.x, lockTarget.x);
            const spanW = Math.max(120, Math.abs(lockTarget.x - origin.x));
            const visual = this.effect(
              {
                ...info,
                facing: aimFacing,
                castOrigin: origin,
                x: minX - 40,
                y: Math.min(origin.y, lockTarget.y) - 60,
                w: spanW + 80,
                h: Math.abs(lockTarget.y - origin.y) + 120,
                kind: 'orb',
                enhanced: true,
                waveHead,
              },
              46,
            );
            this.show('苍赫联动 · 飞向苍球', 54);
            this.redWave = { visual, endX: lockTarget.x, damage: damage * 1.25, hitIds: new Set(), targetBlue: { ...lockTarget, minFrames: 7 } };
            return;
          }
          const origin = info.castOrigin ?? { x, y: y - 80 };
          const reach = Math.max(920, skill.range);
          const endX = clamp(origin.x + facing * reach, LEFT, GATE);
          const waveHead = { ...origin, x: facing === 1 ? Math.min(endX, origin.x) : Math.max(endX, origin.x) };
          const beamArea = front(x, y, facing, Math.max(120, Math.abs(endX - x)), 140);
          const visual = this.effect({ ...info, ...beamArea, kind: 'orb', enhanced, waveHead }, 36);
          this.redWave = { visual, endX, damage: enhanced ? damage * 1.25 : damage, hitIds: new Set() };
          return;
        }
        const area = enhanced ? front(x, y, facing, skill.range * 1.24, 128) : hitBox;
        this.hitArea(area, enhanced ? damage * 1.2 : damage, skill.color, facing * (enhanced ? 70 : 52), 18, {
          ...hit,
          power: enhanced ? 'heavy' : 'medium',
          launch: { speed: facing * (enhanced ? 12 : 8.4), lift: enhanced ? 10 : 8 },
        });
        this.effect({ ...info, ...area, kind: 'orb', enhanced }, enhanced ? 31 : 24);
        return;
      }
      case 'beam': {
        if (skill.id === 'gojo-purple') {
          const endX = facing === 1 ? GATE : LEFT;
          const origin = info.castOrigin ?? { x, y: y - 68 };
          // Plow low directly into FLOOR so the giant Hollow Purple sphere churns bedrock and boulders!
          const plowY = Math.max(origin.y, FLOOR - 70);
          const waveHead = { x: facing === 1 ? Math.min(endX, origin.x) : Math.max(endX, origin.x), y: plowY };
          const travel = Math.ceil(Math.abs(endX - waveHead.x) / GOJO_PURPLE_WAVE_SPEED);
          const area = front(x, y, facing, Math.abs(endX - x), 160);
          const waveGround = { startX: x, endX: waveHead.x, y: FLOOR, clear: 0 };
          const visual = this.effect({ ...info, ...area, kind: 'beam', enhanced: false, waveHead, waveGround }, travel + GOJO_PURPLE_SCAR_FADE + 4);
          this.purpleWave = { visual, endX, damage, plowHits: new Map() };
          return;
        }
        if (skill.id === 'geto-dragon') {
          const beamBox = front(x, y, facing, skill.range, 175);
          const roarBox = front(x, y, facing, 175, 145);
          const roarHitIds = new Set<number>();
          for (const target of this.units) {
            if (target.hp <= 0 || !intersects(roarBox, enemyBox(target))) continue;
            roarHitIds.add(target.id);
            this.hitEnemy(target, Math.round(damage * 0.2), skill.color, facing * 24, 24, { ...hit, power: 'medium', penetrate: true });
          }
          const visual = this.effect({ ...info, ...beamBox, kind: 'beam', castOrigin: { x, y } }, RAINBOW_DRAGON_LIFE);
          this.dragonWave = { visual, originX: x, facing, span: skill.range, damage, launched: false, prevX: x + facing * 74, roarHitIds, hitIds: new Set() };
          return;
        }
        if (skill.id === 'yuta-domain') {
          player.invulnerable = Math.max(player.invulnerable, 56);
          const endX = clamp(x + facing * skill.range, LEFT, GATE);
          const waveHead = { x: clamp(x + facing * 42, LEFT, GATE), y: FLOOR - 95 };
          const area = front(x, y, facing, Math.max(220, Math.abs(endX - x)), 220);
          const visual = this.effect({ ...info, ...area, kind: 'beam', castOrigin: { x, y }, waveHead }, 124);
          this.yutaTempest = { visual, originX: x, endX, facing, damage, color: skill.color, shredHits: new Map(), detonated: false };
          return;
        }
        const beamBox = front(x, y, facing, skill.range, 152);
        const isUltBeam = skill.id === 'geto-uzumaki';
        for (const target of this.units) {
          if (target.hp <= 0 || !intersects(beamBox, enemyBox(target))) continue;
          this.hitEnemy(target, damage, skill.color, facing * (isUltBeam ? 74 : 60), isUltBeam ? 36 : 26, {
            ...hit,
            power: 'heavy',
            ...(isUltBeam ? { ultimate: true as const } : {}),
            penetrate: true,
          });
          if (target.hp > 0 && isUltBeam) this.knockDown(target, facing, 68, 9.6);
        }
        this.effect({ ...info, ...beamBox, kind: 'beam' }, skill.id === 'geto-uzumaki' ? 68 : 36);
        return;
      }
      case 'summon': {
        const requested = skill.summon ?? 'spirit';
        const kind: SummonKind = requested === 'dogs' ? (Math.random() < 0.5 ? 'dogs' : 'dogs-white') : requested;
        this.summon(skill, kind);
        return;
      }
      case 'swarm':
        if (skill.id === 'megumi-combination') {
          this.summon(skill, 'dogs', 0.56);
          this.summon(skill, 'dogs-white', 0.48, -1);
          this.summon(skill, 'nue', 0.58);
        } else if (skill.id === 'geto-parade') {
          this.summon(skill, 'spirit', 0.62);
        }
        this.fields.push({
          x,
          y,
          radius: skill.range,
          life: skill.id === 'geto-parade' ? 168 : 142,
          age: 0,
          damage,
          color: skill.color,
          facing,
          kind: 'swarm',
          skillId: skill.id,
        });
        this.effect(
          { ...info, ...centered, kind: 'burst', ...(skill.id === 'geto-parade' ? { castOrigin: { x, y } } : {}) },
          skill.id === 'geto-parade' ? 168 : 142,
        );
        return;
      case 'ritual':
        this.summon(skill, 'mahoraga');
        this.damagePlayer(Math.ceil(player.maxHp * 0.14), false, true);
        return;
      case 'burst':
      case 'dash':
        if (skill.id === 'yuta-ice') {
          // I Skill: Iaido Sky-Rending Flash (居合·断空斩) — blistering flash-step slash + delayed sheath detonation!
          this.dashFrames = 9;
          this.dashSpeed = facing * 28;
          player.invulnerable = Math.max(player.invulnerable, 14);
          const corridor = front(x, y, facing, skill.range, 128);
          const firstHit = Math.round(skill.damage * 0.42);
          this.hitArea(corridor, firstHit, skill.color, facing * 12, 26, {
            power: 'medium',
            source: 'skill',
            direction: facing,
            skillId: skill.id,
            penetrate: true,
          });
          this.followThroughs.push({
            frame: this.state.frame + 16,
            area: corridor,
            skill,
            amount: skill.damage - firstHit,
            push: facing * 64,
            stun: 32,
            facing,
            power: 'heavy',
            knockdown: true,
          });
          this.effect({ ...info, ...corridor, kind: 'burst', castOrigin: { x, y } }, 54);
          return;
        }
        if (skill.id === 'geto-playful-cloud') {
          // U Skill: Playful Cloud (特级咒具·游云) — crisp 3-beat martial combo ending in a ground-shattering slam!
          this.dashFrames = 8;
          this.dashSpeed = (facing * Math.min(130, skill.range * 0.44)) / this.dashFrames;
          const b1 = Math.round(skill.damage * 0.28);
          const b2 = Math.round(skill.damage * 0.32);
          const b3 = skill.damage - b1 - b2;
          this.hitArea(hitBox, b1, skill.color, facing * 18, 18, { power: 'medium', source: 'skill', direction: facing, skillId: skill.id });
          this.followThroughs.push(
            { frame: this.state.frame + 14, area: hitBox, skill, amount: b2, push: facing * 28, stun: 22, facing, power: 'medium' },
            { frame: this.state.frame + 28, area: hitBox, skill, amount: b3, push: facing * 64, stun: 34, facing, power: 'heavy', knockdown: true },
          );
          this.effect({ ...info, ...hitBox, kind: 'burst' }, 58);
          return;
        }
        if (skill.kind === 'dash') {
          this.dashFrames = 8;
          this.dashSpeed = (facing * Math.min(125, skill.range * 0.42)) / this.dashFrames;
        }
        this.beginFollowThrough(hitBox, skill, facing, facing * 40, 34);
        this.effect({ ...info, ...hitBox, kind: 'burst' }, 27);
        return;
      case 'sweep': {
        const area = around(x, y - 112, skill.range, 122);
        this.beginFollowThrough(area, skill, facing, 0, 20);
        this.effect({ ...info, ...area, kind: 'burst' }, 24);
        return;
      }
      case 'speech':
        if (skill.id === 'gojo-domain') {
          player.invulnerable = Math.max(player.invulnerable, GOJO_DOMAIN_ACTIVE_FRAMES + 6);
          const visual = this.effect({ ...info, ...centered, kind: 'speech', domainSlashes: [] }, GOJO_DOMAIN_VISUAL_FRAMES);
          this.fields.push({
            x: info.castOrigin?.x ?? x,
            y: info.castOrigin?.y ?? y,
            radius: skill.range,
            life: GOJO_DOMAIN_ACTIVE_FRAMES,
            age: 0,
            damage: Math.max(damage, 120),
            color: skill.color,
            facing,
            kind: 'domain',
            skillId: skill.id,
            pulses: new Map(),
            visual,
            originX: x,
            originFacing: facing,
            slashIndex: 0,
            slashes: [],
          });
        } else if (skill.id === 'yuta-speech') {
          // O Skill: Cursed Speech · Ten-Thousand Blade Judgement (咒言·万剑裁决) — freeze + 3 sword volleys + giant katana finale!
          const rainArea = around(x + facing * 70, y - 160, skill.range * 0.52, 185);
          this.hitArea(rainArea, Math.round(damage * 0.2), skill.color, 0, 92, { ...hit, power: 'medium', penetrate: true });
          const visual = this.effect({ ...info, ...rainArea, kind: 'speech' }, 104);
          this.swordRain = { visual, area: rainArea, facing, damage, color: skill.color, stage: 0 };
        } else {
          this.hitArea(centered, damage, skill.color, 0, 104, hit);
          this.effect({ ...info, ...centered, kind: 'speech' }, 36);
        }
        return;
      case 'heal': {
        const healed = Math.min(player.maxHp - player.hp, damage);
        player.hp += healed;
        this.effect({ ...info, ...around(x, y - 104, 50, 102), kind: 'heal', amount: healed }, 38);
        return;
      }
    }
  }

  private launchUnlimitedPurple(cx: number, cy: number, facing: Facing): void {
    const { player } = this.state;
    if (this.activeBlueOrb !== undefined) {
      this.activeBlueOrb.visual.age = this.activeBlueOrb.visual.life;
      this.activeBlueOrb = undefined;
    }
    if (this.blueWave !== undefined) {
      this.blueWave.visual.age = this.blueWave.visual.life;
      this.blueWave = undefined;
    }
    this.blueLinkUntil = 0;
    this.fields = this.fields.filter((field) => field.skillId !== 'gojo-blue');
    for (const v of this.visuals) {
      if (v.skillId === 'gojo-blue' || v.skillId === 'gojo-blue-orb') v.age = v.life;
    }

    const purpleSkill = HEROES.gojo.skills.find(({ id }) => id === 'gojo-purple') ?? HEROES.gojo.skills[2];
    const baseDamage = purpleSkill?.damage ?? 132;
    const visual = this.effect(
      {
        x: cx - 180,
        y: cy - 180,
        w: 360,
        h: 360,
        kind: 'burst',
        color: '#d84cff',
        facing,
        skillId: 'gojo-unlimited-purple',
        castOrigin: { x: cx, y: cy },
        progress: 0,
      },
      UNLIMITED_PURPLE_TOTAL_FRAMES,
    );
    this.unlimitedPurple = { x: cx, y: cy, facing, visual, damage: baseDamage, age: 0 };
    player.invulnerable = Math.max(player.invulnerable, 86);
    this.cinematicUntil = Math.max(this.cinematicUntil, this.state.frame + 78);
    this.show('无限制 · 虚式「茈」', 120);
    this.cues.push({ kind: 'technique', cue: 'purple-fusion' });
    if (purpleSkill !== undefined) {
      this.cues.push({
        kind: 'voice',
        pose: { action: 'skill3', frame: 0, startup: 1, active: 1, recovery: 1, skill: purpleSkill },
      });
    }
  }

  private tickUnlimitedPurple(): void {
    const ult = this.unlimitedPurple;
    if (ult === undefined) return;
    const age = ++ult.age;
    const { x: cx, y: cy, facing, damage } = ult;
    const hitBase = {
      source: 'skill',
      direction: facing,
      skillId: 'gojo-unlimited-purple',
      penetrate: true,
      unblockable: true,
    } as const satisfies Partial<HitDetails> & Pick<BattleHit, 'source' | 'direction' | 'skillId'>;

    // Gravitational singularity pull before full-map nuclear detonation.
    if (age === 16) {
      this.cues.push({ kind: 'technique', cue: 'purple-impact' });
      for (const enemy of this.units) {
        if (enemy.hp <= 0) continue;
        const boss = this.isBoss(enemy);
        enemy.x = toward(enemy.x, cx, boss ? 32 : 64);
        enemy.stun = Math.max(enemy.stun, 24);
      }
    }

    // Frame 29: FULL-MAP 3D SPHERICAL NUCLEAR EXPLOSION damaging & launching every live enemy on the stage!
    if (age === UNLIMITED_PURPLE_FUSION_FRAMES + 1) {
      this.cues.push({ kind: 'technique', cue: 'purple-burst' });
      this.cues.push({ kind: 'technique', cue: 'domain-finisher' });
      for (const enemy of this.units) {
        if (enemy.hp <= 0) continue;
        const outDir: Facing = enemy.x === cx ? facing : facingOf(enemy.x - cx);
        this.hitEnemy(enemy, damage * 1.15, '#e87aff', outDir * 80, 44, {
          ...hitBase,
          power: 'heavy',
          ultimate: true,
          direction: outDir,
        });
        if (enemy.hp > 0 || enemy.knockdown === undefined) {
          this.knockDown(enemy, outDir, 78, 11.4);
        }
      }
    }

    // Reverberating full-map nuclear aftershocks across any surviving enemies.
    if (age === 38 || age === 48) {
      for (const enemy of this.units) {
        if (enemy.hp <= 0) continue;
        const outDir: Facing = enemy.x === cx ? facing : facingOf(enemy.x - cx);
        this.hitEnemy(enemy, damage * 0.22, '#f09cff', outDir * 44, 20, {
          ...hitBase,
          power: 'medium',
          periodic: true,
          direction: outDir,
        });
      }
    }

    if (age >= UNLIMITED_PURPLE_TOTAL_FRAMES || cy < -999) {
      this.unlimitedPurple = undefined;
    }
  }

  private tickTechniqueWaves(): void {
    if (this.activeBlueOrb !== undefined && this.activeBlueOrb.visual.age >= this.activeBlueOrb.visual.life) {
      this.activeBlueOrb = undefined;
    }
    const blue = this.blueWave;
    if (blue !== undefined && blue.visual.age > 0) {
      const start = blue.visual.castOrigin;
      if (start !== undefined && blue.visual.age < GOJO_BLUE_WAVE_FRAMES) {
        const fraction = blue.visual.age / GOJO_BLUE_WAVE_FRAMES;
        const visualY = blue.visual.y + blue.visual.h / 2;
        blue.visual.waveHead = { x: start.x + (blue.field.x - start.x) * fraction, y: start.y + (visualY - start.y) * fraction };
      } else {
        delete blue.visual.waveHead;
        this.fields.push(blue.field);
        this.blueWave = undefined;
      }
    }
    this.tickWindWave();
    this.tickFlameWave();
    this.tickUnlimitedPurple();
    this.tickDragonWave();
    this.tickSwordRain();
    this.tickYutaTempest();
  }

  private tickDragonWave(): void {
    const wave = this.dragonWave;
    if (wave === undefined) return;
    const { visual, originX, facing, span, damage, roarHitIds, hitIds } = wave;
    const t = visual.age / Math.max(1, visual.life);
    if (t >= RAINBOW_DRAGON_LAUNCH_FRAC) {
      if (!wave.launched) {
        wave.launched = true;
        this.cues.push({ kind: 'technique', cue: 'purple-impact' });
      }
      const flyProgress = clamp((t - RAINBOW_DRAGON_LAUNCH_FRAC) / (1 - RAINBOW_DRAGON_LAUNCH_FRAC), 0, 1);
      const glide = flyProgress < 0.18 ? (flyProgress / 0.18) ** 1.65 * 0.16 : 0.16 + ((flyProgress - 0.18) / 0.82) * 0.84;
      const hoverX = originX + facing * 74;
      const totalTravel = Math.max(580, span + 140);
      const dragonX = hoverX + facing * (glide * totalTravel);
      const track = {
        x: Math.min(wave.prevX, dragonX) - 72,
        y: FLOOR - 210,
        w: Math.abs(dragonX - wave.prevX) + 164,
        h: 222,
      };
      for (const target of this.units) {
        if (target.hp <= 0 || hitIds.has(target.id) || !intersects(track, enemyBox(target))) continue;
        hitIds.add(target.id);
        const amount = roarHitIds.has(target.id) ? Math.round(damage * 0.85) : damage;
        this.hitEnemy(target, amount, visual.color, facing * 62, 28, {
          source: 'skill',
          power: 'heavy',
          direction: facing,
          skillId: 'geto-dragon',
          penetrate: true,
        });
        if (target.hp > 0) this.knockDown(target, facing, 62, 9.2);
      }
      wave.prevX = dragonX;
    }
    if (visual.age >= visual.life) this.dragonWave = undefined;
  }

  private tickSwordRain(): void {
    const rain = this.swordRain;
    if (rain === undefined) return;
    const { visual, area, facing, damage, color } = rain;
    const age = visual.age;
    const volleyFrames = [24, 38, 52] as const;
    for (let i = 0; i < volleyFrames.length; i++) {
      if (rain.stage === i && age >= (volleyFrames[i] ?? 999)) {
        rain.stage = i + 1;
        this.cues.push({ kind: 'technique', cue: 'domain-slash' });
        this.hitArea(area, Math.round(damage * 0.18), color, 0, 28, {
          source: 'skill',
          power: 'medium',
          direction: facing,
          skillId: 'yuta-speech',
          penetrate: true,
        });
      }
    }
    if (rain.stage === 3 && age >= 68) {
      rain.stage = 4;
      this.cues.push({ kind: 'technique', cue: 'domain-finisher' });
      for (const target of this.units) {
        if (target.hp <= 0 || !intersects(area, enemyBox(target))) continue;
        this.hitEnemy(target, Math.round(damage * 0.34), '#ffffff', facing * 62, 34, {
          source: 'skill',
          power: 'heavy',
          direction: facing,
          skillId: 'yuta-speech',
          penetrate: true,
        });
        if (target.hp > 0) this.knockDown(target, facing, 60, 9.2);
      }
    }
    if (visual.age >= visual.life) this.swordRain = undefined;
  }

  private tickYutaTempest(): void {
    const storm = this.yutaTempest;
    if (storm === undefined) return;
    const { visual, originX, endX, facing, damage, color, shredHits } = storm;
    const head = visual.waveHead;
    if (head !== undefined && !storm.detonated) {
      const nextX = toward(head.x, endX, 15.5);
      const stormBack = nextX - facing * 340;
      const track = {
        x: Math.min(stormBack, nextX) - 36,
        y: FLOOR - 260,
        w: Math.abs(nextX - stormBack) + 92,
        h: 272,
      };
      if (visual.age % 15 === 6) this.cues.push({ kind: 'technique', cue: 'domain-slash' });
      for (const target of this.units) {
        if (target.hp <= 0 || !intersects(track, enemyBox(target))) continue;
        const pushStep = this.isBoss(target) ? 7.5 : 13.5;
        target.x = clamp(target.x + facing * pushStep, LEFT, ENEMY_RIGHT);
        target.stun = Math.max(target.stun, 18);
        const nextTick = shredHits.get(target.id);
        if (nextTick === undefined || visual.age >= nextTick) {
          const first = nextTick === undefined;
          shredHits.set(target.id, visual.age + 11);
          this.hitEnemy(target, Math.round(damage * (first ? 0.16 : 0.12)), color, 0, 18, {
            source: 'skill',
            power: 'medium',
            direction: facing,
            skillId: 'yuta-domain',
            penetrate: true,
            ...(first ? {} : { periodic: true }),
          });
        }
      }
      head.x = nextX;
      if (visual.age >= 52 || nextX === endX) {
        storm.detonated = true;
        const burstX = head.x;
        this.beginWaveContact(visual, burstX, FLOOR - 96, 46);
        delete visual.waveHead;
        this.cues.push({ kind: 'technique', cue: 'domain-finisher' });
        this.cues.push({ kind: 'technique', cue: 'purple-burst' });
        const fullCorridor = {
          x: Math.min(originX, burstX) - 120,
          y: FLOOR - 280,
          w: Math.abs(burstX - originX) + 320,
          h: 295,
        };
        for (const target of this.units) {
          if (target.hp <= 0 || !intersects(fullCorridor, enemyBox(target))) continue;
          this.hitEnemy(target, Math.round(damage * 0.52), '#ffffff', facing * 76, 36, {
            source: 'skill',
            power: 'heavy',
            ultimate: true,
            unblockable: true,
            direction: facing,
            skillId: 'yuta-domain',
            penetrate: true,
          });
          if (target.hp > 0) this.knockDown(target, facing, 80, 11.2);
        }
      }
    }
    if (visual.age >= visual.life) this.yutaTempest = undefined;
  }

  private beginWaveContact(visual: Visual, x: number, y: number, duration: number): void {
    visual.waveContact = { x, y, progress: 0 };
    visual.contact = { age: visual.age, duration };
    visual.life = Math.max(visual.life, visual.age + duration);
  }

  private tickWindWave(): void {
    const red = this.redWave;
    const head = red?.visual.waveHead;
    if (red === undefined || head === undefined || red.visual.age === 0) return;
    const { visual, endX, damage, hitIds, targetBlue } = red;
    const { facing, color, enhanced } = visual;

    // Mode 1: Homing 3D Red sphere streaking midair into hovering 3D Blue sphere!
    if (targetBlue !== undefined) {
      if (targetBlue.minFrames > 0) targetBlue.minFrames--;
      const dx = targetBlue.x - head.x;
      const dy = targetBlue.y - head.y;
      const dist = Math.hypot(dx, dy);
      const maxMove = targetBlue.minFrames > 0 ? Math.min(GOJO_RED_HOMING_SPEED, Math.max(8, dist / (targetBlue.minFrames + 1))) : GOJO_RED_HOMING_SPEED;
      const nx = dist <= maxMove ? targetBlue.x : head.x + (dx / dist) * maxMove;
      const ny = dist <= maxMove ? targetBlue.y : head.y + (dy / dist) * maxMove;
      const track = {
        x: Math.min(head.x, nx) - 46,
        y: Math.min(head.y, ny) - 46,
        w: Math.abs(nx - head.x) + 92,
        h: Math.abs(ny - head.y) + 92,
      };
      for (const target of this.units) {
        if (target.hp <= 0 || hitIds.has(target.id) || !intersects(track, enemyBox(target))) continue;
        hitIds.add(target.id);
        this.hitEnemy(target, damage * 0.4, color, 0, 18, {
          source: 'skill',
          power: 'medium',
          direction: facing,
          skillId: 'gojo-red',
          penetrate: true,
        });
      }
      head.x = nx;
      head.y = ny;
      if (Math.hypot(targetBlue.x - head.x, targetBlue.y - head.y) <= 28 && targetBlue.minFrames <= 0) {
        visual.life = Math.min(visual.life, visual.age + 4);
        delete visual.waveHead;
        this.redWave = undefined;
        this.launchUnlimitedPurple(targetBlue.x, targetBlue.y, facing);
      }
      return;
    }

    // Mode 2: Standard Full-screen piercing crimson-white repulsion shockwave.
    const nextX = toward(head.x, endX, GOJO_RED_WAVE_SPEED);
    const radius = enhanced === true ? 74 : 60;
    const track = { x: Math.min(head.x, nextX) - 24, y: head.y - radius, w: Math.abs(nextX - head.x) + 48, h: radius * 2 };

    for (const target of this.units) {
      if (target.hp <= 0 || hitIds.has(target.id) || !intersects(track, enemyBox(target))) continue;
      hitIds.add(target.id);
      if (visual.waveContact === undefined) {
        this.beginWaveContact(visual, target.x, Math.max(head.y, target.y - CURSES[target.kind].height * 0.56), GOJO_RED_CONTACT_FRAMES);
      }
      this.hitEnemy(target, damage * 0.68, color, 0, 22, {
        source: 'skill',
        power: 'heavy',
        direction: facing,
        skillId: 'gojo-red',
        penetrate: true,
      });
      this.knockDown(target, facing, 78, enhanced === true ? 11.4 : 9.4);
      if (target.hp > 0) {
        target.windDamage = { damage: damage * 0.16, direction: facing, color, next: this.state.frame + GOJO_RED_PULSE_INTERVAL, remaining: 2 };
      }
    }

    const orb = this.activeBlueOrb;
    if (orb !== undefined && Math.abs(nextX - orb.x) <= 72) {
      visual.life = Math.min(visual.life, visual.age + 4);
      delete visual.waveHead;
      this.redWave = undefined;
      this.launchUnlimitedPurple(orb.x, orb.y, facing);
      return;
    }

    head.x = nextX;
    if (nextX === endX) {
      visual.life = Math.max(visual.life, visual.age + 20);
      this.redWave = undefined;
    }
  }

  private tickFlameWave(): void {
    const flame = this.purpleWave;
    if (flame === undefined || flame.visual.age === 0) return;
    if (flame.contact !== undefined) {
      this.tickPurpleContact(flame, flame.contact);
      return;
    }
    if (flame.missAge !== undefined) {
      const clear = ++flame.missAge / GOJO_PURPLE_SCAR_FADE;
      if (flame.visual.waveGround !== undefined) flame.visual.waveGround.clear = clear;
      if (clear > 0.24) delete flame.visual.waveHead;
      if (clear >= 1) this.purpleWave = undefined;
      return;
    }
    const head = flame.visual.waveHead;
    if (head === undefined) return;
    const { visual, endX, damage, plowHits } = flame;
    const { facing, color } = visual;
    const startX = visual.age === 1 ? (facing === 1 ? visual.x : visual.x + visual.w) : head.x;
    const nextX = toward(head.x, endX, GOJO_PURPLE_WAVE_SPEED);
    // The hit volume grows with the visible sphere as it travels away from the palm.
    const radius = Math.max(34, 78 * purpleOrbScale(Math.abs(nextX - (visual.castOrigin?.x ?? startX))));
    const track = {
      x: Math.min(startX, nextX) - radius,
      y: Math.min(head.y - radius, FLOOR - 156),
      w: Math.abs(nextX - startX) + radius * 2,
      h: radius * 2 + 24,
    };

    // Giant Hollow Purple plows relentlessly forward, bulldozing & crushing enemies along the churning ground!
    let leadTarget: EnemyUnit | undefined;
    for (const enemy of this.units) {
      if (enemy.hp <= 0 || !intersects(track, enemyBox(enemy))) continue;
      leadTarget ??= enemy;
      const pushStep = this.isBoss(enemy) ? 9.5 : 15.5;
      enemy.x = clamp(enemy.x + facing * pushStep, LEFT, ENEMY_RIGHT);
      enemy.stun = Math.max(enemy.stun, 18);
      const nextTick = plowHits.get(enemy.id);
      if (nextTick === undefined || visual.age >= nextTick) {
        const firstHit = nextTick === undefined;
        plowHits.set(enemy.id, visual.age + GOJO_PURPLE_PULSE_INTERVAL);
        this.hitEnemy(enemy, damage * (firstHit ? 0.28 : 0.14), color, 0, 20, {
          source: 'skill',
          power: firstHit ? 'heavy' : 'medium',
          direction: facing,
          skillId: 'gojo-purple',
          penetrate: true,
          ...(firstHit ? {} : { periodic: true }),
        });
        if (firstHit && flame.plowTicks === undefined) {
          flame.plowTicks = 0;
          this.cues.push({ kind: 'technique', cue: 'purple-impact' });
        }
      }
    }

    head.x = nextX;
    if (visual.waveGround !== undefined) visual.waveGround.endX = nextX;

    if (flame.plowTicks !== undefined) {
      flame.plowTicks++;
      if (flame.plowTicks >= 22 || nextX === endX) {
        const contactX = leadTarget !== undefined ? leadTarget.x : nextX;
        const contactY = Math.min(head.y, FLOOR - 70);
        const push = leadTarget !== undefined && this.isBoss(leadTarget) ? 55 : 85;
        this.beginWaveContact(visual, contactX, contactY, GOJO_PURPLE_CONTACT_FRAMES);
        flame.contact = { target: leadTarget, x: contactX, y: contactY, pushTo: clamp(contactX + facing * push, LEFT, ENEMY_RIGHT), age: 0 };
        delete visual.waveHead;
      }
      return;
    }

    if (nextX === endX) {
      flame.missAge = 0;
      visual.life = visual.age + GOJO_PURPLE_SCAR_FADE;
    }
  }

  private tickPurpleContact(flame: PurpleWave, contact: PurpleContact): void {
    const { target, x, y, pushTo } = contact;
    const age = ++contact.age;
    const { visual, damage } = flame;
    const hit = { source: 'skill', direction: visual.facing, skillId: 'gojo-purple', penetrate: true } as const;
    const wave = visual.waveContact;
    if (wave === undefined) return;
    const push = 1 - (1 - Math.min(1, age / 18)) ** 2.4;
    if (age <= 18 && target !== undefined && target.hp > 0) target.x = x + (pushTo - x) * push;
    if (age <= GOJO_PURPLE_BURST_FRAME) {
      wave.x = target !== undefined && target.hp > 0 ? target.x : x + (pushTo - x) * push;
      wave.y = target !== undefined && target.hp > 0 ? Math.min(y, target.y - 42) : y;
    }
    const ground = visual.waveGround;
    if (ground !== undefined) {
      if (age <= 18) ground.endX = wave.x;
      ground.clear = clamp((age - 12) / (GOJO_PURPLE_CONTACT_FRAMES - 14), 0, 1);
    }
    if (age === GOJO_PURPLE_BURST_FRAME) {
      this.cues.push({ kind: 'technique', cue: 'purple-burst' });
      const splash = around(wave.x, FLOOR - 180, 185, 195);
      for (const enemy of this.units) {
        if (enemy.hp <= 0 || (enemy.id !== target?.id && !intersects(splash, enemyBox(enemy)))) continue;
        const primary = enemy.id === target?.id;
        this.hitEnemy(enemy, damage * (primary ? 0.36 : 0.28), visual.color, visual.facing * 64, 22, { ...hit, power: 'heavy', ultimate: true });
        if (enemy.hp > 0) this.knockDown(enemy, visual.facing, 66, primary ? 9.8 : 8.2);
      }
    } else if (target !== undefined && target.hp > 0 && age < GOJO_PURPLE_BURST_FRAME && age % GOJO_PURPLE_PULSE_INTERVAL === 0) {
      this.hitEnemy(target, damage * 0.08, visual.color, 0, 10, { ...hit, power: 'light', periodic: true });
      target.stun = Math.max(target.stun, GOJO_PURPLE_BURST_FRAME - age);
    }
    if (age >= GOJO_PURPLE_CONTACT_FRAMES) this.purpleWave = undefined;
  }

  private beginFollowThrough(area: Box, skill: Skill, facing: Facing, push: number, stun: number): void {
    const opening = Math.round(skill.damage * 0.62);
    this.hitArea(area, opening, skill.color, push * 0.32, 14, { power: 'medium', source: 'skill', direction: facing, skillId: skill.id });
    this.followThroughs.push({ frame: this.state.frame + (skill.kind === 'dash' ? 8 : 6), area, skill, amount: skill.damage - opening, push, stun, facing });
  }

  private tickFollowThroughs(): void {
    if (this.followThroughs.length === 0) return;
    this.followThroughs = this.followThroughs.filter(({ frame, area, skill, amount, push, stun, facing, power: customPower, knockdown }) => {
      if (this.state.frame < frame) return true;
      const power = customPower ?? (skill.id === 'geto-playful-cloud' || skill.id === 'yuta-ice' ? 'heavy' : 'medium');
      const kb = Math.sign(push) * Math.max(Math.abs(push), power === 'heavy' ? 58 : 34);
      if (skill.id === 'yuta-ice') this.cues.push({ kind: 'technique', cue: 'domain-finisher' });
      else if (skill.id === 'geto-playful-cloud') this.cues.push({ kind: 'technique', cue: 'domain-slash' });
      for (const target of this.units) {
        if (target.hp <= 0 || !intersects(area, enemyBox(target))) continue;
        this.hitEnemy(target, amount, skill.color, kb, stun, {
          power,
          source: 'skill',
          direction: facing,
          skillId: skill.id,
          ...(knockdown === true ? { penetrate: true } : {}),
        });
        if (knockdown === true && target.hp > 0) this.knockDown(target, facing, 58, 8.6);
      }
      this.effect(
        {
          ...area,
          kind: 'burst',
          echo: true,
          color: skill.color,
          facing,
          skillId: skill.id,
          ...(skill.id === 'yuta-ice' ? { castOrigin: { x: facing === 1 ? area.x : area.x + area.w, y: area.y + area.h * 0.5 } } : {}),
          progress: 0,
        },
        16,
      );
      return false;
    });
  }

  private summon(skill: Skill, kind: SummonKind, scale = 1, side: -1 | 1 = 1): void {
    const { player } = this.state;
    const motion = summonMotion[kind];
    const flying = kind === 'nue';
    const isDog = kind === 'dogs' || kind === 'dogs-white';
    const initialStyle = (Math.floor(Math.random() * (isDog ? 4 : 3)) % (isDog ? 4 : 3)) as SummonAttackStyle;
    this.companions.push({
      id: this.nextId++,
      kind,
      x: clamp(player.x + player.facing * 54 * side, LEFT, RIGHT),
      y: player.y - (flying ? 124 : kind === 'rika' ? 8 : 0),
      facing: player.facing,
      age: 0,
      life: motion.life,
      damage: skill.damage * scale,
      color: kind === 'dogs-white' ? '#e8f0f6' : skill.color,
      range: skill.range,
      interval: motion.interval,
      skillId: skill.id,
      moving: false,
      attackStyle: initialStyle,
      cooldown: 10,
      strikeAge: 0,
      strikesDone: 0,
      maxStrikes: motion.maxStrikes,
    });
  }

  private tickCompanions(): void {
    const { player } = this.state;
    for (const ally of this.companions) {
      ally.age++;
      const timing = summonTiming(ally.kind);
      if (ally.vanishAge !== undefined) {
        ally.vanishAge++;
        ally.moving = false;
        if (ally.kind === 'nue') ally.y = toward(ally.y, FLOOR - 165, 2.2);
        else if (ally.kind === 'rika') ally.y = toward(ally.y, FLOOR - 42, 1.8);
        continue;
      }
      if (ally.strikeAge > 0) {
        ally.strikeAge++;
        if (ally.strikeAge > timing.total) ally.strikeAge = 0;
      }

      const nearest = this.units.reduce<EnemyUnit | null>(
        (best, unit) => (unit.hp > 0 && Math.abs(unit.x - ally.x) < (best === null ? Infinity : Math.abs(best.x - ally.x)) ? unit : best),
        null,
      );
      const isHunter = ally.kind === 'dogs' || ally.kind === 'dogs-white' || ally.kind === 'nue' || ally.kind === 'rika';

      // When all enemies are cleared or attack quota finishes (after current strike finishes), smoothly fade out instead of running back!
      if ((nearest === null && (isHunter || ally.strikesDone > 0) && ally.age >= 24) || (ally.strikesDone >= ally.maxStrikes && ally.strikeAge === 0)) {
        ally.vanishAge = 0;
        ally.moving = false;
        continue;
      }
      if (ally.age >= ally.life - SUMMON_VANISH_FRAMES) {
        ally.vanishAge = 0;
        ally.moving = false;
        continue;
      }

      const targetX = nearest?.x ?? ally.x;
      const dist = nearest === null ? Infinity : Math.abs(nearest.x - ally.x);
      const engageRange = ally.kind === 'nue' ? 195 : ally.kind === 'rika' ? 168 : ally.kind === 'dogs-white' ? 148 : 138;
      if (nearest !== null && Math.abs(targetX - ally.x) > 4) ally.facing = facingOf(targetX - ally.x);

      const speed =
        ally.kind === 'elephant'
          ? 3.8
          : ally.kind === 'nue'
            ? 8.2
            : ally.kind === 'dogs-white'
              ? 8.4
              : ally.kind === 'rika'
                ? 7.6
                : ally.kind === 'dogs'
                  ? 6.4
                  : 7.4;
      const goalX = nearest === null ? ally.x : targetX;
      const nextX = toward(ally.x, goalX, speed);
      ally.moving = Math.abs(nextX - ally.x) > 0.3;
      ally.x = nextX;

      const isWarn = ally.cooldown > 0 && ally.cooldown <= timing.warn && dist <= engageRange + 40;
      const isStrike = ally.strikeAge > 0 && ally.strikeAge <= timing.strike;

      // Distinct vertical & plunge trajectories per shikigami / Rika and randomized attack styles!
      let targetY = FLOOR;
      if (ally.kind === 'nue') {
        if (ally.attackStyle === 0 && isStrike) targetY = FLOOR - 42;
        else if (ally.attackStyle === 0 && isWarn) targetY = FLOOR - 152;
        else if (ally.attackStyle === 1) targetY = FLOOR - 138;
        else if (ally.attackStyle === 2 && (isWarn || isStrike)) targetY = FLOOR - 68;
        else targetY = FLOOR - 124;
        ally.y = toward(ally.y, targetY, isStrike ? 10.5 : 5.2);
      } else if (ally.kind === 'rika') {
        targetY = isWarn ? FLOOR - 24 : isStrike && ally.attackStyle === 0 ? FLOOR - 4 : FLOOR - 12;
        ally.y = toward(ally.y, targetY, isStrike ? 6.5 : 4.2);
      } else if (ally.kind === 'dogs') {
        if (ally.attackStyle === 0 && isWarn) targetY = FLOOR - 40;
        else if (ally.attackStyle === 3 && isStrike) targetY = FLOOR - 32;
        ally.y = toward(ally.y, targetY, 8);
      } else {
        if (ally.kind === 'dogs-white' && (ally.attackStyle === 1 || ally.attackStyle === 3) && isStrike) targetY = FLOOR - 24;
        ally.y = toward(ally.y, targetY, 7.2);
      }

      if (ally.cooldown > 0) {
        // Only tick down final windup frames when close enough to engage a real target!
        if (ally.cooldown > timing.warn || (nearest !== null && dist <= engageRange + 42)) {
          ally.cooldown--;
          if (ally.cooldown === timing.warn) {
            ally.attackStyle = nextAttackStyle(ally.kind, ally.attackStyle, ally.id + ally.age);
          }
        }
      }

      const shouldStrike = ally.cooldown === 0 && nearest !== null && dist <= engageRange;
      if (shouldStrike) {
        const style = ally.attackStyle;
        ally.strikeAge = 1;
        ally.strikesDone++;
        ally.cooldown = ally.interval;

        // Distinct strike movement & hitbox feel per shikigami / Rika variant!
        if (ally.kind === 'dogs') {
          if (style === 1) ally.x = clamp(ally.x + ally.facing * 44, LEFT, RIGHT);
          else if (style === 2) ally.x = clamp(ally.x + ally.facing * 52, LEFT, RIGHT);
          else if (style === 3) ally.x = clamp(nearest.x - ally.facing * 18, LEFT, RIGHT);
        } else if (ally.kind === 'dogs-white') {
          if (style === 0 || style === 2) ally.x = clamp(ally.x + ally.facing * 48, LEFT, RIGHT);
          else if (style === 1) {
            // Phantom Twin-Dash Flank: streak PAST the enemy and spin around behind them!
            ally.x = clamp(nearest.x + ally.facing * 60, LEFT, RIGHT);
            ally.facing = ally.facing === 1 ? -1 : 1;
          } else {
            ally.x = clamp(nearest.x - ally.facing * 20, LEFT, RIGHT);
          }
        } else if (ally.kind === 'nue' && style === 2) {
          ally.x = clamp(ally.x + ally.facing * 64, LEFT, RIGHT);
        } else if (ally.kind === 'rika' && style === 1) {
          ally.x = clamp(ally.x + ally.facing * 46, LEFT, RIGHT);
        }

        const baseRange = Math.max(72, Math.min(ally.range * 0.5, 206));
        const range =
          (ally.kind === 'nue' && style === 1) || (ally.kind === 'dogs-white' && style === 2) || (ally.kind === 'rika' && style === 2)
            ? baseRange * 1.32
            : baseRange;
        const area = around(ally.x, FLOOR - 180, range, 186);
        const dmgScale = ally.kind === 'dogs' && style === 0 ? 1.12 : ally.kind === 'rika' && style === 2 ? 1.18 : ally.kind === 'dogs-white' ? 0.88 : 1;
        const push =
          ally.kind === 'elephant'
            ? ally.facing * 56
            : ally.kind === 'rika'
              ? ally.facing * (style === 2 ? 52 : style === 0 ? 44 : 32)
              : ally.kind === 'toad' || (ally.kind === 'dogs-white' && style === 1)
                ? 0
                : ally.kind === 'dogs' && style === 0
                  ? ally.facing * 44
                  : ally.kind === 'dogs-white' && style === 2
                    ? ally.facing * 36
                    : ally.facing * 24;
        const stun =
          ally.kind === 'rabbits'
            ? 30
            : ally.kind === 'serpent'
              ? 42
              : ally.kind === 'rika'
                ? style === 2
                  ? 28
                  : 22
                : ally.kind === 'dogs' && style === 3
                  ? 24
                  : ally.kind === 'nue' && style === 1
                    ? 22
                    : 14;
        const power =
          ally.kind === 'elephant' || (ally.kind === 'dogs' && (style === 0 || style === 3)) || (ally.kind === 'rika' && style !== 1) ? 'heavy' : 'medium';

        this.hitArea(area, ally.damage * dmgScale, ally.color, push, stun, {
          power,
          source: 'summon',
          direction: ally.facing,
          skillId: ally.skillId,
        });
        if (ally.kind === 'toad' && Math.abs(nearest.x - ally.x) < range) {
          nearest.x = clamp(toward(nearest.x, player.x, 54), LEFT, RIGHT);
        }
        this.effect(
          {
            ...area,
            kind: 'impact',
            summon: ally.kind,
            attackStyle: style,
            color: ally.color,
            progress: 0,
            facing: ally.facing,
          },
          isHunter ? 24 : 16,
        );
      }
    }
    this.companions = this.companions.filter((ally) => ally.vanishAge === undefined || ally.vanishAge < SUMMON_VANISH_FRAMES);
  }

  private tickDomain(field: Extract<Field, { kind: 'domain' }>): void {
    const { player } = this.state;
    const shape = gojoDomainSize(field.radius, field.age);
    const victims = this.units.filter((target) => target.hp > 0 && gojoDomainTouches(shape, field.x, field.y, enemyBox(target)));

    // Keep all enemies inside Unlimited Void frozen in cognitive stasis with zero knockback!
    if (field.age < GOJO_DOMAIN_IMPACT_START) {
      for (const target of victims) {
        target.stun = Math.max(target.stun, 14);
        target.move = null;
        target.pose = 'hurt';
      }
    }

    // Phase 4: 黑白裂隙奇点空间瞬身连斩 (7 high-speed instant-blink slashes across the Void!)
    if ((GOJO_DOMAIN_SLASH_FRAMES as readonly number[]).includes(field.age)) {
      const idx = field.slashIndex++;
      const angles = [-0.46, 0.42, -0.18, 0.62, -0.58, 0.24, -0.34] as const;
      const edge = this.state.phase === 'gate' ? RIGHT - 60 : GATE - 68;
      const focus = victims.length > 0 ? victims[idx % victims.length] : undefined;
      const targetX = focus?.x ?? clamp(field.originX + (idx % 2 === 0 ? 1 : -1) * (110 + (idx % 3) * 45), LEFT + 40, edge);
      const targetY = focus !== undefined ? focus.y - CURSES[focus.kind].height * 0.52 : FLOOR - 68 - (idx % 3) * 18;
      const side: Facing = idx % 2 === 0 ? -1 : 1;
      const fromX = player.x;
      const fromY = player.y;
      const toX = clamp(targetX + side * 68, LEFT + 24, edge);
      const toY = FLOOR - (idx % 3 === 1 ? 34 : idx % 3 === 2 ? 16 : 0);

      player.x = toX;
      player.y = toY;
      player.grounded = toY >= FLOOR;
      player.facing = facingOf(targetX - toX);

      field.slashes.push({
        fromX,
        fromY,
        toX,
        toY,
        x: targetX,
        y: targetY,
        angle: angles[idx % angles.length] ?? -0.4,
        length: 250 + (idx % 3) * 58,
        born: field.age,
      });
      field.visual.domainSlashes = [...field.slashes];
      this.cues.push({ kind: 'technique', cue: 'domain-slash' });

      for (const target of victims) {
        this.hitEnemy(target, field.damage * 0.08, field.color, 0, 22, {
          power: 'medium',
          source: 'skill',
          direction: facingOf(target.x - toX),
          skillId: field.skillId,
          penetrate: true,
        });
      }
      return;
    }

    // Phase 5: 纯白黑墨冲击帧 Finisher (snap Gojo cleanly back to grounded stance & trigger massive burst!)
    if (field.age === GOJO_DOMAIN_IMPACT_START) {
      player.x = clamp(field.originX, LEFT + 12, this.state.phase === 'gate' ? RIGHT : GATE - 48);
      player.y = this.landingHeight(player.x, FLOOR);
      player.grounded = true;
      player.vx = 0;
      player.vy = 0;
      player.facing = field.originFacing;
      this.cues.push({ kind: 'technique', cue: 'domain-finisher' });

      for (const target of victims) {
        this.hitEnemy(target, field.damage * 0.44, '#ffffff', 0, 38, {
          power: 'heavy',
          ultimate: true,
          source: 'skill',
          direction: facingOf(target.x - field.x),
          skillId: field.skillId,
          penetrate: true,
        });
      }
    }
  }

  private tickFields(): void {
    for (const field of this.fields) {
      if (field.kind === 'domain') {
        this.tickDomain(field);
        field.age++;
        continue;
      }
      const area = around(field.x, field.y - 150, field.radius, 165);
      const global = field.skillId === 'gojo-blue';
      const pull = field.kind === 'pull';
      const blueCollapseFrame = field.life - 10;
      const isUltimateSwarm = field.skillId === 'megumi-combination' || field.skillId === 'yuta-domain';
      const finisherFrame = isUltimateSwarm ? Math.round(field.life * 0.74) : -1;
      const pulse = field.age % (pull ? 12 : isUltimateSwarm ? 24 : 29) === 0;
      if (field.age === finisherFrame) {
        this.cues.push({ kind: 'technique', cue: 'domain-finisher' });
      }
      for (const target of this.units) {
        if (target.hp <= 0 || (!global && !intersects(area, enemyBox(target)))) continue;
        if (pull && (!global || field.age < blueCollapseFrame)) {
          const boss = this.isBoss(target);
          if (global || !boss) {
            const step = global ? (boss ? Math.max(3.2, Math.abs(target.x - field.x) * 0.075) : Math.max(7.2, Math.abs(target.x - field.x) * 0.16)) : 4.8;
            target.x = toward(target.x, field.x, step);
          }
        }
        if (global && field.age === blueCollapseFrame) {
          // Explosive Blue collapse & high launch (吸扯击飞)!
          const launchDir: Facing = target.x === field.x ? field.facing : facingOf(target.x - field.x);
          this.hitEnemy(target, field.damage * 0.48, '#8ae8ff', 0, 18, {
            power: 'heavy',
            source: 'skill',
            direction: launchDir,
            skillId: field.skillId,
          });
          this.knockDown(target, launchDir, 68, 10.4);
          continue;
        }
        if (field.age === finisherFrame) {
          const outDir: Facing = target.x === field.x ? field.facing : facingOf(target.x - field.x);
          this.hitEnemy(target, field.damage * 0.42, field.color, outDir * 68, 30, {
            power: 'heavy',
            ultimate: true,
            source: 'skill',
            direction: outDir,
            skillId: field.skillId,
            penetrate: true,
          });
          if (target.hp > 0 && field.skillId === 'megumi-combination') this.knockDown(target, outDir, 62, 8.8);
          continue;
        }
        if (pulse && (!global || field.age < blueCollapseFrame) && (!isUltimateSwarm || field.age < finisherFrame)) {
          this.hitEnemy(target, field.damage * (pull ? 0.2 : isUltimateSwarm ? 0.22 : 0.34), field.color, 0, 14, {
            power: isUltimateSwarm ? 'medium' : 'light',
            source: 'skill',
            direction: facingOf(target.x - field.x),
            skillId: field.skillId,
          });
        }
        if (global && target.hp <= 0 && target.knockdown === undefined) {
          this.knockDown(target, field.facing, 62, 9.6);
        }
      }
      if (global && field.age === blueCollapseFrame) {
        const orbX = field.x;
        const orbY = clamp(field.y - 148, 128, FLOOR - 132);
        const chargingRed = this.state.player.pose?.skill?.id === 'gojo-red';
        const orbVisual = this.effect(
          {
            x: orbX - 56,
            y: orbY - 56,
            w: 112,
            h: 112,
            kind: 'orb',
            color: field.color,
            facing: field.facing,
            skillId: 'gojo-blue-orb',
            castOrigin: { x: orbX, y: orbY },
            enhanced: chargingRed,
            progress: 0,
          },
          GOJO_BLUE_ORB_LINGER,
        );
        this.activeBlueOrb = { x: orbX, y: orbY, visual: orbVisual };
        this.blueLinkUntil = Math.max(this.blueLinkUntil, this.state.frame + GOJO_BLUE_ORB_LINGER);
      }
      field.age++;
    }
    this.fields = this.fields.filter((field) => field.age < field.life);
  }

  private hitArea(area: Box, amount: number, color: string, push: number, stun: number, hit: HitDetails): void {
    for (const target of this.units) {
      if (target.hp > 0 && intersects(area, enemyBox(target))) this.hitEnemy(target, amount, color, push, stun, hit);
    }
  }

  private hitEnemy(target: EnemyUnit, amount: number, color: string, push: number, stun: number, hit: HitDetails): boolean {
    const contactX = target.x;
    const boss = this.isBoss(target);
    const recovering = boss && target.pose === 'recover' && target.move !== null;
    const recoveryBonus = recovering ? Math.max(hit.source === 'normal' ? 0.25 : 0, CURSES[target.kind].recoveryBonus ?? 0) : 0;
    const technique = hit.source === 'skill' || hit.source === 'summon';
    const output = technique ? TECHNIQUE_DAMAGE_SCALE * (1 + this.upgradeRank('output') * 0.12) : 1;
    const rate = hit.rupture === true ? 1 : (this.state.frame < this.buffUntil ? 1.3 : 1) * (1 + recoveryBonus) * output;
    if (boss && (this.state.config.mode === 'duel' || this.state.config.mode === 'endless') && this.tryBossEvade(target, amount, rate, push, hit)) {
      return false;
    }
    const damage = amount === 0 ? 0 : Math.max(1, Math.round(amount * rate));
    target.hp = Math.max(0, target.hp - damage);
    const interrupt = !boss || hit.penetrate === true || stun >= 100 || (target.pose === 'recover' && recoveryBonus === 0);
    if (interrupt) {
      target.stun = Math.max(target.stun, boss && hit.penetrate !== true ? Math.floor(stun * 0.36) : stun);
      target.move = null;
      target.pose = 'hurt';
      target.timer = 0;
      target.dashTimer = 0;
      delete target.guard;
      delete target.attackProgress;
      target.delay = Math.max(target.delay, 7);
    }
    const resistance = !boss || hit.penetrate === true ? 1 : hit.launch === undefined ? 0.22 : 0.12;
    let appliedKbPx = 0;
    if (push !== 0 && target.knockdown === undefined) {
      const distance = clamp(push * resistance, -80, 80);
      appliedKbPx = Math.abs(distance);
      // Velocity-decay knockback model: v0 = distance * (1 - friction), decays geometrically per tick!
      target.kbVx = distance * (1 - KB_FRICTION);
    }
    if (target.knockdown === undefined && !boss && hit.launch !== undefined && target.hp > 0) {
      target.launch = { speed: hit.launch.speed, bounced: false };
      target.vy = -hit.launch.lift;
    }
    if (damage > 0) {
      const targetBox = enemyBox(target);
      const isCrit = hit.crit === true || recovering;
      this.registerHit({
        power: hit.power,
        source: hit.source,
        direction: hit.direction,
        ...(hit.skillId === undefined ? {} : { skillId: hit.skillId }),
        ...(hit.periodic === true ? { periodic: true } : {}),
        ...(isCrit ? { crit: true as const } : {}),
        ...(hit.ultimate === true ? { ultimate: true as const } : {}),
        ...(appliedKbPx > 0 ? { knockbackPx: appliedKbPx } : {}),
        x: contactX,
        y: targetBox.y + targetBox.h * 0.42,
        outgoing: true,
        amount: damage,
        targetId: target.id,
        targetKind: target.kind,
      });
      this.effect(
        {
          x: contactX - 23,
          y: targetBox.y + targetBox.h * 0.3,
          w: 46,
          h: 44,
          kind: 'impact',
          color,
          facing: hit.direction,
          progress: 0,
          amount: damage,
        },
        target.hp === 0 ? 29 : 20,
      );
      if (target.hp === 0) this.recordEndlessDefeat(target, boss, hit.rupture === true);
    }
    this.maybeTriggerBossPhase2(target, boss);
    return true;
  }

  private triggerBossTaunt(target: EnemyUnit, tag: '格挡' | '瞬移'): void {
    if (target.hp <= 0 || !isBossTechniqueSource(target.kind)) return;
    const existing = this.state.bossTaunt;
    if (existing !== undefined && existing.enemyId === target.id && this.state.frame - existing.frame < 36) return;
    const id = this.tauntNextId++;
    this.state.bossTaunt = {
      id,
      enemyId: target.id,
      kind: target.kind,
      text: pickBossTaunt(target.kind, id + this.state.frame),
      tag,
      frame: this.state.frame,
      duration: 96,
    };
    this.cues.push({ kind: 'bossTaunt', bossId: target.kind });
  }

  private tryBossEvade(target: EnemyUnit, amount: number, rate: number, push: number, hit: HitDetails): boolean {
    if (hit.unblockable === true) return false;
    const { player, cameraX } = this.state;
    const duelMode = this.state.config.mode === 'duel';
    const bossColor = CURSES[target.kind].color;
    const targetBox = enemyBox(target);
    const applyGuard = () => {
      const chip = amount === 0 ? 0 : Math.max(1, Math.round(amount * rate * 0.22));
      target.hp = Math.max(0, target.hp - chip);
      if (push !== 0) {
        target.kbVx = clamp(push * 0.12, -16, 16) * (1 - KB_FRICTION);
      }
      if (chip > 0) {
        this.registerHit({
          power: 'light',
          source: hit.source,
          direction: hit.direction,
          ...(hit.skillId === undefined ? {} : { skillId: hit.skillId }),
          x: target.x,
          y: targetBox.y + targetBox.h * 0.42,
          outgoing: true,
          amount: chip,
          targetId: target.id,
          targetKind: target.kind,
        });
      }
      this.effect(
        {
          ...around(target.x + target.facing * 18, targetBox.y + targetBox.h * 0.48, 38, 92),
          kind: 'guard',
          color: bossColor,
          facing: target.facing,
          progress: 0,
          label: '格挡',
          ...(chip > 0 ? { amount: chip } : {}),
        },
        18,
      );
      this.cues.push({ kind: 'guard' });
      this.triggerBossTaunt(target, '格挡');
      if (target.hp === 0) this.recordEndlessDefeat(target, true, hit.rupture === true);
      this.maybeTriggerBossPhase2(target, true);
    };

    // Already actively guarding: mitigate incoming hit cleanly without stagger.
    if ((target.guard ?? 0) > 0) {
      applyGuard();
      return true;
    }

    const canEvade =
      (hit.source === 'skill' || hit.source === 'summon') &&
      hit.periodic !== true &&
      target.hp > 0 &&
      target.evadeCooldown === 0 &&
      target.pose !== 'recover' &&
      target.stun === 0 &&
      target.knockdown === undefined &&
      target.launch === null;
    if (!canEvade) return false;

    const isUlt =
      hit.ultimate === true ||
      hit.skillId === 'gojo-domain' ||
      hit.skillId === 'yuta-domain' ||
      hit.skillId === 'megumi-domain' ||
      hit.skillId === 'megumi-combination' ||
      hit.skillId === 'geto-uzumaki';
    const chance = duelMode ? (isUlt ? 0.2 : target.phase === 2 ? 0.4 : 0.3) : isUlt ? 0.16 : target.phase === 2 ? 0.3 : 0.24;
    if (Math.random() >= chance) return false;

    target.evadeCooldown = duelMode ? (target.phase === 2 ? 95 : 125) : target.phase === 2 ? 115 : 145;
    target.move = null;
    target.dashTimer = 0;
    delete target.attackProgress;
    target.pose = 'move';
    target.timer = 0;
    target.delay = Math.max(target.delay, duelMode ? 18 : 26);

    const blinkChance = target.kind === 'sukuna' || target.kind === 'mahito' ? 0.65 : target.kind === 'kenjaku' ? 0.55 : 0.38;
    if (!isUlt && Math.random() < blinkChance) {
      const oldX = target.x;
      const minX = Math.max(LEFT + 54, cameraX + 48);
      const maxX = Math.min(GATE - 110, cameraX + VIEW - 48);
      const behind = player.x - player.facing * 150;
      const rawDest = behind >= minX && behind <= maxX ? behind : player.x + player.facing * 175;
      const blinkX = clamp(rawDest, minX, maxX);
      target.x = blinkX;
      target.facing = facingOf(player.x - target.x);
      target.blinkFrom = { x: oldX, age: 0 };
      target.dashFrames = 14;
      this.effect({ ...around(oldX, FLOOR - 90, 46, 108), kind: 'burst', color: bossColor, facing: target.facing, progress: 0, label: '瞬移' }, 18);
      this.effect({ ...around(blinkX, FLOOR - 90, 42, 98), kind: 'burst', color: bossColor, facing: target.facing, progress: 0 }, 15);
      this.cues.push({ kind: 'bossDodge' });
      this.triggerBossTaunt(target, '瞬移');
      return true;
    }

    target.guard = 26;
    target.facing = facingOf(player.x - target.x);
    applyGuard();
    return true;
  }

  private maybeTriggerBossPhase2(target: EnemyUnit, boss: boolean): void {
    if (target.hp > 0 && boss && target.phase === 1 && target.hp <= target.maxHp * BOSS_SECOND_PHASE_HP) {
      this.cues.push({ kind: 'bossPhase' });
      target.phase = 2;
      target.stun = 0;
      target.move = null;
      target.dashTimer = 0;
      delete target.guard;
      target.delay = BOSS_SECOND_PHASE_DELAY;
      target.sequence = 0;
      target.pose = 'recover';
      delete target.attackProgress;
      this.show(`${this.state.endless === undefined ? this.stage.bossName : CURSES[target.kind].name} · 第二阶段`, 125);
      this.effect(
        {
          ...around(target.x, target.y - 140, 101, 147),
          kind: 'burst',
          color: this.state.endless === undefined ? this.stage.color : CURSES[target.kind].color,
          progress: 0,
          facing: target.facing,
        },
        35,
      );
    }
  }

  private registerHit(hit: Omit<BattleHit, 'sequence' | 'frame'>): void {
    this.hits.push({ ...hit, heroId: this.state.config.heroId, sequence: ++this.hitSequence, frame: this.state.frame });
  }

  private isBoss(unit: Enemy): boolean {
    if (this.state.config.mode === 'duel') return unit.kind === (this.state.config.duelBoss ?? this.stage.boss);
    return this.state.endless === undefined ? this.state.room === 1 && unit.kind === this.stage.boss : unit.kind === this.state.endless.boss;
  }

  private upgradeRank(id: UpgradeId): number {
    return this.state.endless?.upgrades[id] ?? 0;
  }

  private skillCooldown(skill: Skill): number {
    return endlessSkillCooldown(skill.cooldown, this.upgradeRank('refinement'));
  }

  private skillCost(skill: Skill): number {
    return endlessSkillCost(skill.cost, this.upgradeRank('efficiency'));
  }

  private recordEndlessDefeat(target: EnemyUnit, boss: boolean, ruptured: boolean): void {
    const { endless, player, phase } = this.state;
    if (endless === undefined || phase !== 'fight') return;
    endless.kills++;
    endless.score += boss ? 700 : 100;
    player.hp = Math.min(player.maxHp, player.hp + 3 * this.upgradeRank('reverse'));
    const rupture = this.upgradeRank('rupture');
    if (ruptured || rupture === 0) return;
    const region = around(target.x, target.y - 147, 96, 155);
    const color = '#e168b9';
    const direction = facingOf(target.x - player.x);
    this.effect({ ...region, color, facing: direction, kind: 'burst', progress: 0 }, 24);
    this.hitArea(region, 14 * rupture, color, 0, 7, { power: 'medium', source: 'skill', direction, rupture: true });
  }

  private prepareEndlessWave(wave: number): void {
    this.spawnIn = wave === 1 ? 42 : 56;
    this.state.wavesRemaining = 1;
    this.show(`第 ${String(wave)} 波即将来袭`, this.spawnIn);
    this.saveCheckpoint();
  }

  private saveCheckpoint(): void {
    const { config, endless, frame, phase, player } = this.state;
    if (this.onCheckpoint === undefined || endless === undefined || this.endlessRandom === undefined || phase !== 'fight') return;
    this.onCheckpoint({
      version: 1,
      heroId: config.heroId,
      stageId: config.stageId,
      loadout: config.loadout.map(({ id }) => id),
      randomState: this.endlessRandom.snapshot(),
      wave: endless.wave,
      choices: [...endless.choices],
      upgrades: { ...endless.upgrades },
      kills: endless.kills,
      score: endless.score,
      frame,
      hp: player.hp,
      energy: player.energy,
      cooldowns: [...player.cooldowns],
      x: player.x,
      facing: player.facing,
    });
  }

  private nextEndlessWave(): void {
    const { endless } = this.state;
    if (endless === undefined) return;
    endless.wave++;
    endless.boss = null;
    endless.choices = [];
    this.prepareEndlessWave(endless.wave);
  }

  private updateEndless(): void {
    const { endless, player } = this.state;
    const random = this.endlessRandom;
    if (endless === undefined || random === undefined) return;
    const { wave } = endless;
    if (this.spawnIn > 0) {
      if (--this.spawnIn === 0) this.spawnEndlessWave(wave, random);
      return;
    }
    if (endless.cleared < wave) {
      const bossCleared = endless.boss !== null;
      endless.cleared = wave;
      endless.score += 60 + 40 * wave;
      this.cues.push({ kind: 'reward' });
      player.hp = Math.min(player.maxHp, player.hp + (bossCleared ? Math.ceil(player.maxHp * 0.2) : 6));
      player.energy = Math.min(player.maxEnergy, player.energy + (bossCleared ? 14 : 4));
      const fade = this.visuals.reduce(
        (remaining, effect) =>
          isLimitlessSkill(effect.skillId) || (effect.skillId !== undefined && CINEMATIC_WAIT_SKILLS.has(effect.skillId))
            ? Math.max(remaining, effect.life - effect.age)
            : remaining,
        8,
      );
      this.endlessRewardAt = Math.max(this.state.frame + fade, this.cinematicUntil);
    }
    if (this.state.frame < this.endlessRewardAt || player.movement?.kind === 'blue-land') return;
    endless.choices = offersUpgrade(wave) ? rollUpgrades(endless.upgrades, wave, random) : [];
    if (endless.choices.length === 0) {
      this.nextEndlessWave();
      return;
    }
    this.cast = null;
    this.holdFrames = 0;
    this.jumpBuffer = 0;
    this.show('试炼清场 · 选择一项强化', 1);
    this.saveCheckpoint();
  }

  private spawnEndlessWave(wave: number, random: () => number): void {
    const { endless, player } = this.state;
    if (endless === undefined) return;
    const { boss, enemies, healthScale, damageScale } = endlessEncounter(wave, random);
    this.endlessHealthScale = healthScale;
    this.endlessDamageScale = damageScale;
    endless.boss = boss;
    this.state.wavesRemaining = 0;
    for (const [index, kind] of enemies.entries()) {
      const offset = (kind === boss ? 244 : 186) + index * 39;
      const facing = (index + wave) % 2 === 0 ? 1 : -1;
      const min = LEFT + 54;
      const max = GATE - 110;
      const ahead = player.x + offset * facing;
      const spawnX = ahead < min || ahead > max ? player.x - offset * facing : ahead;
      this.spawn(kind, clamp(spawnX, min, max));
    }
    const label = `第 ${String(wave)} 波`;
    this.show(boss === null ? label : `${label} · ${CURSES[boss].name}`, 98);
  }

  private updateFight(): void {
    const state = this.state;
    const hazards: Hazard[] = [];
    for (const unit of this.units) if (unit.hp > 0) this.tickEnemy(unit, hazards);
    if (state.endless !== undefined && !this.units.some((unit) => unit.hp > 0)) this.projectiles = [];
    else this.tickProjectiles(hazards);
    for (const unit of this.units) {
      if (unit.hp > 0 || unit.knockdown === undefined) continue;
      this.knockedOut.push({ actor: unit, start: state.frame });
    }
    this.units = this.units.filter((unit) => unit.hp > 0);
    state.hazards = hazards;
    if (this.units.length > 0 || state.phase !== 'fight') return;
    if (state.config.mode === 'duel') {
      const ultWait = this.unlimitedPurple === undefined ? 0 : Math.max(0, UNLIMITED_PURPLE_TOTAL_FRAMES - this.unlimitedPurple.age) + 6;
      if (this.pendingGate === 0) {
        this.pendingGate = state.frame + Math.max(36, ultWait);
        state.hazards = [];
        this.projectiles = [];
        this.show('决斗胜利！', 60);
      } else if (ultWait > 0) {
        this.pendingGate = Math.max(this.pendingGate, state.frame + ultWait);
      }
      if (state.frame >= this.pendingGate) state.phase = 'won';
      return;
    }
    if (state.endless !== undefined) {
      this.updateEndless();
      return;
    }
    if (state.room === 0 && this.mobWave < this.stage.waves.length) {
      this.spawnIn--;
      if (this.spawnIn === 0) this.spawnWave();
      return;
    }
    if (state.room === 1 && this.mobWave === 0) {
      this.spawnIn--;
      if (this.spawnIn === 0) this.spawnWave();
      return;
    }
    const ultWait = this.unlimitedPurple === undefined ? 0 : Math.max(0, UNLIMITED_PURPLE_TOTAL_FRAMES - this.unlimitedPurple.age) + 6;
    if (this.pendingGate === 0) this.pendingGate = state.frame + Math.max(33, ultWait);
    else if (ultWait > 0) this.pendingGate = Math.max(this.pendingGate, state.frame + ultWait);
    if (state.frame >= this.pendingGate) {
      state.phase = 'gate';
      this.cues.push({ kind: 'gate' });
      state.hazards = [];
      this.projectiles = [];
      this.show(state.room === 0 ? '结界解除 · 从右侧进入首领区' : '祓除成功 · 向右离开结界', 170);
      this.effect(
        {
          x: GATE - 20,
          y: FLOOR - 132,
          w: 46,
          h: 134,
          kind: 'gate',
          color: this.stage.color,
          progress: 0,
          facing: 1,
        },
        61,
      );
    }
  }

  private spawnWave(): void {
    const { player, room } = this.state;
    const targets = room === 1 ? [this.stage.boss] : (this.stage.waves[this.mobWave] ?? []);
    this.mobWave++;
    this.pendingGate = 0;
    this.spawnIn = 48;
    this.state.wavesRemaining = room === 0 ? Math.max(0, this.stage.waves.length - this.mobWave) : 0;
    for (const [index, kind] of targets.entries()) {
      const offset = 230 + index * 143;
      const direction = player.x > 1200 && index % 2 === 0 ? -1 : 1;
      this.spawn(kind, room === 1 ? 1160 : clamp(player.x + direction * offset, LEFT + index * 37, GATE - 130 - index * 93));
    }
    if (room === 1) this.show(this.stage.bossName, 112);
  }

  private spawn(kind: EnemyKind, x: number): void {
    const stats = CURSES[kind];
    const rank = ['school', 'kyoto', 'shibuya', 'culling', 'shrine'].indexOf(this.state.config.stageId);
    const duelBoss = this.state.config.mode === 'duel' && kind === (this.state.config.duelBoss ?? this.stage.boss);
    const scale = duelBoss ? DUEL_BOSS_HP_SCALE : this.state.endless === undefined ? (kind === this.stage.boss ? 1 : 1 + rank * 0.15) : this.endlessHealthScale;
    const health = Math.round(stats.hp * scale);
    this.units.push({
      id: this.nextId++,
      kind,
      x,
      y: FLOOR,
      facing: facingOf(this.state.player.x - x),
      hp: health,
      maxHp: health,
      vx: 0,
      vy: 0,
      pose: 'move',
      timer: 0,
      phase: 1,
      stun: 0,
      delay: 18,
      sequence: 0,
      move: null,
      launch: null,
      kbVx: 0,
      evadeCooldown: 0,
      dashCooldown: 45,
      dashTimer: 0,
      dashVx: 0,
      normalStreak: 0,
      normalStreakUntil: 0,
    });
    if (isBossTechniqueSource(kind) && this.state.config.mode !== 'duel') {
      this.queueEntrance('boss', kind);
    }
  }

  private passGate(): void {
    const state = this.state;
    if (state.room === 1) {
      state.phase = 'won';
      return;
    }
    state.room = 1;
    state.phase = 'fight';
    state.platforms = [];
    state.cameraX = 0;
    state.player.x = 105;
    state.player.y = FLOOR;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.grounded = true;
    state.player.facing = 1;
    state.player.pose = null;
    delete state.player.movement;
    state.hazards = [];
    delete state.bossCue;
    delete state.bossTaunt;
    delete state.entranceCue;
    this.entranceQueue = [];
    this.visuals = [];
    this.followThroughs = [];
    this.fields = [];
    this.companions = [];
    this.units = [];
    this.knockedOut = [];
    delete state.knockedOut;
    this.projectiles = [];
    this.cast = null;
    this.dashFrames = 0;
    this.blueLinkUntil = 0;
    this.blueWave = undefined;
    this.activeBlueOrb = undefined;
    this.redWave = undefined;
    this.purpleWave = undefined;
    this.unlimitedPurple = undefined;
    this.dragonWave = undefined;
    this.swordRain = undefined;
    this.yutaTempest = undefined;
    this.mobWave = 0;
    this.pendingGate = 0;
    this.spawnIn = 36;
    this.show('首领战 · 注意地面的咒力预兆。', 120);
  }

  private tickEnemy(unit: EnemyUnit, hazards: Hazard[]): void {
    const { player, cameraX } = this.state;
    unit.timer++;
    const priorVelocity = unit.vx;
    unit.vx = 0;
    if (unit.evadeCooldown > 0) unit.evadeCooldown--;
    if (unit.dashCooldown > 0) unit.dashCooldown--;
    if (unit.guard !== undefined) {
      if (unit.guard <= 1) delete unit.guard;
      else unit.guard--;
    }
    if (unit.dashFrames !== undefined) {
      if (unit.dashFrames <= 1) delete unit.dashFrames;
      else unit.dashFrames--;
    }
    if (unit.blinkFrom !== undefined) {
      unit.blinkFrom.age++;
      if (unit.blinkFrom.age >= 14) delete unit.blinkFrom;
    }
    this.tickWindDamage(unit);
    if (unit.hp <= 0) return;
    if (unit.knockdown !== undefined && unit.knockdownPath !== undefined) {
      unit.kbVx = 0;
      const { direction, duration, age } = unit.knockdown;
      const pose = knockdownPose(direction, age + 1, duration);
      const position = knockdownPosition(unit.knockdownPath, pose, unit.x);
      unit.vx = position.x - unit.x;
      unit.vy = position.y - unit.y;
      unit.x = position.x;
      unit.y = position.y;
      unit.pose = 'hurt';
      unit.stun = Math.max(0, unit.stun - 1);
      if (pose.age < pose.duration) {
        unit.knockdown = pose;
      } else {
        delete unit.knockdown;
        delete unit.knockdownPath;
        unit.pose = 'move';
      }
      return;
    }
    if (unit.launch) {
      unit.kbVx = 0;
      this.tickEnemyLaunch(unit, unit.launch);
      return;
    }
    if (Math.abs(unit.kbVx) > 0.35) {
      const previous = unit.x;
      unit.x = clamp(previous + unit.kbVx, LEFT, ENEMY_RIGHT);
      unit.vx = unit.x - previous;
      unit.kbVx *= KB_FRICTION;
      if (Math.abs(unit.kbVx) <= 0.35) unit.kbVx = 0;
      if (unit.pose === 'hurt') {
        if (unit.stun > 0) unit.stun--;
        return;
      }
    } else {
      unit.kbVx = 0;
    }
    if (unit.stun > 0) {
      unit.stun--;
      return;
    }
    if ((unit.guard ?? 0) > 0) {
      unit.pose = 'move';
      delete unit.attackProgress;
      return;
    }
    if (unit.dashTimer > 0) {
      const previous = unit.x;
      unit.x = clamp(previous + unit.dashVx, LEFT, GATE - 95);
      unit.vx = unit.x - previous;
      unit.facing = facingOf(player.x - unit.x);
      unit.pose = 'move';
      delete unit.attackProgress;
      unit.dashFrames = Math.max(unit.dashFrames ?? 0, 2);
      unit.dashTimer--;
      if (Math.abs(player.x - unit.x) <= 92) {
        unit.dashTimer = 0;
        unit.delay = Math.max(unit.delay, this.state.config.mode === 'duel' ? 14 : 22);
      }
      return;
    }
    if (unit.move !== null) {
      this.tickStrike(unit, unit.move, hazards);
      return;
    }
    const stats = CURSES[unit.kind];
    const dx = player.x - unit.x;
    const range = stats.reach;
    const boss = this.isBoss(unit);
    const visible = unit.x >= cameraX + 16 && unit.x <= cameraX + VIEW - 16;
    const opening = boss && unit.sequence === 0;
    const castReach = opening && visible && isBossTechniqueSource(unit.kind) ? Math.max(range, bossOpeningReach[unit.kind]) : range;
    if (!boss || Math.abs(dx) > Math.max(12, stats.width * 0.18)) unit.facing = facingOf(dx);
    unit.pose = 'move';
    delete unit.attackProgress;
    if (unit.delay > 0) unit.delay--;
    // Boss gap-close dash or flash-step when far away instead of slowly walking across the arena.
    if (boss && unit.dashCooldown === 0 && Math.abs(dx) > 155) {
      const duelMode = this.state.config.mode === 'duel';
      unit.dashCooldown = duelMode ? (unit.phase === 2 ? 108 : 142) : 175;
      const canFlashStep =
        (duelMode || unit.phase === 2) &&
        Math.abs(dx) > 330 &&
        (unit.kind === 'sukuna' || unit.kind === 'mahito' || unit.kind === 'kenjaku') &&
        Math.random() < 0.24;
      if (canFlashStep) {
        const oldX = unit.x;
        const minX = Math.max(LEFT + 54, cameraX + 48);
        const maxX = Math.min(GATE - 110, cameraX + VIEW - 48);
        const dest = clamp(player.x - facingOf(dx) * 125, minX, maxX);
        unit.x = dest;
        unit.facing = facingOf(player.x - unit.x);
        unit.blinkFrom = { x: oldX, age: 0 };
        unit.dashFrames = 14;
        unit.delay = Math.max(unit.delay, duelMode ? 14 : 22);
        const bossColor = stats.color;
        this.effect({ ...around(oldX, FLOOR - 90, 40, 96), kind: 'burst', color: bossColor, facing: unit.facing, progress: 0 }, 14);
        this.effect({ ...around(dest, FLOOR - 90, 42, 98), kind: 'burst', color: bossColor, facing: unit.facing, progress: 0 }, 15);
        this.cues.push({ kind: 'bossDodge' });
        return;
      }
      const dashSpeed = unit.kind === 'sukuna' || unit.kind === 'mahito' ? 16.5 : unit.kind === 'kenjaku' || unit.kind === 'calamity' ? 14 : 12.5;
      unit.dashVx = facingOf(dx) * dashSpeed;
      unit.dashTimer = Math.min(15, Math.max(8, Math.round((Math.abs(dx) - 80) / dashSpeed)));
      unit.dashFrames = unit.dashTimer + 4;
      const previous = unit.x;
      unit.x = clamp(previous + unit.dashVx, LEFT, GATE - 95);
      unit.vx = unit.x - previous;
      unit.dashTimer--;
      this.cues.push({ kind: 'bossDodge' });
      return;
    }
    if (Math.abs(dx) <= castReach && unit.delay === 0) {
      this.beginStrike(unit);
      return;
    }
    const limit = range * (boss && Math.abs(priorVelocity) > 0.18 ? 0.74 : 0.78);
    const pace = Math.abs(dx) > limit ? ((unit.facing * stats.speed) / 60) * (unit.phase === 2 ? 1.16 : 1) : 0;
    const previous = unit.x;
    unit.x = clamp(previous + (boss ? toward(priorVelocity, pace, 0.16) : pace), LEFT, Math.max(previous, GATE - 105));
    unit.vx = unit.x - previous;
  }

  private knockDown(unit: EnemyUnit, direction: Facing, duration: number, speed: number): void {
    unit.move = null;
    unit.dashTimer = 0;
    delete unit.guard;
    unit.pose = 'hurt';
    unit.timer = 0;
    delete unit.attackProgress;
    unit.facing = direction === 1 ? -1 : 1;
    unit.knockdown = knockdownPose(direction, 0, duration);
    unit.knockdownPath = knockdownPath(unit.y, speed, this.isBoss(unit));
    unit.launch = null;
    unit.kbVx = 0;
    unit.vy = 0;
  }

  private tickKnockedOut(): void {
    if (this.knockedOut.length === 0) return;
    this.knockedOut = this.knockedOut.filter(({ start }) => this.state.frame - start < 43);
    for (const { actor } of this.knockedOut) {
      if (actor.knockdown === undefined || actor.knockdownPath === undefined) continue;
      const pose = knockdownPose(actor.knockdown.direction, actor.knockdown.age + 1, Number.POSITIVE_INFINITY);
      const { x, y } = knockdownPosition(actor.knockdownPath, pose, actor.x);
      actor.knockdown = pose;
      actor.x = x;
      actor.y = y;
    }
  }

  private publishKnockedOut(): void {
    if (this.knockedOut.length === 0) {
      delete this.state.knockedOut;
      return;
    }
    this.state.knockedOut = this.knockedOut.map(({ actor, start }) => ({ actor, age: this.state.frame - start }));
  }

  private tickWindDamage(unit: EnemyUnit): void {
    const wind = unit.windDamage;
    if (wind === undefined || this.state.frame < wind.next) return;
    wind.next += GOJO_RED_PULSE_INTERVAL;
    if (--wind.remaining === 0) delete unit.windDamage;
    this.hitEnemy(unit, wind.damage, wind.color, 0, 0, { source: 'skill', power: 'light', direction: wind.direction, skillId: 'gojo-red', periodic: true });
    if (unit.knockdown !== undefined) unit.pose = 'hurt';
  }

  private tickEnemyLaunch(unit: EnemyUnit, launch: NonNullable<EnemyUnit['launch']>): void {
    unit.vx = launch.speed;
    unit.x = clamp(unit.x + unit.vx, LEFT, ENEMY_RIGHT);
    unit.y += unit.vy;
    unit.vy += 0.82;
    launch.speed *= 0.91;
    if (unit.y < FLOOR || unit.vy <= 0) return;
    unit.y = FLOOR;
    if (!launch.bounced) {
      launch.bounced = true;
      launch.speed *= 0.35;
      unit.vy = -3.6;
      return;
    }
    unit.launch = null;
    unit.vy = 0;
    unit.vx = 0;
    unit.stun = Math.min(unit.stun, 6);
  }

  private tickStrike(unit: EnemyUnit, move: Strike, hazards: Hazard[]): void {
    const { player } = this.state;
    const at = ++move.elapsed - move.warning;
    unit.pose = at <= 0 ? 'warn' : at <= move.active ? 'hit' : 'recover';
    unit.attackProgress = at <= 0 ? move.elapsed / move.warning : at <= move.active ? at / move.active : clamp((at - move.active) / move.recovery, 0, 1);
    if (at === 1) {
      this.cues.push({ kind: 'enemyRelease', enemy: unit.kind, enemyId: unit.id, technique: move.technique, warningFrames: move.warning });
      // An interrupted opener stays next in the sequence until it fires.
      if (unit.sequence === 0 && this.isBoss(unit)) unit.sequence++;
      move.cast?.();
    }
    if (at > 0 && at <= move.active && move.trail !== undefined) {
      unit.vx = move.trail * unit.facing;
      unit.x = clamp(unit.x + unit.vx, LEFT, GATE - 86);
    }
    const playerArea = { x: player.x - PLAYER_WIDTH / 2, y: player.y - PLAYER_HEIGHT, w: PLAYER_WIDTH, h: PLAYER_HEIGHT };
    for (const zone of move.zones) {
      const activeFrame = at - zone.offset;
      if (activeFrame > zone.length) {
        const tail = activeFrame - zone.length;
        if (tail <= 9 && isBossTechniqueSource(unit.kind)) {
          hazards.push({ ...zone, active: false, afterglow: true, progress: tail / 9 });
        }
        continue;
      }
      zone.active = activeFrame > 0;
      zone.progress = zone.active ? activeFrame / zone.length : move.elapsed / (move.warning + zone.offset);
      const box = move.trail !== undefined && zone.active && zone.kind === 'slash' ? { ...zone, x: unit.x - 38, w: 76 } : zone;
      hazards.push({ ...box });
      if (zone.active && !zone.didHit && intersects(playerArea, box)) {
        zone.didHit = true;
        this.damagePlayer(move.damage, false, false, unit.facing, this.isBoss(unit) ? 'heavy' : 'medium');
      }
    }
    if (at > move.active + move.recovery) {
      unit.move = null;
      if (this.isBoss(unit)) {
        const duelMode = this.state.config.mode === 'duel';
        unit.delay = duelMode ? (move.isMelee === true ? 28 : unit.phase === 2 ? 34 : 42) : move.isMelee === true ? 36 : unit.phase === 2 ? 42 : 52;
      } else {
        unit.delay = 19;
      }
      unit.timer = 0;
      delete unit.attackProgress;
    }
  }

  private zone(area: Box, kind: Hazard['kind'], color: string, offset: number, length: number, unit: EnemyUnit, attack: number): StrikeZone {
    return {
      ...area,
      id: this.nextId++,
      kind,
      color,
      active: false,
      progress: 0,
      offset,
      length,
      didHit: false,
      source: unit.kind,
      facing: unit.facing,
      attack,
    };
  }

  private beginStrike(unit: EnemyUnit): void {
    const stats = CURSES[unit.kind];
    const phaseTwo = unit.phase === 2;
    const boss = this.isBoss(unit);
    const phaseOpening = unit.sequence === 0 && boss;
    const entry = this.describeStrike(unit, unit.sequence);
    const title = boss && entry.technique !== undefined ? bossSignatureNames[entry.technique] : undefined;
    const minCueWarning = title === '解' || title === '捌' ? 42 : 64;
    const warning = title === undefined ? entry.warning : Math.max(entry.warning, minCueWarning);
    if (!phaseOpening) unit.sequence++;
    unit.pose = 'warn';
    unit.timer = 0;
    unit.attackProgress = 0;
    const dmgScale = entry.damageScale ?? 1;
    unit.move = {
      ...entry,
      warning,
      elapsed: 0,
      damage: Math.round(stats.damage * dmgScale * (phaseTwo ? 1.14 : 1) * this.endlessDamageScale),
    };
    if (title !== undefined) this.state.bossCue = { enemyId: unit.id, title, frame: this.state.frame, warning };
    this.cues.push({ kind: 'enemyWarning', enemy: unit.kind, enemyId: unit.id, technique: entry.technique, warningFrames: warning });
  }

  private describeStrike(unit: EnemyUnit, serial: number): Omit<Strike, 'elapsed' | 'damage'> {
    const stats = CURSES[unit.kind];
    const { player } = this.state;
    if (isBossTechniqueSource(unit.kind)) {
      const plan = bossStrikePlan(
        unit.kind,
        unit.phase,
        serial,
        unit.x,
        unit.facing,
        player.x,
        {
          floor: FLOOR,
          left: LEFT,
          right: GATE - 55,
        },
        { duel: this.state.config.mode === 'duel' },
      );
      const zones = plan.zones.map(({ area, kind, color, offset, length, visualOnly }) => {
        const zone = this.zone(area, kind, color, offset, length, unit, plan.technique);
        zone.didHit = visualOnly === true;
        return zone;
      });
      const bolt = plan.bolt;
      const summon = plan.summon;
      return {
        technique: plan.technique,
        warning: plan.warning,
        active: plan.active,
        recovery: plan.recovery,
        ...(plan.trail === undefined ? {} : { trail: plan.trail }),
        ...(plan.damageScale === undefined ? {} : { damageScale: plan.damageScale }),
        ...(plan.isMelee === true ? { isMelee: true as const } : {}),
        zones,
        cast: () => {
          if (bolt !== undefined) this.fireBolt(unit, bolt.speed, bolt.width, bolt.color, plan.technique, bolt.life);
          if (summon === undefined || this.units.filter((actor) => actor.hp > 0).length >= 4) return;
          if (summon.appearance !== undefined && this.units.some((actor) => actor.hp > 0 && actor.appearance === summon.appearance)) return;
          this.spawn(summon.kind, summon.x);
          const spawned = this.units.at(-1);
          if (spawned !== undefined && summon.appearance !== undefined) spawned.appearance = summon.appearance;
        },
      };
    }
    const aim = clamp(player.x, LEFT + 46, GATE - 110);
    const line = (reach: number, height: number, length: number, color = stats.color) =>
      this.zone(front(unit.x - unit.facing * 16, FLOOR, unit.facing, reach, height), 'slash', color, 0, length, unit, serial);
    const pillar = (x: number, radius: number, delay = 0, length = 13, color = stats.color) =>
      this.zone(around(clamp(x, LEFT + radius, GATE - 58 - radius), FLOOR - 150, radius, 158), 'field', color, delay, length, unit, serial);
    const projectile =
      (speed: number, width: number, color = stats.color) =>
      () => {
        this.fireBolt(unit, speed, width, color, serial);
      };
    switch (unit.kind) {
      case 'crawler':
        return { warning: 24, active: 8, recovery: 29, zones: [line(77, 55, 8)] };
      case 'leaper':
        return { warning: 23, active: 15, recovery: 27, trail: 5.9, zones: [line(180, 78, 15)] };
      case 'sentry':
        return { warning: 35, active: 9, recovery: 34, zones: [], cast: projectile(8.1, 30) };
      case 'brute':
        return { warning: 35, active: 13, recovery: 43, trail: 5, zones: [line(151, 73, 13)] };
      case 'shade':
        return { warning: 31, active: 26, recovery: 29, zones: [line(113, 84, 11), pillar(aim, 39, 14, 12)] };
    }
  }

  private fireBolt(unit: EnemyUnit, speed: number, width: number, color: string, attack: number, life = 97): void {
    this.projectiles.push({
      id: this.nextId++,
      x: unit.x + 34 * unit.facing,
      y: FLOOR - 53,
      speed: speed * unit.facing,
      life,
      damage: Math.round(CURSES[unit.kind].damage * this.endlessDamageScale),
      color,
      width,
      source: unit.kind,
      attack,
    });
  }

  private tickProjectiles(hazards: Hazard[]): void {
    const { player } = this.state;
    const playerArea = { x: player.x - PLAYER_WIDTH / 2, y: player.y - PLAYER_HEIGHT, w: PLAYER_WIDTH, h: PLAYER_HEIGHT };
    for (const shot of this.projectiles) {
      shot.x += shot.speed;
      shot.life--;
      const area = { x: shot.x - shot.width / 2, y: shot.y - 14, w: shot.width, h: 28 };
      if (intersects(area, playerArea)) {
        const boss =
          this.state.config.mode === 'duel'
            ? (this.state.config.duelBoss ?? this.stage.boss)
            : this.state.endless === undefined
              ? this.stage.boss
              : this.state.endless.boss;
        this.damagePlayer(shot.damage, true, false, facingOf(shot.speed), shot.source === boss ? 'heavy' : 'medium');
        shot.life = 0;
      } else {
        hazards.push({
          ...area,
          id: shot.id,
          kind: 'bolt',
          color: shot.color,
          active: true,
          progress: 1,
          source: shot.source,
          facing: facingOf(shot.speed),
          attack: shot.attack,
        });
      }
    }
    this.projectiles = this.projectiles.filter((shot) => shot.life > 0 && shot.x > LEFT - 55 && shot.x < RIGHT + 55);
  }

  private damagePlayer(
    amount: number,
    projectile: boolean,
    ignoreGuard = false,
    direction: Facing = this.state.player.facing,
    power: BattleHit['power'] = 'medium',
  ): void {
    const state = this.state;
    const player = state.player;
    if (player.invulnerable > 0 && !ignoreGuard) return;
    if (!ignoreGuard && (player.guard > 0 || (projectile && state.config.heroId === 'gojo'))) {
      this.cues.push({ kind: 'guard' });
      this.effect(
        {
          x: player.x - 24,
          y: player.y - 76,
          w: 48,
          h: 48,
          kind: state.config.heroId === 'gojo' ? 'impact' : 'guard',
          color: '#8cf5ff',
          facing: direction,
          progress: 0,
          label: '无下限',
        },
        18,
      );
      return;
    }
    const ward = ignoreGuard ? 0 : this.upgradeRank('ward');
    const damage = ward === 0 ? amount : Math.max(1, Math.round((amount * (100 - 9 * ward)) / 100));
    player.hp = Math.max(0, player.hp - damage);
    player.invulnerable = 42;
    if (!ignoreGuard) {
      const skillId = player.pose?.skill?.id;
      const holdingSuperArmor = player.hp > 0 && (isLimitlessSkill(skillId) || (skillId !== undefined && SUPER_ARMOR_SKILLS.has(skillId)));
      if (!holdingSuperArmor) {
        this.stun = 11;
        player.pose = null;
        delete player.movement;
        this.dashFrames = 0;
      }
    }
    if (!ignoreGuard)
      this.registerHit({
        power,
        direction,
        source: 'enemy',
        x: player.x,
        y: player.y - 45,
        outgoing: false,
        amount: damage,
      });
    this.effect(
      {
        x: player.x - 34,
        y: player.y - 77,
        w: 68,
        h: 62,
        kind: 'hurt',
        color: '#ff4767',
        facing: player.facing,
        progress: 0,
        amount: damage,
      },
      22,
    );
    if (player.hp <= 0) {
      state.phase = 'lost';
      this.onCheckpoint?.(null);
    }
  }

  private effect(effect: Omit<Effect, 'id'>, life: number): Visual {
    const visual = { ...effect, id: this.nextId++, life, age: 0 };
    this.visuals.push(visual);
    if (this.visuals.length > 48) {
      const drop = this.visuals.findIndex(
        (item) => item.skillId !== 'gojo-domain' && item.skillId !== 'gojo-purple' && item.skillId !== 'megumi-domain' && item.skillId !== 'megumi-combination',
      );
      this.visuals.splice(drop >= 0 ? drop : 0, 1);
    }
    return visual;
  }

  private tickVisuals(): void {
    for (const effect of this.visuals) {
      effect.progress = ++effect.age / effect.life;
      if (effect.waveContact !== undefined && effect.contact !== undefined) {
        effect.waveContact.progress = clamp((effect.age - effect.contact.age) / effect.contact.duration, 0, 1);
      }
    }
    this.visuals = this.visuals.filter((effect) => effect.age < effect.life);
  }

  private publishEffects(): void {
    const summons: Effect[] = this.companions.map((ally) => {
      const timing = summonTiming(ally.kind);
      const motion = companionMotion(ally);
      const progress =
        ally.strikeAge > 0
          ? motion === 'recover'
            ? clamp((ally.strikeAge - timing.strike) / Math.max(1, timing.total - timing.strike), 0, 1)
            : clamp((ally.strikeAge - 1) / Math.max(1, timing.strike), 0, 1)
          : undefined;
      return {
        id: ally.id,
        x: ally.x - 42,
        y: ally.y - 79,
        w: 84,
        h: 79,
        kind: 'summon',
        color: ally.color,
        summon: ally.kind,
        facing: ally.facing,
        progress: ally.age / ally.life,
        skillId: ally.skillId,
        summonAnimation: {
          age: ally.age,
          motion,
          style: ally.attackStyle,
          ...(progress === undefined ? {} : { progress }),
          ...(ally.vanishAge !== undefined ? { vanishing: clamp(ally.vanishAge / SUMMON_VANISH_FRAMES, 0, 1) } : {}),
        },
      };
    });
    this.state.effects = [...this.visuals, ...summons];
  }

  private queueEntrance(side: 'hero' | 'boss', actorId: HeroId | BossId): void {
    const alreadyQueued = this.entranceQueue.some((item) => item.side === side && item.actorId === actorId);
    const alreadyActive = this.state.entranceCue?.side === side && this.state.entranceCue.actorId === actorId;
    if (!alreadyQueued && !alreadyActive) {
      this.entranceQueue.push({ side, actorId });
    }
  }

  private tickEntrance(): void {
    const state = this.state;
    if (state.entranceCue !== undefined && state.frame - state.entranceCue.frame > state.entranceCue.duration) {
      delete state.entranceCue;
    }
    if (state.entranceCue === undefined && this.entranceQueue.length > 0 && state.phase === 'fight') {
      const next = this.entranceQueue.shift();
      if (next !== undefined) {
        state.entranceCue = {
          id: this.entranceNextId++,
          side: next.side,
          actorId: next.actorId,
          frame: state.frame,
          duration: ENTRANCE_DURATION_FRAMES,
        };
        this.cues.push({ kind: 'entrance', side: next.side, actorId: next.actorId });
      }
    }
  }

  private show(notice: string, frames: number): void {
    this.state.notice = notice;
    this.noticeUntil = this.state.frame + frames;
  }
}
