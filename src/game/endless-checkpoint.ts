import { HEROES } from './data';
import { UPGRADES } from './endless';
import { HERO_IDS, STAGE_IDS, type Facing, type HeroId, type RunConfig, type StageId, type UpgradeId } from './types';

const legacyStorageKey = 'jujutsu-endless-checkpoint-v1';
const storageKey = 'jujutsu-endless-checkpoints-v2';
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

export type EndlessCheckpointsByHero = Partial<Record<HeroId, EndlessCheckpoint>>;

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

function parseCheckpointRecord(stored: unknown): EndlessCheckpoint | null {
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

export function parseEndlessCheckpoint(raw: string | null): EndlessCheckpoint | null {
  try {
    return parseCheckpointRecord(raw === null ? null : JSON.parse(raw));
  } catch {
    return null;
  }
}

export function parseEndlessCheckpointsMap(rawV2: string | null, rawLegacy: string | null): EndlessCheckpointsByHero {
  const byHero: EndlessCheckpointsByHero = {};
  if (rawV2 !== null) {
    try {
      const parsed: unknown = JSON.parse(rawV2);
      const root = record(parsed);
      const map = root?.['version'] === 2 ? record(root['byHero']) : undefined;
      if (map !== undefined) {
        for (const id of HERO_IDS) {
          const entry = parseCheckpointRecord(map[id]);
          if (entry !== null && entry.heroId === id) byHero[id] = entry;
        }
      }
    } catch {
      // Ignore corrupt v2 blob and still check legacy save below.
    }
  }
  const legacy = parseEndlessCheckpoint(rawLegacy);
  if (legacy !== null && byHero[legacy.heroId] === undefined) {
    byHero[legacy.heroId] = legacy;
  }
  return byHero;
}

export function readAllEndlessCheckpoints(): EndlessCheckpointsByHero {
  try {
    return parseEndlessCheckpointsMap(window.localStorage.getItem(storageKey), window.localStorage.getItem(legacyStorageKey));
  } catch {
    return {};
  }
}

export function readEndlessCheckpoint(heroId?: HeroId): EndlessCheckpoint | null {
  const all = readAllEndlessCheckpoints();
  if (heroId !== undefined) return all[heroId] ?? null;
  for (const id of HERO_IDS) {
    const entry = all[id];
    if (entry !== undefined) return entry;
  }
  return null;
}

/** Per-hero endless checkpoint writer preserving other heroes' saves and migrating legacy v1 cleanly. */
export function writeHeroEndlessCheckpoint(heroId: HeroId, previous: EndlessCheckpoint | null, next: EndlessCheckpoint | null): boolean {
  try {
    const storage = window.localStorage;
    const rawV2 = storage.getItem(storageKey);
    const rawLegacy = storage.getItem(legacyStorageKey);
    const all = parseEndlessCheckpointsMap(rawV2, rawLegacy);
    const current = all[heroId] ?? null;
    const expected = previous === null ? null : parseEndlessCheckpoint(JSON.stringify(previous));
    if (JSON.stringify(current) !== JSON.stringify(expected)) return false;

    const updated: EndlessCheckpointsByHero = {};
    for (const id of HERO_IDS) {
      if (id === heroId) {
        if (next !== null) updated[id] = next;
      } else {
        const preserved = all[id];
        if (preserved !== undefined) updated[id] = preserved;
      }
    }

    if (Object.keys(updated).length === 0) {
      storage.removeItem(storageKey);
    } else {
      storage.setItem(storageKey, JSON.stringify({ version: 2, byHero: updated }));
    }
    if (rawLegacy !== null) storage.removeItem(legacyStorageKey);
    return true;
  } catch {
    return false;
  }
}

/** A stale tab must not overwrite a newer wave or recreate a cleared save. */
export function writeEndlessCheckpoint(previous: EndlessCheckpoint | null, next: EndlessCheckpoint | null): boolean {
  const heroId = next?.heroId ?? previous?.heroId;
  if (heroId === undefined) return false;
  return writeHeroEndlessCheckpoint(heroId, previous, next);
}
