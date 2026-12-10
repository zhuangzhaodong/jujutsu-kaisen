import { ArrowRight, Check, ChevronRight, LockKeyhole, Shield, Swords } from 'lucide-react';
import type { CSSProperties } from 'react';
import calamityPortrait from '@/assets/bosses/calamity.webp';
import hanamiPortrait from '@/assets/bosses/hanami.webp';
import kenjakuPortrait from '@/assets/bosses/kenjaku.webp';
import mahitoPortrait from '@/assets/bosses/mahito.webp';
import sukunaPortrait from '@/assets/bosses/sukuna.webp';
import { STAGES } from '@/game/data';
import { STAGE_BACKDROPS } from '@/game/stage-art';
import { STAGE_IDS, type BossId, type HeroInfo, type StageId } from '@/game/types';
import { HERO_PORTRAITS } from './portraits';

const bossPortraits: Record<BossId, string> = {
  calamity: calamityPortrait,
  hanami: hanamiPortrait,
  mahito: mahitoPortrait,
  kenjaku: kenjakuPortrait,
  sukuna: sukunaPortrait,
};

interface MapSelectionProps {
  hero: HeroInfo;
  current: StageId;
  cleared: readonly StageId[];
  onSwitchHero: () => void;
  onSelect: (id: StageId) => void;
  onPlay: (id: StageId) => void;
}

export function MapSelection({ hero, current, cleared, onSwitchHero, onSelect, onPlay }: MapSelectionProps) {
  const map = STAGES[current];
  const index = STAGE_IDS.indexOf(current);
  const locked = index > cleared.length;
  const previous = STAGE_IDS[index - 1];

  return (
    <div className="map-layout">
      <section className="map-selection">
        <div className="map-header-row">
          <h1 className="menu-section-title">剧情模式</h1>
          <button
            type="button"
            className="map-hero-chip"
            data-testid="map-switch-hero"
            style={{ '--hero-color': hero.color } as CSSProperties}
            onClick={onSwitchHero}
          >
            <img src={HERO_PORTRAITS[hero.id]} alt="" />
            <span>
              {hero.name} · {cleared.length}/{STAGE_IDS.length}
            </span>
            <ChevronRight size={13} aria-hidden="true" />
          </button>
        </div>
        <div className="map-list">
          {STAGE_IDS.map((id, position) => {
            const item = STAGES[id];
            const isLocked = position > cleared.length;
            const isCleared = cleared.includes(id);
            return (
              <button
                className="map-card"
                type="button"
                key={id}
                data-testid={`map-${id}`}
                data-locked={isLocked}
                aria-pressed={id === current}
                style={{ '--stage-color': item.color } as CSSProperties}
                onClick={() => {
                  onSelect(id);
                }}
              >
                <img className="map-thumb" src={STAGE_BACKDROPS[id]} alt="" />
                <span className="map-index" aria-hidden="true">
                  {String(position + 1).padStart(2, '0')}
                </span>
                <span className="map-card-title">
                  <strong>{item.title}</strong>
                  <small>{item.bossName}</small>
                </span>
                <span className="map-card-state">
                  {isLocked ? (
                    <LockKeyhole size={13} aria-hidden="true" />
                  ) : isCleared ? (
                    <Check size={15} aria-hidden="true" />
                  ) : (
                    <ArrowRight size={15} aria-hidden="true" />
                  )}
                  <span>{isCleared ? '已完成' : isLocked ? '未解锁' : '可进入'}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>
      <section className="map-detail" style={{ '--stage-color': map.color } as CSSProperties} aria-label={map.title}>
        <img className="map-detail-art" src={STAGE_BACKDROPS[current]} alt="" />
        <img className="map-boss-art" src={bossPortraits[map.boss]} alt="" />
        <div className="map-detail-copy">
          <p className="map-grade">{map.grade}</p>
          <h2>{map.title}</h2>
          <p className="map-subtitle">{map.subtitle}</p>
          <p className="boss-label">
            <Shield size={16} aria-hidden="true" /> {map.bossName}
          </p>
          {locked && previous !== undefined && <p className="map-requirement">先完成「{STAGES[previous].title}」</p>}
          <button
            className="primary"
            type="button"
            data-testid="start-battle"
            disabled={locked}
            onClick={() => {
              onPlay(current);
            }}
          >
            {locked ? <LockKeyhole size={15} aria-hidden="true" /> : <Swords size={16} aria-hidden="true" />}
            {locked ? '完成前一关后解锁' : '开始祓除'}
          </button>
        </div>
      </section>
    </div>
  );
}
