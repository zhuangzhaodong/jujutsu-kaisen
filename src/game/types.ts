export const HERO_IDS = ['gojo', 'megumi', 'geto', 'yuta'] as const;
export type HeroId = (typeof HERO_IDS)[number];
export const STAGE_IDS = ['school', 'kyoto', 'shibuya', 'culling', 'shrine'] as const;
export type StageId = (typeof STAGE_IDS)[number];
export const BOSS_IDS = ['sukuna', 'mahito', 'hanami', 'kenjaku', 'calamity'] as const;
export type BossId = (typeof BOSS_IDS)[number];
export type EnemyKind = 'crawler' | 'leaper' | 'sentry' | 'brute' | 'shade' | BossId;
export type UpgradeId = 'blackFlash' | 'momentum' | 'output' | 'efficiency' | 'refinement' | 'reverse' | 'ward' | 'rupture';
export type Action = 'attack' | 'jump' | 'skill1' | 'skill2' | 'skill3' | 'skill4';
export type SkillAction = Exclude<Action, 'attack' | 'jump'>;
export const SKILL_ACTIONS = ['skill1', 'skill2', 'skill3', 'skill4'] as const;
export type Facing = -1 | 1;
export type SkillKind = 'guard' | 'pull' | 'repulse' | 'beam' | 'summon' | 'swarm' | 'ritual' | 'burst' | 'dash' | 'sweep' | 'speech' | 'heal';
export type SummonKind = 'dogs' | 'dogs-white' | 'nue' | 'serpent' | 'toad' | 'elephant' | 'rabbits' | 'mahoraga' | 'spirit' | 'rika';
export type SummonMotion = 'idle' | 'walk' | 'warn' | 'strike' | 'recover';
export type SummonAttackStyle = 0 | 1 | 2 | 3;

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Skill {
  id: string;
  name: string;
  description: string;
  kind: SkillKind;
  color: string;
  cost: number;
  cooldown: number;
  startup: number;
  active: number;
  recovery: number;
  damage: number;
  range: number;
  summon?: SummonKind;
  grounded?: boolean;
}
export interface HeroInfo {
  id: HeroId;
  name: string;
  role: string;
  description: string;
  color: string;
  hp: number;
  power: number;
  speed: number;
  attackRange: number;
  skills: readonly Skill[];
}
export interface StageInfo {
  id: StageId;
  title: string;
  subtitle: string;
  grade: string;
  boss: BossId;
  bossName: string;
  color: string;
  waves: readonly (readonly EnemyKind[])[];
  platforms: readonly Box[];
}
export interface Input {
  axis: number;
  jumpHeld: boolean;
  attackHeld: boolean;
  actions: readonly Action[];
}
export interface RunConfig {
  heroId: HeroId;
  stageId: StageId;
  loadout: readonly Skill[];
  mode?: 'endless' | 'duel';
  duelBoss?: BossId;
  seed?: number;
}
export interface EndlessState {
  wave: number;
  cleared: number;
  kills: number;
  score: number;
  boss: BossId | null;
  choices: readonly UpgradeId[];
  upgrades: Partial<Record<UpgradeId, number>>;
}
export interface Pose {
  action: Exclude<Action, 'jump'>;
  frame: number;
  startup: number;
  active: number;
  recovery: number;
  skill?: Skill;
  linked?: true;
  amplified?: true;
  combo?: number;
  targetId?: number;
}
export interface Body {
  x: number;
  y: number;
  facing: Facing;
  hp: number;
  maxHp: number;
  vx: number;
  vy: number;
}
export interface Player extends Body {
  energy: number;
  maxEnergy: number;
  grounded: boolean;
  guard: number;
  invulnerable: number;
  cooldowns: readonly number[];
  pose: Pose | null;
  movement?:
    | { kind: 'backhop' | 'crouch'; frame: number; duration: number }
    | { kind: 'step'; frame: number; duration: number; drive: number }
    | { kind: 'flyby'; frame: number; duration: number; fromX: number; toX: number; fromY: number; toY: number; approachX: number; approachFrames: number }
    | { kind: 'blue-hover'; frame: number; duration: number; fromY: number; toY: number }
    | { kind: 'blue-land'; frame: number; duration: number; fromX: number; toX: number; fromY: number; toY: number };
}
export interface EnemyKnockdown {
  direction: Facing;
  age: number;
  duration: number;
  phase: 'airborne' | 'slide' | 'down' | 'rise';
  progress: number;
}
export interface Enemy extends Body {
  id: number;
  kind: EnemyKind;
  appearance?: BossId;
  phase: 1 | 2;
  pose: 'move' | 'warn' | 'hit' | 'recover' | 'hurt';
  timer: number;
  attackProgress?: number;
  knockdown?: EnemyKnockdown;
  guard?: number;
  dashFrames?: number;
  blinkFrom?: { x: number; age: number };
}
export interface Hazard extends Box {
  id: number;
  kind: 'slash' | 'field' | 'wave' | 'bolt';
  color: string;
  active: boolean;
  progress: number;
  source?: EnemyKind;
  facing?: Facing;
  attack?: number;
  afterglow?: true;
}
export interface BattleHit {
  sequence: number;
  frame: number;
  power: 'light' | 'medium' | 'heavy';
  source: 'normal' | 'skill' | 'summon' | 'enemy';
  heroId?: HeroId;
  x: number;
  y: number;
  direction: Facing;
  outgoing: boolean;
  amount: number;
  targetId?: number;
  targetKind?: EnemyKind;
  skillId?: string;
  periodic?: true;
  crit?: true;
  ultimate?: true;
  knockbackPx?: number;
}
export type TechniqueSoundCue =
  | 'blue-flight'
  | 'blue-gather'
  | 'blue-land'
  | 'purple-blue'
  | 'purple-red'
  | 'purple-fusion'
  | 'purple-impact'
  | 'purple-burst'
  | 'domain-slash'
  | 'domain-finisher';
export type BattleSoundEvent =
  | { kind: 'cast' | 'release'; pose: Pose }
  | { kind: 'voice'; pose: Pose }
  | { kind: 'technique'; cue: TechniqueSoundCue }
  | { kind: 'enemyWarning' | 'enemyRelease'; enemy: EnemyKind; enemyId: number; technique: number | undefined; warningFrames: number }
  | { kind: 'entrance'; side: 'hero' | 'boss'; actorId: HeroId | BossId }
  | { kind: 'bossTaunt'; bossId: BossId }
  | { kind: 'guard' | 'bossDodge' | 'landing' | 'reward' | 'gate' | 'bossPhase' };
export interface EntranceCue {
  id: number;
  side: 'hero' | 'boss';
  actorId: HeroId | BossId;
  frame: number;
  duration: number;
}
export interface BossTaunt {
  id: number;
  enemyId: number;
  kind: BossId;
  text: string;
  tag: '格挡' | '瞬移';
  frame: number;
  duration: number;
}
export interface DomainSlash {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  x: number;
  y: number;
  angle: number;
  length: number;
  born: number;
}
export interface Effect extends Box {
  id: number;
  kind: 'impact' | 'guard' | 'orb' | 'pull' | 'beam' | 'summon' | 'burst' | 'heal' | 'speech' | 'gate' | 'hurt';
  color: string;
  progress: number;
  facing: Facing;
  summon?: SummonKind;
  summonAnimation?: { age: number; motion: SummonMotion; style?: SummonAttackStyle; vanishing?: number; progress?: number };
  attackStyle?: SummonAttackStyle;
  skillId?: string;
  enhanced?: boolean;
  castOrigin?: { x: number; y: number };
  waveHead?: { x: number; y: number };
  waveContact?: { x: number; y: number; progress: number };
  waveGround?: { startX: number; endX: number; y: number; clear: number };
  domainSlashes?: readonly DomainSlash[];
  echo?: true;
  label?: string;
  amount?: number;
}
export interface BattleState {
  config: RunConfig;
  endless?: EndlessState;
  frame: number;
  phase: 'fight' | 'gate' | 'won' | 'lost';
  room: number;
  wavesRemaining: number;
  player: Player;
  enemies: readonly Enemy[];
  knockedOut?: readonly { actor: Enemy; age: number }[];
  hazards: readonly Hazard[];
  effects: readonly Effect[];
  hits?: readonly BattleHit[];
  platforms: readonly Box[];
  cameraX: number;
  gateX: number;
  notice: string;
  bossCue?: { enemyId: number; title: string; frame: number; warning: number };
  entranceCue?: EntranceCue;
  bossTaunt?: BossTaunt;
}
