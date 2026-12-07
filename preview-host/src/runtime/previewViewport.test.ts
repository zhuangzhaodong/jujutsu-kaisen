import { describe, expect, it } from 'vitest';
import { getEffectiveOrientation, getPreviewLayout, MOBILE_DEVICES } from './previewViewport';

describe('preview viewport layouts', () => {
  it('defines labels without exposing resolutions', () => {
    expect(MOBILE_DEVICES.map(({ label }) => label)).toEqual(['紧凑屏', '标准屏', '大屏']);
  });

  it.each([
    ['compact', { width: 375, height: 667 }, { width: 667, height: 375 }],
    ['standard', { width: 390, height: 844 }, { width: 844, height: 390 }],
    ['large', { width: 412, height: 915 }, { width: 915, height: 412 }],
  ] as const)('uses real fullscreen viewports for %s', (deviceId, portrait, landscape) => {
    const portraitLayout = getPreviewLayout('fullscreen', deviceId, 'portrait');
    const landscapeLayout = getPreviewLayout('fullscreen', deviceId, 'landscape');
    expect(portraitLayout.kind).toBe('fixed');
    expect(landscapeLayout.kind).toBe('fixed');
    if (portraitLayout.kind === 'fixed') {
      expect(portraitLayout.appViewport).toEqual(portrait);
    }
    if (landscapeLayout.kind === 'fixed') {
      expect(landscapeLayout.appViewport).toEqual(landscape);
    }
  });

  it.each([
    ['compact', { width: 343, height: 480 }],
    ['standard', { width: 358, height: 560 }],
    ['large', { width: 380, height: 620 }],
  ] as const)('uses the feed viewport for %s', (deviceId, expected) => {
    const layout = getPreviewLayout('feed', deviceId, 'landscape');
    expect(layout.kind).toBe('fixed');
    if (layout.kind === 'fixed') {
      expect(layout.appViewport).toEqual(expected);
      expect(layout.stageViewport.width - layout.appViewport.width).toBe(32);
    }
  });

  it('forces Feed to portrait without changing the fullscreen preference', () => {
    expect(getEffectiveOrientation('feed', 'landscape')).toBe('portrait');
    expect(getEffectiveOrientation('fullscreen', 'landscape')).toBe('landscape');
  });

  it('fills the available area for Web', () => {
    expect(getPreviewLayout('web', 'standard', 'landscape')).toEqual({
      kind: 'fill',
      surface: 'web',
    });
  });
});
