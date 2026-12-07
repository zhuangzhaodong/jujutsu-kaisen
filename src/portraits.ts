import getoPortrait from '@/assets/portraits/geto.webp';
import gojoPortrait from '@/assets/portraits/gojo.webp';
import megumiPortrait from '@/assets/portraits/megumi.webp';
import yutaPortrait from '@/assets/portraits/yuta.webp';
import type { HeroId } from '@/game/types';

export const HERO_PORTRAITS: Record<HeroId, string> = { gojo: gojoPortrait, megumi: megumiPortrait, geto: getoPortrait, yuta: yutaPortrait };
