import type { PreviewLayout } from './previewViewport';

export const PREVIEW_SAFE_AREA_MESSAGE_TYPE = 'LINGGUANG_PREVIEW_SAFE_AREA';

export type PreviewSafeAreaInsets = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};

type PreviewSafeAreaMessageTarget = {
  postMessage: (message: unknown, targetOrigin: string) => void;
};

type PreviewSafeAreaIframe = {
  contentWindow: PreviewSafeAreaMessageTarget | null;
};

const ZERO_INSETS: PreviewSafeAreaInsets = {
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
};

const FULLSCREEN_HEIGHT_THRESHOLD = 667;
const FULLSCREEN_TOP_INSET = 88;

export function getPreviewSafeAreaInsets(layout: PreviewLayout): PreviewSafeAreaInsets {
  if (layout.kind !== 'fixed' || layout.surface !== 'fullscreen' || layout.appViewport.height < FULLSCREEN_HEIGHT_THRESHOLD) {
    return ZERO_INSETS;
  }

  return {
    ...ZERO_INSETS,
    top: FULLSCREEN_TOP_INSET,
  };
}

export function postPreviewSafeAreaInsets(iframe: PreviewSafeAreaIframe, insets: PreviewSafeAreaInsets): void {
  iframe.contentWindow?.postMessage(
    {
      type: PREVIEW_SAFE_AREA_MESSAGE_TYPE,
      insets,
    },
    '*',
  );
}
