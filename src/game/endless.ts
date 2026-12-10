import type { BossId, EndlessState, EnemyKind, UpgradeId } from './types';

type UpgradeStyle = 'strike' | 'technique' | 'survival';
interface UpgradeInfo {
  title: string;
  description: string;
  maxRank: number;
  style: UpgradeStyle;
}

export const UPGRADES: Record<UpgradeId, UpgradeInfo> = {
  blackFlash: { title: '黑闪连击', description: '普攻第三段伤害每阶 +35%。', maxRank: 3, style: 'strike' },
  momentum: { title: '咒力回流', description: '每次普攻命中额外回 2 点咒力，每阶叠加。', maxRank: 3, style: 'strike' },
  rupture: { title: '祓除余震', description: '击败敌人时震击近处其他敌人，每阶造成 14 点伤害。', maxRank: 3, style: 'strike' },
  output: { title: '咒力增幅', description: '术式和召唤物伤害每阶 +12%。', maxRank: 4, style: 'technique' },
  efficiency: { title: '术式节流', description: '术式咒力消耗每阶 −7%。', maxRank: 3, style: 'technique' },
  refinement: { title: '高速周转', description: '术式冷却每阶 −8%。', maxRank: 3, style: 'technique' },
  reverse: { title: '反转余息', description: '每击败一个敌人回复 3 点生命，每阶叠加。', maxRank: 3, style: 'survival' },
  ward: { title: '咒力护身', description: '受到的敌方伤害每阶 −9%。', maxRank: 3, style: 'survival' },
};

const bosses: readonly BossId[] = ['calamity', 'hanami', 'mahito', 'kenjaku', 'sukuna'];
const openingGroups = [
  ['crawler', 'crawler'],
  ['crawler', 'leaper'],
] as const satisfies readonly (readonly EnemyKind[])[];
const mixedGroups = [
  ['crawler', 'shade', 'brute'],
  ['leaper', 'crawler', 'sentry'],
  ['shade', 'leaper', 'sentry'],
  ['crawler', 'brute', 'leaper'],
  ['shade', 'brute', 'leaper'],
] as const satisfies readonly (readonly EnemyKind[])[];
const reinforcements = ['crawler', 'leaper', 'shade', 'brute'] as const satisfies readonly EnemyKind[];
const upgradeIds = Object.keys(UPGRADES) as UpgradeId[];
const styles: readonly UpgradeStyle[] = ['strike', 'technique', 'survival'];

export function createEndlessRandom(seed = Math.floor(Math.random() * 0x100000000)) {
  let value = seed >>> 0;
  const random = () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 0x100000000;
  };
  return Object.assign(random, { snapshot: () => value });
}

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const remaining = [...items];
  const result: T[] = [];
  while (remaining.length > 0) {
    const [selected] = remaining.splice(Math.floor(random() * remaining.length), 1);
    if (selected !== undefined) result.push(selected);
  }
  return result;
}

function sample<T>(items: readonly [T, ...T[]], random: () => number): T {
  return items[Math.floor(random() * items.length)] ?? items[0];
}

export function endlessEncounter(wave: number, random: () => number) {
  const boss = wave % 3 === 0 ? (bosses[(wave / 3 - 1) % bosses.length] ?? null) : null;
  const age = wave - 1;
  const healthScale = boss === null ? 0.7 + age * 0.073 : 0.68 + age * 0.047;
  const damageScale = 0.74 + Math.sqrt(age) * 0.14;
  if (boss !== null) return { boss, enemies: [boss], healthScale, damageScale };

  if (wave === 1) {
    const enemies = shuffled(sample<readonly EnemyKind[]>(openingGroups, random), random);
    return { boss, enemies, healthScale, damageScale };
  }
  if (wave === 2) return { boss, enemies: shuffled(['crawler', 'leaper', random() < 0.5 ? 'crawler' : 'shade'] as const, random), healthScale, damageScale };
  const enemies = [...sample<readonly EnemyKind[]>(mixedGroups, random)];
  const extra = Math.min(3, Math.floor((wave - 2) / 3));
  for (let index = 0; index < extra; index++) enemies.push(sample(reinforcements, random));
  return { boss, enemies: shuffled(enemies, random), healthScale, damageScale };
}

export function offersUpgrade(wave: number): boolean {
  return wave === 1 || wave % 2 === 0 || wave % 3 === 0;
}

export function endlessSkillCost(base: number, rank = 0): number {
  return rank === 0 ? base : Math.ceil((base * (100 - 7 * rank)) / 100);
}

export function endlessSkillCooldown(base: number, rank = 0): number {
  return rank === 0 ? base : Math.ceil((base * (100 - 8 * rank)) / 100);
}

export function rollUpgrades(upgrades: EndlessState['upgrades'], wave: number, random: () => number): UpgradeId[] {
  const pool = shuffled(
    upgradeIds.filter((id) => (upgrades[id] ?? 0) < UPGRADES[id].maxRank),
    random,
  );
  if (wave > 3 && wave % 3 !== 0) return pool.slice(0, 3);
  const distinctStyles = styles.flatMap((style) => {
    const id = pool.find((candidate) => UPGRADES[candidate].style === style);
    return id === undefined ? [] : [id];
  });
  return [...distinctStyles, ...pool.filter((id) => !distinctStyles.includes(id))].slice(0, 3);
}
