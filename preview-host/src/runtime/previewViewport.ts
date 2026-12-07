import type { AppOrientation } from './localPreviewManifest';

export type PreviewSurface = 'fullscreen' | 'feed' | 'web';
export type MobileDeviceId = 'compact' | 'standard' | 'large';

export type PreviewViewport = {
  width: number;
  height: number;
};

export type MobileDevice = {
  id: MobileDeviceId;
  label: string;
  portraitViewport: PreviewViewport;
  feedViewport: PreviewViewport;
};

export type FixedPreviewLayout = {
  kind: 'fixed';
  surface: Exclude<PreviewSurface, 'web'>;
  appViewport: PreviewViewport;
  stageViewport: PreviewViewport;
  iframeOffset: { x: number; y: number };
};

export type PreviewLayout = FixedPreviewLayout | { kind: 'fill'; surface: 'web' };

export const MOBILE_DEVICES: readonly MobileDevice[] = [
  {
    id: 'compact',
    label: '紧凑屏',
    portraitViewport: { width: 375, height: 667 },
    feedViewport: { width: 343, height: 480 },
  },
  {
    id: 'standard',
    label: '标准屏',
    portraitViewport: { width: 390, height: 844 },
    feedViewport: { width: 358, height: 560 },
  },
  {
    id: 'large',
    label: '大屏',
    portraitViewport: { width: 412, height: 915 },
    feedViewport: { width: 380, height: 620 },
  },
];

const FEED_APP_TOP = 82;

function getDevice(deviceId: MobileDeviceId): MobileDevice {
  const device = MOBILE_DEVICES.find(({ id }) => id === deviceId);
  if (device === undefined) {
    throw new Error(`Unknown mobile device: ${deviceId}`);
  }
  return device;
}

function orientViewport(viewport: PreviewViewport, orientation: AppOrientation): PreviewViewport {
  if (orientation === 'portrait') return viewport;
  return { width: viewport.height, height: viewport.width };
}

export function getEffectiveOrientation(surface: PreviewSurface, fullscreenOrientation: AppOrientation): AppOrientation {
  return surface === 'fullscreen' ? fullscreenOrientation : 'portrait';
}

export function getPreviewLayout(surface: PreviewSurface, deviceId: MobileDeviceId, fullscreenOrientation: AppOrientation): PreviewLayout {
  if (surface === 'web') {
    return { kind: 'fill', surface: 'web' };
  }

  const device = getDevice(deviceId);
  if (surface === 'fullscreen') {
    const viewport = orientViewport(device.portraitViewport, fullscreenOrientation);
    return {
      kind: 'fixed',
      surface,
      appViewport: viewport,
      stageViewport: viewport,
      iframeOffset: { x: 0, y: 0 },
    };
  }

  return {
    kind: 'fixed',
    surface,
    appViewport: device.feedViewport,
    stageViewport: device.portraitViewport,
    iframeOffset: {
      x: (device.portraitViewport.width - device.feedViewport.width) / 2,
      y: FEED_APP_TOP,
    },
  };
}
