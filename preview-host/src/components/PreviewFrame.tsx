import type { RefObject } from 'react';
import type { AppOrientation } from '../runtime/localPreviewManifest';
import type { MobileDeviceId, PreviewSurface } from '../runtime/previewViewport';
import { HostPreview } from './HostPreview';
import { PreviewToolbar } from './PreviewToolbar';

export type RuntimeStatus = '启动中' | '正在刷新' | '运行时已连接' | '运行时连接失败';

type PreviewFrameProps = {
  appUrl: string;
  iframeRef: RefObject<HTMLIFrameElement>;
  surface: PreviewSurface;
  deviceId: MobileDeviceId;
  orientation: AppOrientation;
  runtimeStatus: RuntimeStatus;
  onSurfaceChange: (surface: PreviewSurface) => void;
  onDeviceChange: (deviceId: MobileDeviceId) => void;
  onOrientationChange: (orientation: AppOrientation) => void;
  onRefresh: () => void;
};

export function PreviewFrame({
  appUrl,
  iframeRef,
  surface,
  deviceId,
  orientation,
  runtimeStatus,
  onSurfaceChange,
  onDeviceChange,
  onOrientationChange,
  onRefresh,
}: PreviewFrameProps) {
  return (
    <section className="preview-column" aria-label="应用预览">
      <header className="panel-header preview-panel-header">
        <div>
          <h1>应用预览</h1>
        </div>
        <span className="status">
          <span className="status-dot" />
          <span id="runtime-status">{runtimeStatus}</span>
        </span>
      </header>

      <PreviewToolbar
        deviceId={deviceId}
        orientation={orientation}
        surface={surface}
        onDeviceChange={onDeviceChange}
        onOrientationChange={onOrientationChange}
        onRefresh={onRefresh}
        onSurfaceChange={onSurfaceChange}
      />

      <HostPreview appUrl={appUrl} deviceId={deviceId} iframeRef={iframeRef} orientation={orientation} surface={surface} />
    </section>
  );
}
