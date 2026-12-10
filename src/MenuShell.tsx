import type { EndlessCheckpoint, EndlessCheckpointsByHero } from '@/game/endless-checkpoint';
import type { BossId, HeroId, HeroInfo, Skill, StageId } from '@/game/types';
import { Briefing, MenuHome, type MenuScreen } from './Briefing';
import { DuelSelection } from './DuelSelection';
import { HeroSwitcherModal } from './HeroSwitcherModal';
import { MapSelection } from './MapSelection';
import type { HeroProgress, Profile } from './profile-storage';

interface MenuShellProps {
  profile: Profile;
  hero: HeroInfo;
  progress: HeroProgress;
  loadout: readonly Skill[];
  tab: MenuScreen;
  stage: StageId;
  duelBoss: BossId;
  checkpoints: EndlessCheckpointsByHero;
  currentCheckpoint: EndlessCheckpoint | null;
  switcherOpen: boolean;
  saveNotice: boolean;
  onSaveProfile: (next: Profile) => void;
  onNavigate: (screen: MenuScreen) => void;
  onSwitchHero: (id: HeroId) => void;
  onOpenSwitcher: () => void;
  onCloseSwitcher: () => void;
  onResumeEndless: () => void;
  onPlayEndless: () => void;
  onSelectDuelBoss: (boss: BossId) => void;
  onStartDuel: () => void;
  onSelectStage: (stage: StageId) => void;
  onPlayStage: (stage: StageId) => void;
}

export function MenuShell({
  profile,
  hero,
  progress,
  loadout,
  tab,
  stage,
  duelBoss,
  checkpoints,
  currentCheckpoint,
  switcherOpen,
  saveNotice,
  onSaveProfile,
  onNavigate,
  onSwitchHero,
  onOpenSwitcher,
  onCloseSwitcher,
  onResumeEndless,
  onPlayEndless,
  onSelectDuelBoss,
  onStartDuel,
  onSelectStage,
  onPlayStage,
}: MenuShellProps) {
  return (
    <>
      <Briefing
        screen={tab}
        onNavigate={onNavigate}
        reducedMotion={profile.reducedMotion}
        comboAssist={profile.comboAssist}
        battleSound={profile.combatAudioEnabled !== false}
        onReducedMotion={(reducedMotion) => {
          onSaveProfile({ ...profile, reducedMotion });
        }}
        onComboAssist={(comboAssist) => {
          onSaveProfile({ ...profile, comboAssist });
        }}
        onBattleSound={(enabled) => {
          onSaveProfile({ ...profile, combatAudioEnabled: enabled });
        }}
        saveNotice={saveNotice}
      >
        {tab === 'home' && (
          <MenuHome
            hero={hero}
            best={progress.endlessBest}
            checkpoint={currentCheckpoint}
            onResume={onResumeEndless}
            onPlay={onPlayEndless}
            onDuel={() => {
              onNavigate('duel');
            }}
            onSwitchHero={onOpenSwitcher}
            onMaps={() => {
              onNavigate('stages');
            }}
          />
        )}
        {tab === 'duel' && (
          <DuelSelection
            heroId={profile.hero}
            bossId={duelBoss}
            duelCleared={progress.duelCleared}
            onSelectHero={onSwitchHero}
            onSelectBoss={onSelectDuelBoss}
            onStartDuel={onStartDuel}
          />
        )}
        {tab === 'stages' && (
          <MapSelection
            hero={hero}
            current={stage}
            cleared={progress.stagesCleared}
            onSwitchHero={onOpenSwitcher}
            onSelect={onSelectStage}
            onPlay={onPlayStage}
          />
        )}
      </Briefing>
      {switcherOpen && (
        <HeroSwitcherModal
          profile={profile}
          loadout={loadout}
          checkpoints={checkpoints}
          onSelectHero={onSwitchHero}
          onSelectSummon={(id) => {
            onSaveProfile({ ...profile, summon: id });
          }}
          onClose={onCloseSwitcher}
        />
      )}
    </>
  );
}
