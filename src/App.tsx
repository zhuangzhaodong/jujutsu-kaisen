import { ArrowLeft, ArrowRight, CircleDot, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { BattleView } from '@/game/BattleView';
import { preloadBattleAudio } from '@/game/battle-audio';
import { HEROES, STAGES } from '@/game/data';
import { Battle } from '@/game/engine';
import { checkpointConfig, readEndlessCheckpoint, writeEndlessCheckpoint, type EndlessCheckpoint } from '@/game/endless-checkpoint';
import { STAGE_BACKDROPS } from '@/game/stage-art';
import { HERO_IDS, STAGE_IDS, type BossId, type HeroId, type RunConfig, type StageId } from '@/game/types';
import { Briefing, MenuHome, ReplaceEndlessDialog, type MenuScreen } from './Briefing';
import { DuelResults, DuelSelection, type DuelResult } from './DuelSelection';
import { EndlessResults, type EndlessResult } from './EndlessResults';
import { MapSelection } from './MapSelection';
import { RosterSelection } from './RosterSelection';
import './App.css';
import './Menu.css';

interface Profile {
  hero: HeroId;
  stagesCleared: StageId[];
  summon: string;
  reducedMotion: boolean;
  comboAssist: boolean;
  combatAudioEnabled?: boolean;
  endlessBest: number;
}
const storageKey = 'jujutsu-fan-game-save-v1';
const defaultProfile: Profile = { hero: 'gojo', stagesCleared: [], summon: '', reducedMotion: false, comboAssist: false, endlessBest: 0 };

type Result = EndlessResult | DuelResult | { mode: 'story'; stage: StageId; won: boolean };

function readProfile(): Profile {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(storageKey) ?? 'null');
    if (stored === null || typeof stored !== 'object') return defaultProfile;
    const item = stored as Record<string, unknown>;
    const cleared: unknown[] = Array.isArray(item['stagesCleared']) ? item['stagesCleared'] : [];
    const firstMissing = STAGE_IDS.findIndex((id) => !cleared.includes(id));
    const best = item['endlessBest'];
    const combatAudio = item['combatAudioEnabled'];
    return {
      hero: HERO_IDS.find((id) => id === item['hero']) ?? 'gojo',
      stagesCleared: STAGE_IDS.slice(0, firstMissing < 0 ? STAGE_IDS.length : firstMissing),
      summon: typeof item['summon'] === 'string' ? item['summon'] : '',
      reducedMotion: item['reducedMotion'] === true,
      comboAssist: item['comboAssist'] === true,
      ...(typeof combatAudio === 'boolean' ? { combatAudioEnabled: combatAudio } : {}),
      endlessBest: typeof best === 'number' && Number.isSafeInteger(best) && best >= 0 ? best : 0,
    };
  } catch {
    return defaultProfile;
  }
}

function canPlay(stage: StageId, profile: Profile): boolean {
  return STAGE_IDS.indexOf(stage) <= profile.stagesCleared.length;
}
function currentStage(profile: Profile): StageId {
  return STAGE_IDS[profile.stagesCleared.length] ?? 'shrine';
}

export default function App() {
  const [profile, setProfile] = useState(readProfile);
  const [tab, setTab] = useState<MenuScreen>('home');
  const [stage, setStage] = useState<StageId>(() => currentStage(readProfile()));
  const [duelBoss, setDuelBoss] = useState<BossId>('sukuna');
  const [battle, setBattle] = useState<Battle | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [sequence, setSequence] = useState(0);
  const [saveNotice, setSaveNotice] = useState(false);
  const [endlessSaveNotice, setEndlessSaveNotice] = useState(false);
  const [checkpoint, setCheckpoint] = useState(readEndlessCheckpoint);
  const [confirmNewRun, setConfirmNewRun] = useState(false);
  const previousArena = useRef<StageId | null>(null);
  const hero = HEROES[profile.hero];
  const swap = hero.alternatives?.find((skill) => skill.id === profile.summon);
  const loadout = hero.skills.map((skill, index) => (index === 1 && swap !== undefined ? swap : skill));
  const combatAudioEnabled = profile.combatAudioEnabled !== false;
  useEffect(() => {
    if (combatAudioEnabled) preloadBattleAudio();
  }, [combatAudioEnabled]);

  function save(next: Profile) {
    setProfile(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
      setSaveNotice(false);
    } catch {
      setSaveNotice(true);
    }
  }
  function startBattle(config: RunConfig) {
    setSequence((count) => count + 1);
    setResult(null);
    setBattle(new Battle(config));
  }

  function play(id: StageId) {
    if (!canPlay(id, profile)) return;
    setStage(id);
    startBattle({ heroId: profile.hero, stageId: id, loadout });
  }

  function playDuel(boss: BossId = duelBoss) {
    setDuelBoss(boss);
    const duelStage = STAGE_IDS.find((id) => STAGES[id].boss === boss) ?? 'shrine';
    startBattle({ heroId: profile.hero, stageId: duelStage, loadout, mode: 'duel', duelBoss: boss });
  }

  function openEndless(config: RunConfig, previous: EndlessCheckpoint | null, restore: boolean) {
    let expected = previous;
    const options = {
      ...(restore && previous !== null ? { checkpoint: previous } : {}),
      onCheckpoint: (next: EndlessCheckpoint | null) => {
        if (writeEndlessCheckpoint(expected, next)) {
          expected = next;
          setCheckpoint(next);
          setEndlessSaveNotice(false);
        } else {
          setCheckpoint(readEndlessCheckpoint());
          setEndlessSaveNotice(true);
        }
      },
    };
    setSequence((count) => count + 1);
    setResult(null);
    setBattle(new Battle(config, options));
  }

  function playEndless() {
    const saved = readEndlessCheckpoint();
    setCheckpoint(saved);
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
    const saved = readEndlessCheckpoint();
    setCheckpoint(saved);
    if (saved === null) return;
    previousArena.current = saved.stageId;
    openEndless(checkpointConfig(saved), saved, true);
  }

  function finish(won: boolean, retired = false) {
    if (battle === null) return;
    const { config, endless, frame } = battle.state;
    if (config.mode === 'duel') {
      if (retired) {
        setTab('duel');
      } else {
        setResult({
          mode: 'duel',
          hero: config.heroId,
          boss: config.duelBoss ?? STAGES[config.stageId].boss,
          stage: config.stageId,
          won,
          seconds: Math.max(1, Math.floor(frame / 60)),
        });
      }
      setBattle(null);
      return;
    }
    if (config.mode === 'endless') {
      const cleared = endless?.cleared ?? 0;
      const best = Math.max(profile.endlessBest, cleared);
      const newRecord = best > profile.endlessBest;
      if (newRecord) save({ ...profile, endlessBest: best });
      if (retired) {
        setCheckpoint(readEndlessCheckpoint());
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
      if (won && !profile.stagesCleared.includes(config.stageId)) {
        save({ ...profile, stagesCleared: [...profile.stagesCleared, config.stageId] });
      }
      setResult({ mode: 'story', stage: config.stageId, won });
    }
    setBattle(null);
  }

  const story = result?.mode === 'story' ? result : null;
  const next = story === null ? undefined : STAGE_IDS[STAGE_IDS.indexOf(story.stage) + 1];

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
        <Briefing
          screen={tab}
          onNavigate={setTab}
          reducedMotion={profile.reducedMotion}
          comboAssist={profile.comboAssist}
          battleSound={combatAudioEnabled}
          onReducedMotion={(reducedMotion) => {
            save({ ...profile, reducedMotion });
          }}
          onComboAssist={(comboAssist) => {
            save({ ...profile, comboAssist });
          }}
          onBattleSound={(enabled) => {
            save({ ...profile, combatAudioEnabled: enabled });
          }}
          saveNotice={saveNotice || endlessSaveNotice}
        >
          {tab === 'home' && (
            <MenuHome
              hero={hero}
              best={profile.endlessBest}
              checkpoint={checkpoint}
              onResume={resumeEndless}
              onPlay={playEndless}
              onDuel={() => {
                setTab('duel');
              }}
              onRoster={() => {
                setTab('roster');
              }}
              onMaps={() => {
                setStage(currentStage(profile));
                setTab('stages');
              }}
            />
          )}
          {tab === 'duel' && (
            <DuelSelection
              heroId={profile.hero}
              bossId={duelBoss}
              onSelectHero={(id) => {
                save({ ...profile, hero: id });
              }}
              onSelectBoss={setDuelBoss}
              onStartDuel={() => {
                playDuel(duelBoss);
              }}
            />
          )}
          {tab === 'roster' && (
            <RosterSelection
              hero={hero}
              loadout={loadout}
              selectedSummon={swap?.id ?? ''}
              onSelectHero={(id) => {
                save({ ...profile, hero: id });
              }}
              onSelectSummon={(id) => {
                save({ ...profile, summon: id });
              }}
              onStartEndless={playEndless}
              onOpenMaps={() => {
                setTab('stages');
              }}
            />
          )}
          {tab === 'stages' && <MapSelection current={stage} cleared={profile.stagesCleared} onSelect={setStage} onPlay={play} />}
        </Briefing>
      )}
      {confirmNewRun && checkpoint !== null && (
        <ReplaceEndlessDialog
          checkpoint={checkpoint}
          onCancel={() => {
            setConfirmNewRun(false);
          }}
          onConfirm={() => {
            newEndless(checkpoint);
          }}
        />
      )}
      {battle === null && result?.mode === 'endless' && (
        <EndlessResults
          result={result}
          onRetry={playEndless}
          onHome={() => {
            setTab('home');
            setResult(null);
          }}
        />
      )}
      {battle === null && result?.mode === 'duel' && (
        <DuelResults
          result={result}
          onRematch={() => {
            playDuel(result.boss);
          }}
          onChange={() => {
            setResult(null);
            setTab('duel');
          }}
        />
      )}
      {battle === null && story !== null && (
        <main className={story.won ? 'results victory' : 'results'}>
          <img className="result-stage-art" src={STAGE_BACKDROPS[story.stage]} alt="" />
          <section>
            <span className="seal">
              <CircleDot size={26} />
            </span>
            <p className="caption">{STAGES[story.stage].title}</p>
            <h1>{story.won ? '祓除完成' : '任务失败'}</h1>
            <p>{story.won && next !== undefined ? `已解锁 ${STAGES[next].title}` : story.won ? '全部事件已完成。' : '避开红色预警，再从恢复空隙出招。'}</p>
            <div className="result-buttons">
              {story.won && next !== undefined && (
                <button
                  type="button"
                  data-testid="next-stage"
                  className="primary"
                  onClick={() => {
                    play(next);
                  }}
                >
                  下一关 <ArrowRight size={16} />
                </button>
              )}
              <button
                type="button"
                data-testid="retry-stage"
                onClick={() => {
                  play(story.stage);
                }}
              >
                <RotateCcw size={16} /> 重试
              </button>
              <button
                type="button"
                data-testid="back-to-maps"
                onClick={() => {
                  setResult(null);
                  setTab('stages');
                }}
              >
                <ArrowLeft size={16} /> 地图
              </button>
            </div>
          </section>
        </main>
      )}
    </div>
  );
}
