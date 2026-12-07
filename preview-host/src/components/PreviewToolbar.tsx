import type { AppOrientation } from '../runtime/localPreviewManifest';
import { MOBILE_DEVICES, type MobileDeviceId, type PreviewSurface } from '../runtime/previewViewport';

const SURFACES: readonly { id: PreviewSurface; label: string }[] = [
  { id: 'fullscreen', label: 'App 全屏' },
  { id: 'feed', label: '灵光圈 Feed' },
  { id: 'web', label: 'Web' },
];

type PreviewToolbarProps = {
  surface: PreviewSurface;
  deviceId: MobileDeviceId;
  orientation: AppOrientation;
  onSurfaceChange: (surface: PreviewSurface) => void;
  onDeviceChange: (deviceId: MobileDeviceId) => void;
  onOrientationChange: (orientation: AppOrientation) => void;
  onRefresh: () => void;
};

function isMobileDeviceId(value: string): value is MobileDeviceId {
  return MOBILE_DEVICES.some(({ id }) => id === value);
}

export function PreviewToolbar({ surface, deviceId, orientation, onSurfaceChange, onDeviceChange, onOrientationChange, onRefresh }: PreviewToolbarProps) {
  return (
    <div className="preview-toolbar">
      <div className="surface-switch" role="group" aria-label="预览宿主">
        {SURFACES.map((item) => (
          <button
            className={surface === item.id ? 'is-active' : undefined}
            data-testid={`preview-surface-${item.id}`}
            key={item.id}
            type="button"
            aria-pressed={surface === item.id}
            onClick={() => {
              onSurfaceChange(item.id);
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      {surface !== 'web' ? (
        <select
          className="device-select"
          data-testid="preview-device-select"
          aria-label="选择预览机型"
          value={deviceId}
          onChange={(event) => {
            if (isMobileDeviceId(event.target.value)) {
              onDeviceChange(event.target.value);
            }
          }}
        >
          {MOBILE_DEVICES.map((device) => (
            <option key={device.id} value={device.id}>
              {device.label}
            </option>
          ))}
        </select>
      ) : null}

      {surface === 'fullscreen' ? (
        <button
          className="rotate-action"
          data-testid="preview-rotate"
          type="button"
          onClick={() => {
            onOrientationChange(orientation === 'portrait' ? 'landscape' : 'portrait');
          }}
        >
          {orientation === 'portrait' ? '转横屏' : '转竖屏'}
        </button>
      ) : null}

      <button className="refresh-action" data-testid="reload-app-preview" type="button" aria-label="刷新应用预览" onClick={onRefresh}>
        刷新
      </button>
    </div>
  );
}
