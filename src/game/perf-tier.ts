/**
 * Mobile device detection and zero-allocation adaptive frame-time monitor
 * used to keep Canvas 2D and WebGL workloads smooth on mobile WebViews.
 */

let cachedMobile: boolean | null = null;

export function isMobileDevice(): boolean {
  if (cachedMobile !== null) return cachedMobile;
  if (typeof window === 'undefined') return false;
  const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const touchCapable = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
  const smallScreen = Math.min(window.screen.width, window.screen.height) <= 900;
  const uaMobile = typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod|Mobile|HarmonyOS/i.test(navigator.userAgent);
  cachedMobile = coarse || uaMobile || (touchCapable && smallScreen);
  return cachedMobile;
}

export function computeBattleCanvasSize(cssWidth: number, cssHeight: number, mobile: boolean, degraded: boolean): { width: number; height: number } {
  const rawDpr = typeof window !== 'undefined' && window.devicePixelRatio > 0 ? window.devicePixelRatio : 1;
  const safeW = Math.max(1, cssWidth);
  const safeH = Math.max(1, cssHeight);
  if (!mobile) {
    const scale = Math.min(1.5, rawDpr);
    return {
      width: Math.max(1, Math.round(safeW * scale)),
      height: Math.max(1, Math.round(safeH * scale)),
    };
  }
  // On mobile WebViews, cap pixel fill rate tightly so Canvas 2D stays within budget.
  const maxWidth = degraded ? 720 : 880;
  const targetScale = degraded ? 0.78 : Math.min(1, rawDpr);
  const effectiveScale = Math.min(targetScale, maxWidth / safeW);
  return {
    width: Math.max(320, Math.round(safeW * effectiveScale)),
    height: Math.max(180, Math.round(safeH * effectiveScale)),
  };
}

export class AdaptivePerfMonitor {
  readonly mobile: boolean;
  private emaDrawMs = 8;
  private emaFrameMs = 16.7;
  private slowStreak = 0;
  private fastStreak = 0;
  private degradedState = false;

  constructor(mobile = isMobileDevice()) {
    this.mobile = mobile;
  }

  get degraded(): boolean {
    return this.degradedState;
  }

  /** Mobile starts in lite VFX density (keeps all core art & shake, trims micro-debris & redundant glow passes). */
  get vfxLite(): boolean {
    return this.mobile || this.degradedState;
  }

  /** Returns true only when quality tier changed (caller can resize canvas once). */
  record(frameDeltaMs: number, drawMs: number): boolean {
    if (!this.mobile) return false;
    const clampedFrame = Math.min(120, Math.max(8, frameDeltaMs));
    const clampedDraw = Math.min(120, Math.max(0, drawMs));
    this.emaFrameMs = this.emaFrameMs * 0.86 + clampedFrame * 0.14;
    this.emaDrawMs = this.emaDrawMs * 0.84 + clampedDraw * 0.16;

    if (!this.degradedState) {
      if (this.emaFrameMs > 27 || this.emaDrawMs > 17) {
        this.slowStreak++;
        if (this.slowStreak >= 14) {
          this.degradedState = true;
          this.slowStreak = 0;
          this.fastStreak = 0;
          return true;
        }
      } else {
        this.slowStreak = Math.max(0, this.slowStreak - 1);
      }
      return false;
    }

    if (this.emaFrameMs < 18.5 && this.emaDrawMs < 8.5) {
      this.fastStreak++;
      if (this.fastStreak >= 120) {
        this.degradedState = false;
        this.fastStreak = 0;
        this.slowStreak = 0;
        return true;
      }
    } else {
      this.fastStreak = 0;
    }
    return false;
  }
}
