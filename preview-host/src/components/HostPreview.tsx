import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { Maximize, MoreHorizontal, Star, VolumeX, X } from 'lucide-react';
import type { AppOrientation } from '../runtime/localPreviewManifest';
import { getPreviewSafeAreaInsets, postPreviewSafeAreaInsets } from '../runtime/previewSafeArea';
import { getPreviewLayout, type MobileDeviceId, type PreviewSurface, type PreviewViewport } from '../runtime/previewViewport';

type HostPreviewProps = {
  appUrl: string;
  iframeRef: RefObject<HTMLIFrameElement>;
  surface: PreviewSurface;
  deviceId: MobileDeviceId;
  orientation: AppOrientation;
};

type HostStageStyle = CSSProperties & {
  '--app-height'?: string;
  '--app-left'?: string;
  '--app-top'?: string;
  '--app-width'?: string;
};

function useCanvasSize(ref: RefObject<HTMLDivElement>): PreviewViewport {
  const [size, setSize] = useState<PreviewViewport>({ width: 0, height: 0 });

  useEffect(() => {
    const element = ref.current;
    if (element === null) return;

    const update = () => {
      const next = {
        width: Math.round(element.clientWidth),
        height: Math.round(element.clientHeight),
      };
      setSize((current) => (current.width === next.width && current.height === next.height ? current : next));
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, [ref]);

  return size;
}

function FeedChrome() {
  return (
    <div className="feed-chrome" aria-hidden="true">
      <div className="feed-host-actions">
        <span className="feed-host-action feed-host-action--mute">
          <VolumeX aria-hidden="true" />
        </span>
        <span className="feed-host-action feed-host-action--fullscreen">
          <Maximize aria-hidden="true" />
          <span>全屏</span>
        </span>
      </div>
      <div className="feed-author">
        <span className="feed-avatar" />
        <span>
          <strong>灵光创作</strong>
          <small>推荐给你 · 刚刚</small>
        </span>
        <b>•••</b>
      </div>
      <div className="feed-caption">
        <strong>闪应用内容卡片</strong>
        <small>左右滑动查看更多 · 点击进入全屏体验</small>
      </div>
      <div className="feed-interactions">
        <span>♡ 喜欢</span>
        <span>◯ 评论</span>
        <span>↗ 分享</span>
      </div>
    </div>
  );
}

function FullscreenChrome({ orientation }: { orientation: AppOrientation }) {
  return (
    <div className={`fullscreen-chrome fullscreen-chrome--${orientation}`} aria-hidden="true">
      <span className="system-time">12:00</span>
      {orientation === 'portrait' ? <span className="dynamic-island" /> : null}
      <div className="fullscreen-host-actions">
        <span className="fullscreen-host-action fullscreen-host-action--round">
          <VolumeX aria-hidden="true" />
        </span>
        <span className="fullscreen-host-action fullscreen-host-action--round">
          <Star aria-hidden="true" />
        </span>
        <span className="fullscreen-host-action fullscreen-host-action--menu">
          <MoreHorizontal aria-hidden="true" />
          <i />
          <X aria-hidden="true" />
        </span>
      </div>
      <span className="home-indicator" />
    </div>
  );
}

export function HostPreview({ appUrl, iframeRef, surface, deviceId, orientation }: HostPreviewProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const canvasSize = useCanvasSize(canvasRef);
  const layout = getPreviewLayout(surface, deviceId, orientation);
  const safeAreaInsets = getPreviewSafeAreaInsets(layout);
  const { top: safeAreaTop, right: safeAreaRight, bottom: safeAreaBottom, left: safeAreaLeft } = safeAreaInsets;

  useEffect(() => {
    const iframe = iframeRef.current;
    if (iframe === null) return;

    const syncSafeArea = () => {
      postPreviewSafeAreaInsets(iframe, {
        top: safeAreaTop,
        right: safeAreaRight,
        bottom: safeAreaBottom,
        left: safeAreaLeft,
      });
    };

    iframe.addEventListener('load', syncSafeArea);
    syncSafeArea();
    return () => {
      iframe.removeEventListener('load', syncSafeArea);
    };
  }, [iframeRef, safeAreaBottom, safeAreaLeft, safeAreaRight, safeAreaTop]);

  const stageStyle: HostStageStyle =
    layout.kind === 'fill'
      ? {}
      : {
          width: layout.stageViewport.width,
          height: layout.stageViewport.height,
          '--app-width': `${String(layout.appViewport.width)}px`,
          '--app-height': `${String(layout.appViewport.height)}px`,
          '--app-left': `${String(layout.iframeOffset.x)}px`,
          '--app-top': `${String(layout.iframeOffset.y)}px`,
        };

  const stageViewportStyle: CSSProperties =
    layout.kind === 'fill'
      ? {}
      : {
          width: layout.stageViewport.width,
          height: layout.stageViewport.height,
        };

  return (
    <div className={`preview-canvas preview-canvas--${surface}`} data-testid="preview-canvas" ref={canvasRef}>
      <div className="host-stage-viewport" style={stageViewportStyle}>
        <div className={`host-stage host-stage--${surface}`} data-testid={`host-stage-${surface}`} style={stageStyle}>
          <div className="app-viewport-window">
            <iframe
              id="app-preview"
              data-testid="app-preview"
              ref={iframeRef}
              title="闪应用本地预览"
              src={appUrl}
              sandbox="allow-scripts allow-same-origin allow-orientation-lock"
              allow="camera; microphone; accelerometer; gyroscope; clipboard-read; clipboard-write"
            />
          </div>
          {surface === 'fullscreen' ? <FullscreenChrome orientation={orientation} /> : null}
          {surface === 'feed' ? <FeedChrome /> : null}
          {surface === 'web' ? (
            <span className="web-viewport-meta" aria-live="polite">
              {canvasSize.width} × {canvasSize.height}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
