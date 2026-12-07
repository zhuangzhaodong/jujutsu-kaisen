import { HEROES } from './data';
import { UPGRADES } from './endless';
import { HERO_IDS, STAGE_IDS, type Facing, type HeroId, type RunConfig, type StageId, type UpgradeId } from './types';

const storageKey = 'jujutsu-endless-checkpoint-v1';
const UPGRADE_IDS = Object.keys(UPGRADES) as UpgradeId[];

export interface EndlessCheckpoint {
  version: 1;
  heroId: HeroId;
  stageId: StageId;
  loadout: readonly string[];
  randomState: number;
  wave: number;
  choices: readonly UpgradeId[];
  upgrades: Partial<Record<UpgradeId, number>>;
  kills: number;
  score: number;
  frame: number;
  hp: number;
  energy: number;
  cooldowns: readonly number[];
  x: number;
  facing: Facing;
}

type ResumedRun = RunConfig & { mode: 'endless' };

export function checkpointConfig(checkpoint: EndlessCheckpoint): ResumedRun {
  const { heroId, stageId } = checkpoint;
  const hero = HEROES[heroId];
  const swapped = hero.alternatives?.find(({ id }) => id === checkpoint.loadout[1]);
  const loadout = hero.skills.map((skill, slot) => (slot === 1 && swapped !== undefined ? swapped : skill));
  return { heroId, stageId, loadout, mode: 'endless' };
}

function record(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;
}

function inRange(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

function counter(value: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): value is number {
  return inRange(value, min, max) && Number.isSafeInteger(value);
}

export function parseEndlessCheckpoint(raw: string | null): EndlessCheckpoint | null {
  let stored: unknown;
  try {
    stored = raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
  const item = record(stored);
  if (item === undefined || item['version'] !== 1) return null;
  const heroId = HERO_IDS.find((id) => id === item['heroId']);
  const stageId = STAGE_IDS.find((id) => id === item['stageId']);
  const wave = item['wave'];
  const kills = item['kills'];
  const score = item['score'];
  const frame = item['frame'];
  const randomState = item['randomState'];
  const hp = item['hp'];
  const energy = item['energy'];
  const x = item['x'];
  const facing = item['facing'];
  if (
    heroId === undefined ||
    stageId === undefined ||
    !counter(wave, 1) ||
    !counter(kills) ||
    !counter(score) ||
    !counter(frame) ||
    !counter(randomState, 0, 0xffffffff) ||
    !inRange(hp, 1, HEROES[heroId].hp) ||
    !inRange(energy, 0, 100) ||
    !inRange(x, 0, 1800) ||
    (facing !== 1 && facing !== -1)
  )
    return null;

  const rawUpgrades = record(item['upgrades']);
  const rawChoices: unknown[] | undefined = Array.isArray(item['choices']) ? item['choices'] : undefined;
  const rawLoadout: unknown[] | undefined = Array.isArray(item['loadout']) ? item['loadout'] : undefined;
  const cooldowns: unknown[] | undefined = Array.isArray(item['cooldowns']) ? item['cooldowns'] : undefined;
  const hero = HEROES[heroId];
  if (
    rawUpgrades === undefined ||
    rawChoices === undefined ||
    rawChoices.length > 3 ||
    rawLoadout?.length !== hero.skills.length ||
    cooldowns?.length !== hero.skills.length ||
    !cooldowns.every((value) => counter(value, 0, 3600))
  )
    return null;

  const loadout = hero.skills.map((skill, i) => {
    const id = rawLoadout[i];
    if (i === 1 && hero.alternatives?.some((alternative) => alternative.id === id) === true && typeof id === 'string') return id;
    return skill.id;
  });
  const upgrades: EndlessCheckpoint['upgrades'] = {};
  for (const id of UPGRADE_IDS) {
    const rank = rawUpgrades[id];
    if (counter(rank, 1, UPGRADES[id].maxRank)) upgrades[id] = rank;
  }
  const choices = UPGRADE_IDS.filter((id) => rawChoices.includes(id) && (upgrades[id] ?? 0) < UPGRADES[id].maxRank);
  if (choices.length !== rawChoices.length) return null;
  choices.sort((a, b) => rawChoices.indexOf(a) - rawChoices.indexOf(b));
  return { version: 1, heroId, stageId, loadout, randomState, wave, choices, upgrades, kills, score, frame, hp, energy, cooldowns, x, facing };
}

export function readEndlessCheckpoint(): EndlessCheckpoint | null {
  try {
    return parseEndlessCheckpoint(window.localStorage.getItem(storageKey));
  } catch {
    return null;
  }
}

/** A stale tab must not overwrite a newer wave or recreate a cleared save. */
export function writeEndlessCheckpoint(previous: EndlessCheckpoint | null, next: EndlessCheckpoint | null): boolean {
  try {
    const storage = window.localStorage;
    const raw = storage.getItem(storageKey);
    if (raw !== null && raw !== JSON.stringify(previous)) {
      const current = parseEndlessCheckpoint(raw);
      const expected = parseEndlessCheckpoint(previous === null ? null : JSON.stringify(previous));
      if (JSON.stringify(current) !== JSON.stringify(expected)) return false;
    } else if (raw === null && previous !== null) return false;
    if (next === null) storage.removeItem(storageKey);
    else storage.setItem(storageKey, JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}
