import { useEffect, useRef, useState } from 'react';
import { BattleView } from '@/game/BattleView';
import { preloadBattleAudio } from '@/game/battle-audio';
import { HEROES, STAGES } from '@/game/data';
import { Battle } from '@/game/engine';
import {
  checkpointConfig,
  readAllEndlessCheckpoints,
  readEndlessCheckpoint,
  writeHeroEndlessCheckpoint,
  type EndlessCheckpoint,
  type EndlessCheckpointsByHero,
} from '@/game/endless-checkpoint';
import { STAGE_IDS, type BossId, type HeroId, type RunConfig, type StageId } from '@/game/types';
import { ReplaceEndlessDialog, type MenuScreen } from './Briefing';
import { MenuShell } from './MenuShell';
import {
  buildHeroLoadout,
  canPlayStage,
  currentStageFor,
  heroProgressOf,
  profileStorageKey,
  readProfile,
  recordDuelClear,
  recordEndlessBest,
  recordStoryClear,
  resolveDuelStage,
  withHero,
  type Profile,
} from './profile-storage';
import { BattleResultSwitch, type GameResult } from './StoryResults';
import './App.css';
import './Menu.css';

export default function App() {
  const [profile, setProfile] = useState(readProfile);
  const [tab, setTab] = useState<MenuScreen>('home');
  const [stage, setStage] = useState<StageId>(() => currentStageFor(heroProgressOf(readProfile()).stagesCleared));
  const [duelBoss, setDuelBoss] = useState<BossId>('sukuna');
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [battle, setBattle] = useState<Battle | null>(null);
  const [result, setResult] = useState<GameResult | null>(null);
  const [sequence, setSequence] = useState(0);
  const [saveNotice, setSaveNotice] = useState(false);
  const [endlessSaveNotice, setEndlessSaveNotice] = useState(false);
  const [checkpoints, setCheckpoints] = useState<EndlessCheckpointsByHero>(readAllEndlessCheckpoints);
  const [confirmNewRun, setConfirmNewRun] = useState(false);
  const previousArena = useRef<StageId | null>(null);

  const hero = HEROES[profile.hero];
  const progress = heroProgressOf(profile);
  const currentCheckpoint = checkpoints[profile.hero] ?? null;
  const loadout = buildHeroLoadout(hero, profile.summon);
  const combatAudioEnabled = profile.combatAudioEnabled !== false;

  useEffect(() => {
    if (combatAudioEnabled) preloadBattleAudio();
  }, [combatAudioEnabled]);

  function save(next: Profile) {
    setProfile(next);
    try {
      window.localStorage.setItem(profileStorageKey, JSON.stringify(next));
      setSaveNotice(false);
    } catch {
      setSaveNotice(true);
    }
  }

  function switchHero(nextHero: HeroId) {
    const next = withHero(profile, nextHero);
    save(next);
    setStage(currentStageFor(heroProgressOf(next, nextHero).stagesCleared));
    setCheckpoints(readAllEndlessCheckpoints());
  }

  function startBattle(config: RunConfig) {
    setSequence((count) => count + 1);
    setResult(null);
    setSwitcherOpen(false);
    setBattle(new Battle(config));
  }

  function play(id: StageId) {
    if (!canPlayStage(id, progress.stagesCleared)) return;
    setStage(id);
    startBattle({ heroId: profile.hero, stageId: id, loadout });
  }

  function playDuel(boss: BossId = duelBoss) {
    setDuelBoss(boss);
    startBattle({ heroId: profile.hero, stageId: resolveDuelStage(boss), loadout, mode: 'duel', duelBoss: boss });
  }

  function openEndless(config: RunConfig, previous: EndlessCheckpoint | null, restore: boolean) {
    let expected = previous;
    const owner = config.heroId;
    const options = {
      ...(restore && previous !== null ? { checkpoint: previous } : {}),
      onCheckpoint: (next: EndlessCheckpoint | null) => {
        if (writeHeroEndlessCheckpoint(owner, expected, next)) {
          expected = next;
          setCheckpoints(readAllEndlessCheckpoints());
          setEndlessSaveNotice(false);
        } else {
          setCheckpoints(readAllEndlessCheckpoints());
          setEndlessSaveNotice(true);
        }
      },
    };
    setSequence((count) => count + 1);
    setResult(null);
    setSwitcherOpen(false);
    setBattle(new Battle(config, options));
  }

  function playEndless() {
    const saved = readEndlessCheckpoint(profile.hero);
    setCheckpoints(readAllEndlessCheckpoints());
    if (saved !== null) {
      setConfirmNewRun(true);
      return;
    }
    newEndless(null);
  }

  function newEndless(previous: EndlessCheckpoint | null) {
    setConfirmNewRun(false);
    const arenas = STAGE_IDS.filter((id) => id !== previousArena.current);
    const arena = arenas[Math.floor(Math.random() * arenas.length)] ?? 'school';
    previousArena.current = arena;
    openEndless({ heroId: profile.hero, stageId: arena, loadout, mode: 'endless' }, previous, false);
  }

  function resumeEndless() {
    const saved = readEndlessCheckpoint(profile.hero);
    setCheckpoints(readAllEndlessCheckpoints());
    if (saved === null) return;
    previousArena.current = saved.stageId;
    openEndless(checkpointConfig(saved), saved, true);
  }

  function finish(won: boolean, retired = false) {
    if (battle === null) return;
    const { config, endless, frame } = battle.state;
    if (config.mode === 'duel') {
      const boss = config.duelBoss ?? STAGES[config.stageId].boss;
      if (retired) {
        setTab('duel');
      } else {
        if (won) {
          const { next, changed } = recordDuelClear(profile, config.heroId, boss);
          if (changed) save(next);
        }
        setResult({ mode: 'duel', hero: config.heroId, boss, stage: config.stageId, won, seconds: Math.max(1, Math.floor(frame / 60)) });
      }
      setBattle(null);
      return;
    }
    if (config.mode === 'endless') {
      const cleared = endless?.cleared ?? 0;
      const { next, best, newRecord } = recordEndlessBest(profile, config.heroId, cleared);
      if (newRecord) save(next);
      setCheckpoints(readAllEndlessCheckpoints());
      if (retired) {
        setTab('home');
        setBattle(null);
        return;
      }
      setResult({
        mode: 'endless',
        arena: config.stageId,
        hero: config.heroId,
        cleared,
        kills: endless?.kills ?? 0,
        score: endless?.score ?? 0,
        seconds: Math.floor(frame / 60),
        best,
        newRecord,
        retired,
      });
    } else if (retired) {
      setTab('stages');
    } else {
      if (won) {
        const { next, changed } = recordStoryClear(profile, config.heroId, config.stageId);
        if (changed) save(next);
      }
      setResult({ mode: 'story', stage: config.stageId, won });
    }
    setBattle(null);
  }

  return (
    <div id="container" className="jjk-app">
      {battle !== null && (
        <BattleView
          key={sequence}
          battle={battle}
          reducedMotion={profile.reducedMotion}
          comboAssist={profile.comboAssist}
          battleSound={combatAudioEnabled}
          onFinish={finish}
          onExit={() => {
            finish(false, true);
          }}
        />
      )}
      {battle === null && result === null && (
        <MenuShell
          profile={profile}
          hero={hero}
          progress={progress}
          loadout={loadout}
          tab={tab}
          stage={stage}
          duelBoss={duelBoss}
          checkpoints={checkpoints}
          currentCheckpoint={currentCheckpoint}
          switcherOpen={switcherOpen}
          saveNotice={saveNotice || endlessSaveNotice}
          onSaveProfile={save}
          onNavigate={(screen) => {
            if (screen === 'stages') setStage(currentStageFor(progress.stagesCleared));
            setTab(screen);
          }}
          onSwitchHero={switchHero}
          onOpenSwitcher={() => {
            setCheckpoints(readAllEndlessCheckpoints());
            setSwitcherOpen(true);
          }}
          onCloseSwitcher={() => {
            setSwitcherOpen(false);
          }}
          onResumeEndless={resumeEndless}
          onPlayEndless={playEndless}
          onSelectDuelBoss={setDuelBoss}
          onStartDuel={() => {
            playDuel(duelBoss);
          }}
          onSelectStage={setStage}
          onPlayStage={play}
        />
      )}
      {confirmNewRun && currentCheckpoint !== null && (
        <ReplaceEndlessDialog
          checkpoint={currentCheckpoint}
          onCancel={() => {
            setConfirmNewRun(false);
          }}
          onConfirm={() => {
            newEndless(currentCheckpoint);
          }}
        />
      )}
      {battle === null && result !== null && (
        <BattleResultSwitch
          result={result}
          onRetryEndless={playEndless}
          onHome={() => {
            setTab('home');
            setResult(null);
          }}
          onRematchDuel={(boss) => {
            playDuel(boss);
          }}
          onChangeDuel={() => {
            setResult(null);
            setTab('duel');
          }}
          onPlayStory={play}
          onMaps={() => {
            setStage(currentStageFor(progress.stagesCleared));
            setResult(null);
            setTab('stages');
          }}
        />
      )}
    </div>
  );
}
