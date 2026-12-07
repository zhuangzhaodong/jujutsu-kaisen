import { describe, expect, it } from 'vitest';
import { getPreviewLayout, MOBILE_DEVICES, type MobileDeviceId } from './previewViewport';
import { getPreviewSafeAreaInsets } from './previewSafeArea';

describe('preview safe area', () => {
  it.each(MOBILE_DEVICES.map(({ id }) => [id] as const))('matches the production 88px top inset for portrait fullscreen on %s', (deviceId) => {
    expect(getPreviewSafeAreaInsets(getPreviewLayout('fullscreen', deviceId, 'portrait'))).toEqual({
      top: 88,
      right: 0,
      bottom: 0,
      left: 0,
    });
  });

  it.each(MOBILE_DEVICES.map(({ id }) => [id] as const))('uses zero insets for landscape fullscreen on %s', (deviceId) => {
    expect(getPreviewSafeAreaInsets(getPreviewLayout('fullscreen', deviceId, 'landscape'))).toEqual({
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    });
  });

  it.each(MOBILE_DEVICES.map(({ id }) => [id] as const))('uses zero insets for Feed on %s', (deviceId) => {
    expect(getPreviewSafeAreaInsets(getPreviewLayout('feed', deviceId, 'portrait'))).toEqual({
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    });
  });

  it('uses zero insets for Web', () => {
    expect(getPreviewSafeAreaInsets(getPreviewLayout('web', 'standard' satisfies MobileDeviceId, 'portrait'))).toEqual({
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    });
  });
});
