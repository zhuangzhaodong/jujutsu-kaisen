import type { BossId, Box, EnemyKind, Facing, Hazard } from './types';

export const BOSS_TECHNIQUE = {
  calamityRush: 101,
  calamityBlast: 102,
  hanamiRoots: 201,
  hanamiFlower: 202,
  mahitoMorph: 301,
  mahitoDouble: 302,
  mahitoDomain: 303,
  kenjakuGravity: 401,
  kenjakuSpirits: 402,
  sukunaDismantle: 501,
  sukunaCleave: 502,
  sukunaFire: 503,
  sukunaDomain: 504,
} as const;

export type BossTechnique = (typeof BOSS_TECHNIQUE)[keyof typeof BOSS_TECHNIQUE];
export const BOSS_SECOND_PHASE_HP = 0.67;
export const BOSS_SECOND_PHASE_DELAY = 12;

export const bossSignatureNames: Partial<Record<number, string>> = {
  [BOSS_TECHNIQUE.calamityBlast]: '咒力冲击',
  [BOSS_TECHNIQUE.hanamiFlower]: '咒力花',
  [BOSS_TECHNIQUE.mahitoDomain]: '自闭圆顿裹',
  [BOSS_TECHNIQUE.kenjakuGravity]: '反重力机构',
  [BOSS_TECHNIQUE.sukunaFire]: '灶 · 开',
  [BOSS_TECHNIQUE.sukunaDomain]: '伏魔御厨子',
};

export const bossOpeningReach: Record<BossId, number> = {
  calamity: 220,
  hanami: 230,
  mahito: 255,
  kenjaku: 240,
  sukuna: 235,
};

interface BossZone {
  area: Box;
  kind: Hazard['kind'];
  color: string;
  offset: number;
  length: number;
  visualOnly?: true;
}

interface BossStrikePlan {
  technique: BossTechnique;
  warning: number;
  active: number;
  recovery: number;
  zones: BossZone[];
  bolt?: { speed: number; width: number; color: string; life: number };
  summon?: { kind: EnemyKind; x: number; appearance?: BossId };
}

interface BossArena {
  floor: number;
  left: number;
  right: number;
}

const movesByPhase: Record<BossId, readonly [readonly BossTechnique[], readonly BossTechnique[]]> = {
  calamity: [
    [BOSS_TECHNIQUE.calamityBlast, BOSS_TECHNIQUE.calamityRush],
    [BOSS_TECHNIQUE.calamityBlast, BOSS_TECHNIQUE.calamityRush],
  ],
  hanami: [
    [BOSS_TECHNIQUE.hanamiFlower, BOSS_TECHNIQUE.hanamiRoots],
    [BOSS_TECHNIQUE.hanamiFlower, BOSS_TECHNIQUE.hanamiRoots],
  ],
  mahito: [
    [BOSS_TECHNIQUE.mahitoDomain, BOSS_TECHNIQUE.mahitoMorph, BOSS_TECHNIQUE.mahitoDouble],
    [BOSS_TECHNIQUE.mahitoDomain, BOSS_TECHNIQUE.mahitoMorph, BOSS_TECHNIQUE.mahitoDouble],
  ],
  kenjaku: [
    [BOSS_TECHNIQUE.kenjakuGravity, BOSS_TECHNIQUE.kenjakuSpirits],
    [BOSS_TECHNIQUE.kenjakuGravity, BOSS_TECHNIQUE.kenjakuSpirits, BOSS_TECHNIQUE.kenjakuGravity],
  ],
  sukuna: [
    [BOSS_TECHNIQUE.sukunaFire, BOSS_TECHNIQUE.sukunaDismantle, BOSS_TECHNIQUE.sukunaCleave],
    [BOSS_TECHNIQUE.sukunaDomain, BOSS_TECHNIQUE.sukunaDismantle, BOSS_TECHNIQUE.sukunaCleave, BOSS_TECHNIQUE.sukunaFire],
  ],
};

const hues = {
  calamity: '#d694fa',
  roots: '#7bdd8e',
  flower: '#e8c273',
  morph: '#a999f3',
  double: '#a8aad9',
  closed: '#b66ee9',
  gravity: '#c280db',
  spirits: '#b587ce',
  dismantle: '#ff8c91',
  cleave: '#ec4569',
  fire: '#ff802f',
  shrine: '#ff4573',
};

function clipX(x: number, left: number, right: number): number {
  return Math.min(right, Math.max(left, x));
}

export function isBossTechniqueSource(kind: EnemyKind): kind is BossId {
  return Object.hasOwn(movesByPhase, kind);
}

export function bossStrikePlan(kind: BossId, phase: 1 | 2, serial: number, origin: number, facing: Facing, playerX: number, arena: BossArena): BossStrikePlan {
  const { floor, left, right } = arena;
  const phaseTwo = phase === 2;
  const sequence = movesByPhase[kind][phase - 1] ?? movesByPhase[kind][0];
  const technique = sequence[serial % sequence.length] ?? BOSS_TECHNIQUE.calamityRush;
  const aim = clipX(playerX, left + 45, right - 45);
  const attack = (warning: number, active: number, recovery: number, zones: BossZone[]): BossStrikePlan => ({
    technique,
    warning,
    active,
    recovery,
    zones,
  });
  function lane(start: number, distance: number, height: number, offset: number, length: number, color: string, laneKind: 'slash' | 'wave' = 'wave'): BossZone {
    const a = clipX(origin + facing * start, left, right);
    const b = clipX(origin + facing * (start + distance), left, right);
    return { area: { x: Math.min(a, b), y: floor - height, w: Math.abs(b - a), h: height + 8 }, kind: laneKind, color, offset, length };
  }
  function field(center: number, radius: number, height: number, offset: number, length: number, color: string): BossZone {
    const a = clipX(center - radius, left, right);
    const b = clipX(center + radius, left, right);
    return { area: { x: a, y: floor - height, w: b - a, h: height + 8 }, kind: 'field', color, offset, length };
  }
  const leftOfTarget = aim - facing * 134;
  const rightOfTarget = aim + facing * 154;
  switch (technique) {
    case BOSS_TECHNIQUE.calamityRush:
      return attack(35, 14, 44, [lane(-12, 172, 72, 0, 14, hues.calamity, 'slash')]);
    case BOSS_TECHNIQUE.calamityBlast:
      return attack(44, phaseTwo ? 30 : 14, 49, [lane(12, 322, 68, 0, 14, hues.calamity), ...(phaseTwo ? [lane(38, 234, 48, 18, 12, hues.calamity)] : [])]);
    case BOSS_TECHNIQUE.hanamiRoots:
      return attack(47, phaseTwo ? 39 : 26, 43, [
        field(aim, 54, 148, 0, 13, hues.roots),
        field(leftOfTarget, 43, 132, 13, 13, hues.roots),
        ...(phaseTwo ? [field(rightOfTarget, 43, 132, 26, 13, hues.roots)] : []),
      ]);
    case BOSS_TECHNIQUE.hanamiFlower:
      return attack(45, phaseTwo ? 28 : 14, 51, [field(aim, 82, 102, 0, 14, hues.flower), ...(phaseTwo ? [lane(26, 340, 43, 16, 12, hues.flower)] : [])]);
    case BOSS_TECHNIQUE.mahitoMorph:
      return attack(33, 17, 39, [lane(1, 208, 107, 0, 17, hues.morph, 'slash')]);
    case BOSS_TECHNIQUE.mahitoDouble: {
      const position = clipX(aim + facing * 125, left + 47, right - 47);
      return {
        ...attack(43, 23, 57, [{ ...field(position, 47, 104, 0, 19, hues.double), visualOnly: true }]),
        summon: { kind: 'shade', x: position, appearance: 'mahito' },
      };
    }
    case BOSS_TECHNIQUE.mahitoDomain:
      return attack(59, 22, 51, [field(aim, 135, 218, 0, 22, hues.closed)]);
    case BOSS_TECHNIQUE.kenjakuGravity:
      return attack(51, phaseTwo ? 34 : 17, 56, [
        field(aim, phaseTwo ? 100 : 86, 186, 0, 17, hues.gravity),
        ...(phaseTwo ? [field(leftOfTarget, 64, 170, 17, 17, hues.gravity)] : []),
      ]);
    case BOSS_TECHNIQUE.kenjakuSpirits: {
      const position = clipX(origin + facing * 134, left + 56, right - 56);
      return {
        ...attack(45, 21, 58, [{ ...field(position, 56, 125, 0, 20, hues.spirits), visualOnly: true }]),
        summon: { kind: phaseTwo ? 'brute' : 'crawler', x: position },
      };
    }
    case BOSS_TECHNIQUE.sukunaDismantle:
      return attack(39, 12, 44, [lane(24, 450, 52, 0, 12, hues.dismantle)]);
    case BOSS_TECHNIQUE.sukunaCleave:
      return attack(35, 14, 46, [lane(-8, 158, 133, 0, 14, hues.cleave, 'slash')]);
    case BOSS_TECHNIQUE.sukunaFire:
      return {
        ...attack(56, 24, 52, [{ ...lane(8, 554, 68, 0, 13, hues.fire), visualOnly: true }, field(aim, 62, 122, 10, 14, hues.fire)]),
        bolt: { speed: 9.8, width: 48, color: hues.fire, life: 52 },
      };
    case BOSS_TECHNIQUE.sukunaDomain:
      return attack(68, 41, 72, [
        field(origin, 177, 228, 0, 13, hues.shrine),
        field(origin, 177, 228, 14, 13, hues.shrine),
        field(origin, 177, 228, 28, 13, hues.shrine),
      ]);
  }
}
