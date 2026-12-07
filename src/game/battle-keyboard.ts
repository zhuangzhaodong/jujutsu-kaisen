import { useEffect, type MutableRefObject } from 'react';
import type { Action, UpgradeId } from './types';

const bindings: Partial<Record<string, Action>> = {
  KeyJ: 'attack',
  KeyK: 'jump',
  Space: 'jump',
  KeyU: 'skill1',
  KeyI: 'skill2',
  KeyO: 'skill3',
  KeyP: 'skill4',
};
const movement = ['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'];
const numberIndex: Partial<Record<string, number>> = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 };

interface BattleKeyboard {
  ready: boolean;
  portrait: boolean;
  pauseOpen: boolean;
  keys: MutableRefObject<Set<string>>;
  input: MutableRefObject<Action[]>;
  choices: () => readonly UpgradeId[] | undefined;
  select: (id: UpgradeId) => void;
  togglePause: () => void;
  pause: () => void;
  reorient: (portrait: boolean) => void;
}

export function useBattleKeyboard({ ready, portrait, pauseOpen, keys, input, choices, select, togglePause, pause, reorient }: BattleKeyboard): void {
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.code === 'Escape' && !event.repeat) {
        event.preventDefault();
        togglePause();
        return;
      }
      const offered = choices();
      const drafting = (offered?.length ?? 0) > 0;
      const index = numberIndex[event.code];
      if (drafting && index !== undefined) {
        event.preventDefault();
        const id = offered?.[index];
        if (ready && !pauseOpen && !event.repeat && id !== undefined) select(id);
        return;
      }
      const action = bindings[event.code];
      if (!movement.includes(event.code) && action === undefined) return;
      if ((pauseOpen || drafting) && event.code === 'Space' && event.target instanceof HTMLElement && event.target.closest('button, summary') !== null) return;
      event.preventDefault();
      if (pauseOpen || drafting || !ready || event.repeat) return;
      keys.current.add(event.code);
      if (action !== undefined) input.current.push(action);
    };
    const up = (event: KeyboardEvent) => {
      keys.current.delete(event.code);
    };
    const visibility = () => {
      if (document.hidden) pause();
    };
    const resize = () => {
      const next = window.innerWidth < window.innerHeight;
      if (next !== portrait) {
        pause();
        reorient(next);
      }
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', pause);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', pause);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [choices, input, keys, pause, pauseOpen, portrait, ready, reorient, select, togglePause]);
}
