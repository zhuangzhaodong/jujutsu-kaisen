import { useCallback, useEffect, useRef, useState } from 'react';
import { ControlPanel } from './components/ControlPanel';
import { PreviewFrame, type RuntimeStatus } from './components/PreviewFrame';
import { createMockCandyJar } from './mocks/candyJarMock';
import { loadLocalPreviewManifest, type AppOrientation } from './runtime/localPreviewManifest';
import { createPreviewBridge } from './runtime/previewBridge';
import type { MobileDeviceId, PreviewSurface } from './runtime/previewViewport';

function getAppUrl(): string {
  const value = import.meta.env.VITE_LOCAL_APP_URL;
  if (value === undefined || value === '') {
    throw new Error('VITE_LOCAL_APP_URL is required');
  }
  return value;
}

const appUrl = getAppUrl();

function App() {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [runtimeStatus, setRuntimeStatus] = useState<RuntimeStatus>('启动中');
  const [surface, setSurface] = useState<PreviewSurface>('fullscreen');
  const [deviceId, setDeviceId] = useState<MobileDeviceId>('standard');
  const [fullscreenOrientation, setFullscreenOrientation] = useState<AppOrientation>('portrait');
  const [candyJar] = useState(createMockCandyJar);

  const handleRuntimeConnected = useCallback(() => {
    setRuntimeStatus('运行时已连接');
  }, []);

  const handleRuntimeConnectionFailed = useCallback(() => {
    setRuntimeStatus('运行时连接失败');
  }, []);

  const handleRefresh = useCallback(() => {
    const iframe = iframeRef.current;
    if (iframe === null) return;
    setRuntimeStatus('正在刷新');
    iframe.src = appUrl;
  }, []);

  useEffect(() => {
    void loadLocalPreviewManifest()
      .then((manifest) => {
        setFullscreenOrientation(manifest.orientation);
      })
      .catch((error: unknown) => {
        console.error('[local-preview] failed to load manifest:', error);
      });
  }, []);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (iframe === null) {
      throw new Error('Preview iframe not found');
    }

    const previousCandyJar = window.CandyJar;
    window.CandyJar = candyJar;
    const cleanupBridge = createPreviewBridge({
      candyJar,
      iframe,
      onRuntimeConnected: handleRuntimeConnected,
      onRuntimeConnectionFailed: handleRuntimeConnectionFailed,
    });

    return () => {
      cleanupBridge();
      if (previousCandyJar === undefined) {
        delete window.CandyJar;
      } else {
        window.CandyJar = previousCandyJar;
      }
    };
  }, [candyJar, handleRuntimeConnected, handleRuntimeConnectionFailed]);

  return (
    <main className="preview-layout">
      <PreviewFrame
        appUrl={appUrl}
        deviceId={deviceId}
        iframeRef={iframeRef}
        orientation={fullscreenOrientation}
        runtimeStatus={runtimeStatus}
        surface={surface}
        onDeviceChange={setDeviceId}
        onOrientationChange={setFullscreenOrientation}
        onRefresh={handleRefresh}
        onSurfaceChange={setSurface}
      />
      <ControlPanel />
    </main>
  );
}

export default App;
