import { STAGES } from '@/game/data';
import { BOSS_IDS, HERO_IDS, STAGE_IDS, type BossId, type HeroId, type HeroInfo, type Skill, type StageId } from '@/game/types';

export interface HeroProgress {
  stagesCleared: StageId[];
  endlessBest: number;
  duelCleared: BossId[];
}

export interface Profile {
  hero: HeroId;
  stagesCleared: StageId[];
  summon: string;
  reducedMotion: boolean;
  comboAssist: boolean;
  combatAudioEnabled?: boolean;
  endlessBest: number;
  heroProgress: Record<HeroId, HeroProgress>;
}

export const profileStorageKey = 'jujutsu-fan-game-save-v1';

function emptyHeroProgress(): HeroProgress {
  return { stagesCleared: [], endlessBest: 0, duelCleared: [] };
}

function emptyProgressMap(): Record<HeroId, HeroProgress> {
  return {
    gojo: emptyHeroProgress(),
    megumi: emptyHeroProgress(),
    geto: emptyHeroProgress(),
    yuta: emptyHeroProgress(),
  };
}

function normalizeStagesCleared(raw: unknown): StageId[] {
  const cleared: unknown[] = Array.isArray(raw) ? raw : [];
  const firstMissing = STAGE_IDS.findIndex((id) => !cleared.includes(id));
  return STAGE_IDS.slice(0, firstMissing < 0 ? STAGE_IDS.length : firstMissing);
}

function normalizeEndlessBest(raw: unknown): number {
  return typeof raw === 'number' && Number.isSafeInteger(raw) && raw >= 0 ? raw : 0;
}

function normalizeDuelCleared(raw: unknown): BossId[] {
  const list: unknown[] = Array.isArray(raw) ? raw : [];
  return BOSS_IDS.filter((id) => list.includes(id));
}

function normalizeHeroProgress(raw: unknown): HeroProgress {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return emptyHeroProgress();
  const entry = raw as Record<string, unknown>;
  return {
    stagesCleared: normalizeStagesCleared(entry['stagesCleared']),
    endlessBest: normalizeEndlessBest(entry['endlessBest']),
    duelCleared: normalizeDuelCleared(entry['duelCleared']),
  };
}

export function createDefaultProfile(): Profile {
  return {
    hero: 'gojo',
    stagesCleared: [],
    summon: '',
    reducedMotion: false,
    comboAssist: false,
    endlessBest: 0,
    heroProgress: emptyProgressMap(),
  };
}

export function parseProfile(raw: string | null): Profile {
  const fallback = createDefaultProfile();
  if (raw === null) return fallback;
  try {
    const stored: unknown = JSON.parse(raw);
    if (stored === null || typeof stored !== 'object' || Array.isArray(stored)) return fallback;
    const item = stored as Record<string, unknown>;
    const hero = HERO_IDS.find((id) => id === item['hero']) ?? 'gojo';
    const legacyStages = normalizeStagesCleared(item['stagesCleared']);
    const legacyBest = normalizeEndlessBest(item['endlessBest']);
    const rawMap = item['heroProgress'];
    const heroProgress = emptyProgressMap();

    if (rawMap !== null && typeof rawMap === 'object' && !Array.isArray(rawMap)) {
      const mapObj = rawMap as Record<string, unknown>;
      for (const id of HERO_IDS) {
        heroProgress[id] = normalizeHeroProgress(mapObj[id]);
      }
      // Preserve legacy top-level fields if they somehow contain extra progress for the active hero.
      const active = heroProgress[hero];
      if (legacyStages.length > active.stagesCleared.length) active.stagesCleared = legacyStages;
      if (legacyBest > active.endlessBest) active.endlessBest = legacyBest;
    } else {
      // Lossless migration from legacy v1 single-progress saves into the active hero slot.
      heroProgress[hero] = {
        stagesCleared: legacyStages,
        endlessBest: legacyBest,
        duelCleared: [],
      };
    }

    const current = heroProgress[hero];
    const combatAudio = item['combatAudioEnabled'];
    return {
      hero,
      stagesCleared: [...current.stagesCleared],
      summon: typeof item['summon'] === 'string' ? item['summon'] : '',
      reducedMotion: item['reducedMotion'] === true,
      comboAssist: item['comboAssist'] === true,
      ...(typeof combatAudio === 'boolean' ? { combatAudioEnabled: combatAudio } : {}),
      endlessBest: current.endlessBest,
      heroProgress,
    };
  } catch {
    return fallback;
  }
}

export function readProfile(): Profile {
  try {
    return parseProfile(window.localStorage.getItem(profileStorageKey));
  } catch {
    return createDefaultProfile();
  }
}

export function heroProgressOf(profile: Profile, heroId: HeroId = profile.hero): HeroProgress {
  return profile.heroProgress[heroId];
}

export function canPlayStage(stage: StageId, cleared: readonly StageId[]): boolean {
  return STAGE_IDS.indexOf(stage) <= cleared.length;
}

export function currentStageFor(cleared: readonly StageId[]): StageId {
  return STAGE_IDS[cleared.length] ?? 'shrine';
}

export function withHero(profile: Profile, nextHero: HeroId): Profile {
  const progress = profile.heroProgress[nextHero];
  return {
    ...profile,
    hero: nextHero,
    stagesCleared: [...progress.stagesCleared],
    endlessBest: progress.endlessBest,
  };
}

export function recordStoryClear(profile: Profile, heroId: HeroId, stageId: StageId): { next: Profile; changed: boolean } {
  const prev = profile.heroProgress[heroId];
  if (prev.stagesCleared.includes(stageId)) return { next: profile, changed: false };
  const merged = normalizeStagesCleared([...prev.stagesCleared, stageId]);
  const updatedProgress: HeroProgress = { ...prev, stagesCleared: merged };
  const heroProgress = { ...profile.heroProgress, [heroId]: updatedProgress };
  const next: Profile = {
    ...profile,
    heroProgress,
    ...(profile.hero === heroId ? { stagesCleared: [...merged] } : {}),
  };
  return { next, changed: true };
}

export function recordEndlessBest(profile: Profile, heroId: HeroId, cleared: number): { next: Profile; best: number; newRecord: boolean } {
  const prev = profile.heroProgress[heroId];
  const best = Math.max(prev.endlessBest, cleared);
  const newRecord = best > prev.endlessBest;
  if (!newRecord) return { next: profile, best, newRecord: false };
  const updatedProgress: HeroProgress = { ...prev, endlessBest: best };
  const heroProgress = { ...profile.heroProgress, [heroId]: updatedProgress };
  const next: Profile = {
    ...profile,
    heroProgress,
    ...(profile.hero === heroId ? { endlessBest: best } : {}),
  };
  return { next, best, newRecord: true };
}

export function recordDuelClear(profile: Profile, heroId: HeroId, bossId: BossId): { next: Profile; changed: boolean } {
  const prev = profile.heroProgress[heroId];
  if (prev.duelCleared.includes(bossId)) return { next: profile, changed: false };
  const updatedProgress: HeroProgress = {
    ...prev,
    duelCleared: normalizeDuelCleared([...prev.duelCleared, bossId]),
  };
  const heroProgress = { ...profile.heroProgress, [heroId]: updatedProgress };
  return { next: { ...profile, heroProgress }, changed: true };
}

export function buildHeroLoadout(hero: HeroInfo, summonId: string): readonly Skill[] {
  const swap = hero.alternatives?.find((skill) => skill.id === summonId);
  return hero.skills.map((skill, index) => (index === 1 && swap !== undefined ? swap : skill));
}

export function resolveDuelStage(boss: BossId): StageId {
  return STAGE_IDS.find((id) => STAGES[id].boss === boss) ?? 'shrine';
}
