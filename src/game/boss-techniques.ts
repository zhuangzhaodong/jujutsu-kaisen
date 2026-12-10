import type { BossId, Box, EnemyKind, Facing, Hazard } from './types';

export const BOSS_TECHNIQUE = {
  calamityMelee: 100,
  calamityRush: 101,
  calamityBlast: 102,
  hanamiMelee: 200,
  hanamiRoots: 201,
  hanamiFlower: 202,
  mahitoMelee: 300,
  mahitoMorph: 301,
  mahitoDouble: 302,
  mahitoDomain: 303,
  kenjakuMelee: 400,
  kenjakuGravity: 401,
  kenjakuSpirits: 402,
  sukunaMelee: 500,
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
  [BOSS_TECHNIQUE.sukunaDismantle]: '解',
  [BOSS_TECHNIQUE.sukunaCleave]: '捌',
  [BOSS_TECHNIQUE.sukunaFire]: '「灶」· 开',
  [BOSS_TECHNIQUE.sukunaDomain]: '领域展开 · 伏魔御厨子',
};

export const bossOpeningReach: Record<BossId, number> = {
  calamity: 230,
  hanami: 240,
  mahito: 260,
  kenjaku: 248,
  sukuna: 295,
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
  trail?: number;
  damageScale?: number;
  isMelee?: true;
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
    [BOSS_TECHNIQUE.calamityMelee, BOSS_TECHNIQUE.calamityRush, BOSS_TECHNIQUE.calamityMelee, BOSS_TECHNIQUE.calamityBlast],
    [BOSS_TECHNIQUE.calamityBlast, BOSS_TECHNIQUE.calamityMelee, BOSS_TECHNIQUE.calamityRush, BOSS_TECHNIQUE.calamityMelee],
  ],
  hanami: [
    [BOSS_TECHNIQUE.hanamiMelee, BOSS_TECHNIQUE.hanamiRoots, BOSS_TECHNIQUE.hanamiMelee, BOSS_TECHNIQUE.hanamiFlower],
    [BOSS_TECHNIQUE.hanamiFlower, BOSS_TECHNIQUE.hanamiMelee, BOSS_TECHNIQUE.hanamiRoots, BOSS_TECHNIQUE.hanamiMelee],
  ],
  mahito: [
    [BOSS_TECHNIQUE.mahitoMelee, BOSS_TECHNIQUE.mahitoMorph, BOSS_TECHNIQUE.mahitoMelee, BOSS_TECHNIQUE.mahitoDouble, BOSS_TECHNIQUE.mahitoDomain],
    [BOSS_TECHNIQUE.mahitoDomain, BOSS_TECHNIQUE.mahitoMelee, BOSS_TECHNIQUE.mahitoMorph, BOSS_TECHNIQUE.mahitoDouble],
  ],
  kenjaku: [
    [BOSS_TECHNIQUE.kenjakuMelee, BOSS_TECHNIQUE.kenjakuGravity, BOSS_TECHNIQUE.kenjakuMelee, BOSS_TECHNIQUE.kenjakuSpirits],
    [BOSS_TECHNIQUE.kenjakuGravity, BOSS_TECHNIQUE.kenjakuMelee, BOSS_TECHNIQUE.kenjakuSpirits, BOSS_TECHNIQUE.kenjakuGravity],
  ],
  sukuna: [
    [BOSS_TECHNIQUE.sukunaDismantle, BOSS_TECHNIQUE.sukunaMelee, BOSS_TECHNIQUE.sukunaCleave, BOSS_TECHNIQUE.sukunaMelee, BOSS_TECHNIQUE.sukunaFire],
    [
      BOSS_TECHNIQUE.sukunaDomain,
      BOSS_TECHNIQUE.sukunaMelee,
      BOSS_TECHNIQUE.sukunaDismantle,
      BOSS_TECHNIQUE.sukunaCleave,
      BOSS_TECHNIQUE.sukunaMelee,
      BOSS_TECHNIQUE.sukunaFire,
    ],
  ],
};

const meleeByBoss: Record<BossId, BossTechnique> = {
  calamity: BOSS_TECHNIQUE.calamityMelee,
  hanami: BOSS_TECHNIQUE.hanamiMelee,
  mahito: BOSS_TECHNIQUE.mahitoMelee,
  kenjaku: BOSS_TECHNIQUE.kenjakuMelee,
  sukuna: BOSS_TECHNIQUE.sukunaMelee,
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
  dismantle: '#ff7084',
  cleave: '#e82952',
  fire: '#ff7828',
  shrine: '#ff335c',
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
  let technique = sequence[serial % sequence.length] ?? BOSS_TECHNIQUE.calamityRush;
  // When right in melee range on non-opening turns, bosses smoothly weave in basic melee strikes if far skills aren't queued.
  if (serial > 0 && Math.abs(playerX - origin) <= 108 && serial % 3 === 1) {
    technique = meleeByBoss[kind];
  }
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
    case BOSS_TECHNIQUE.calamityMelee:
      return { ...attack(21, 10, 22, [lane(-8, 128, 86, 0, 10, hues.calamity, 'slash')]), trail: 3.4, damageScale: 0.68, isMelee: true };
    case BOSS_TECHNIQUE.hanamiMelee:
      return { ...attack(23, 11, 24, [lane(-10, 138, 96, 0, 11, hues.roots, 'slash')]), trail: 2.8, damageScale: 0.72, isMelee: true };
    case BOSS_TECHNIQUE.mahitoMelee:
      return { ...attack(19, 12, 20, [lane(-8, 136, 94, 0, 12, hues.morph, 'slash')]), trail: 4.5, damageScale: 0.66, isMelee: true };
    case BOSS_TECHNIQUE.kenjakuMelee:
      return { ...attack(20, 10, 21, [lane(-8, 126, 92, 0, 10, hues.gravity, 'slash')]), trail: 3.6, damageScale: 0.68, isMelee: true };
    case BOSS_TECHNIQUE.sukunaMelee:
      // 宿傩普攻：快速二段体术横劈 + 反手斩击（低前摇、快节奏对拼！）
      return {
        ...attack(17, 17, 18, [lane(-6, 132, 102, 0, 7, hues.dismantle, 'slash'), lane(0, 152, 114, 9, 8, hues.cleave, 'slash')]),
        trail: 4.6,
        damageScale: 0.62,
        isMelee: true,
      };
    case BOSS_TECHNIQUE.calamityRush:
      return { ...attack(32, 14, 38, [lane(-12, 180, 78, 0, 14, hues.calamity, 'slash')]), trail: 4.2 };
    case BOSS_TECHNIQUE.calamityBlast:
      return attack(40, phaseTwo ? 28 : 14, 42, [lane(12, 336, 74, 0, 14, hues.calamity), ...(phaseTwo ? [lane(38, 246, 52, 16, 12, hues.calamity)] : [])]);
    case BOSS_TECHNIQUE.hanamiRoots:
      return attack(42, phaseTwo ? 36 : 24, 38, [
        field(aim, 58, 156, 0, 13, hues.roots),
        field(leftOfTarget, 46, 138, 12, 13, hues.roots),
        ...(phaseTwo ? [field(rightOfTarget, 46, 138, 24, 13, hues.roots)] : []),
      ]);
    case BOSS_TECHNIQUE.hanamiFlower:
      return attack(42, phaseTwo ? 26 : 14, 44, [field(aim, 86, 108, 0, 14, hues.flower), ...(phaseTwo ? [lane(26, 350, 48, 14, 12, hues.flower)] : [])]);
    case BOSS_TECHNIQUE.mahitoMorph:
      return { ...attack(29, 16, 34, [lane(1, 218, 112, 0, 16, hues.morph, 'slash')]), trail: 3.2 };
    case BOSS_TECHNIQUE.mahitoDouble: {
      const position = clipX(aim + facing * 125, left + 47, right - 47);
      return {
        ...attack(38, 20, 48, [{ ...field(position, 47, 108, 0, 18, hues.double), visualOnly: true }]),
        summon: { kind: 'shade', x: position, appearance: 'mahito' },
      };
    }
    case BOSS_TECHNIQUE.mahitoDomain:
      return attack(54, 22, 46, [field(aim, 145, 226, 0, 22, hues.closed)]);
    case BOSS_TECHNIQUE.kenjakuGravity:
      return attack(46, phaseTwo ? 32 : 17, 48, [
        field(aim, phaseTwo ? 106 : 90, 194, 0, 17, hues.gravity),
        ...(phaseTwo ? [field(leftOfTarget, 68, 176, 16, 17, hues.gravity)] : []),
      ]);
    case BOSS_TECHNIQUE.kenjakuSpirits: {
      const position = clipX(origin + facing * 134, left + 56, right - 56);
      return {
        ...attack(40, 19, 48, [{ ...field(position, 56, 130, 0, 18, hues.spirits), visualOnly: true }]),
        summon: { kind: phaseTwo ? 'brute' : 'crawler', x: position },
      };
    }
    case BOSS_TECHNIQUE.sukunaDismantle:
      // 原著「解」：高速远距离飞行斩击波 + 滞留斩痕（二阶段触发双连波！）
      return {
        ...attack(30, phaseTwo ? 24 : 14, 34, [lane(20, 480, 68, 0, 11, hues.dismantle), ...(phaseTwo ? [lane(24, 510, 96, 12, 12, hues.cleave)] : [])]),
        bolt: { speed: 14.5, width: 52, color: hues.dismantle, life: 42 },
      };
    case BOSS_TECHNIQUE.sukunaCleave:
      // 原著「捌」：瞬步贴近目标触发高密度十字蛛网重劈斩！
      return {
        ...attack(28, 18, 36, [lane(-12, 176, 146, 0, 9, hues.cleave, 'slash'), field(aim, 82, 152, 8, 10, hues.shrine)]),
        trail: 7.4,
      };
    case BOSS_TECHNIQUE.sukunaFire:
      // 原著「灶」·开：炽热火焰箭贯通全场 + 落点爆燃冲天热核火柱！
      return {
        ...attack(48, 28, 46, [{ ...lane(8, 590, 76, 0, 14, hues.fire), visualOnly: true }, field(aim, 88, 210, 12, 16, hues.fire)]),
        bolt: { speed: 12.6, width: 58, color: hues.fire, life: 50 },
        damageScale: 1.18,
      };
    case BOSS_TECHNIQUE.sukunaDomain:
      // 原著「伏魔御厨子」：无结界神龛降临 + 全场四连斩击风暴！
      return {
        ...attack(62, 52, 60, [
          field(origin, 230, 240, 0, 12, hues.shrine),
          field(origin, 245, 240, 13, 12, hues.shrine),
          field(origin, 260, 240, 26, 12, hues.shrine),
          field(origin, 275, 240, 39, 13, hues.shrine),
        ]),
        damageScale: 0.92,
      };
  }
}
