import { useCallback, useRef, type MutableRefObject, type PointerEvent } from 'react';
import type { Battle } from './engine';
import type { Action } from './types';

export interface Joystick {
  id: number;
  x: number;
  y: number;
  boxLeft: number;
  boxTop: number;
  delta: number;
}

/**
 * Zero-React-rerender, zero-reflow virtual touch joystick & action pointer controller.
 * Caches DOMRect once on pointerdown and updates transform directly via GPU-composited refs.
 */
export function useBattleTouchControls({
  battle,
  ready,
  blocked,
  pointers,
  input,
}: {
  battle: Battle;
  ready: boolean;
  blocked: boolean;
  pointers: MutableRefObject<Map<number, Action>>;
  input: MutableRefObject<Action[]>;
}) {
  const stickBaseRef = useRef<HTMLDivElement>(null);
  const stickKnobRef = useRef<HTMLSpanElement>(null);
  const stick = useRef<Joystick | null>(null);

  const syncStickDom = useCallback((item: Joystick | null) => {
    const base = stickBaseRef.current;
    const knob = stickKnobRef.current;
    if (base !== null) {
      if (item === null) {
        base.classList.remove('active');
        base.style.transform = '';
      } else {
        base.classList.add('active');
        base.style.transform = `translate3d(${String(item.x)}px, ${String(item.y)}px, 0) translate(-50%, -50%)`;
      }
    }
    if (knob !== null) {
      knob.style.transform = item === null ? '' : `translate3d(${String(item.delta * 24)}px, 0, 0)`;
    }
  }, []);

  const clearStick = useCallback(() => {
    stick.current = null;
    syncStickDom(null);
  }, [syncStickDom]);

  const startStick = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (!ready || blocked || (battle.state.endless?.choices.length ?? 0) > 0 || stick.current !== null) return;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      const box = event.currentTarget.getBoundingClientRect();
      const item: Joystick = {
        id: event.pointerId,
        x: event.clientX - box.left,
        y: event.clientY - box.top,
        boxLeft: box.left,
        boxTop: box.top,
        delta: 0,
      };
      stick.current = item;
      syncStickDom(item);
    },
    [battle, blocked, ready, syncStickDom],
  );

  const moveStick = useCallback((event: PointerEvent<HTMLDivElement>) => {
    const item = stick.current;
    if (item?.id !== event.pointerId) return;
    // Zero reflow, zero React re-render: compute offset from cached boxLeft and update GPU transform directly.
    const raw = Math.max(-1, Math.min(1, (event.clientX - item.boxLeft - item.x) / 48));
    const motion = Math.sign(raw) * Math.max(0, (Math.abs(raw) - 0.18) / 0.82);
    item.delta = motion;
    if (stickKnobRef.current !== null) {
      stickKnobRef.current.style.transform = `translate3d(${String(motion * 24)}px, 0, 0)`;
    }
  }, []);

  const endStick = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (stick.current?.id !== event.pointerId) return;
      clearStick();
    },
    [clearStick],
  );

  const press = useCallback(
    (event: PointerEvent<HTMLButtonElement>, action: Action) => {
      if (!ready || blocked || (battle.state.endless?.choices.length ?? 0) > 0) return;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      pointers.current.set(event.pointerId, action);
      input.current.push(action);
    },
    [battle, blocked, input, pointers, ready],
  );

  const release = useCallback(
    (event: PointerEvent<HTMLButtonElement>) => {
      pointers.current.delete(event.pointerId);
    },
    [pointers],
  );

  return { stick, stickBaseRef, stickKnobRef, clearStick, startStick, moveStick, endStick, press, release };
}
