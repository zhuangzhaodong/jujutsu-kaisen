import { useEffect, useRef, useState } from 'react';
import nightRiftMaskUrl from '@/assets/menu/night-rift-mask.webp';
import { isMobileDevice } from '@/game/perf-tier';
import { createHomeBackdropFallback2D, createHomeBackdropWebGL, type HomeBackdropRenderer } from './home-backdrop-renderer';

interface HomeBackdropCanvasProps {
  src: string;
  active: boolean;
  reducedMotion: boolean;
}

function loadImageWithCorsFallback(url: string, wantCors: boolean, onReady: (img: HTMLImageElement) => void): () => void {
  let cancelled = false;
  const attach = (useCors: boolean) => {
    const img = new Image();
    img.decoding = 'async';
    if (useCors) img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!cancelled && img.naturalWidth > 0) onReady(img);
    };
    img.onerror = () => {
      if (!cancelled && useCors) attach(false);
    };
    img.src = url;
    if (img.complete && img.naturalWidth > 0) {
      if (!cancelled) onReady(img);
    }
  };
  attach(wantCors);
  return () => {
    cancelled = true;
  };
}

/**
 * Full-frame GPU shader backdrop that animates the original night-rift.webp image itself
 * with a pixel-accurate mask (counter-clockwise black hole + cloud wisps, zero pole/house warp,
 * curling volumetric fog/smoke, fragmented misty drizzle, and concentric ground puddle ripples).
 * Automatically remounts a clean Canvas 2D fallback if a mobile WebView blocks WebGL or cross-origin textures.
 */
export function HomeBackdropCanvas({ src, active, reducedMotion }: HomeBackdropCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<HomeBackdropRenderer | null>(null);
  const loadedRef = useRef(false);
  const activeRef = useRef(active);
  const reducedRef = useRef(reducedMotion);
  const [mode, setMode] = useState<'webgl' | '2d'>('webgl');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas === null) return;
    let disposed = false;
    const renderer = mode === 'webgl' ? createHomeBackdropWebGL(canvas) : createHomeBackdropFallback2D(canvas);
    if (renderer === null) {
      if (mode === 'webgl') {
        const fallbackId = window.requestAnimationFrame(() => {
          if (!disposed) setMode('2d');
        });
        return () => {
          disposed = true;
          window.cancelAnimationFrame(fallbackId);
        };
      }
      return;
    }
    rendererRef.current = renderer;

    let cssW = 0;
    let cssH = 0;
    let dpr = 1;
    let rafId = 0;
    let startMs = 0;
    let lastDrawMs = 0;
    const mobile = isMobileDevice();
    const minFrameMs = mobile ? 33 : 0;

    const measure = () => {
      const rect = canvas.getBoundingClientRect();
      cssW = Math.max(1, Math.round(rect.width > 0 ? rect.width : window.innerWidth));
      cssH = Math.max(1, Math.round(rect.height > 0 ? rect.height : window.innerHeight));
      const rawDpr = window.devicePixelRatio;
      dpr = Math.min(rawDpr > 0 ? rawDpr : 1, mobile ? 0.85 : 1.5);
    };

    const drawFrame = (timeSec: number) => {
      if (!loadedRef.current) return;
      renderer.render(cssW, cssH, dpr, timeSec, reducedRef.current);
    };

    measure();
    const observer = new ResizeObserver(() => {
      measure();
      if (loadedRef.current) drawFrame(startMs === 0 ? 0 : (performance.now() - startMs) / 1000);
    });
    observer.observe(canvas);

    const cancelMask =
      mode === 'webgl'
        ? loadImageWithCorsFallback(nightRiftMaskUrl, true, (maskImg) => {
            if (disposed) return;
            const ok = renderer.setMaskImage?.(maskImg) ?? true;
            if (!ok) {
              setMode('2d');
              return;
            }
            if (loadedRef.current) drawFrame(startMs === 0 ? 0 : (performance.now() - startMs) / 1000);
          })
        : () => undefined;

    const cancelMain = loadImageWithCorsFallback(src, mode === 'webgl', (img) => {
      if (disposed || loadedRef.current) return;
      const ok = renderer.setImage(img);
      if (!ok) {
        if (mode === 'webgl') setMode('2d');
        return;
      }
      loadedRef.current = true;
      measure();
      drawFrame(0);
      setReady(true);
      const tick = (now: number) => {
        if (disposed) return;
        if (startMs === 0) startMs = now;
        if (activeRef.current && !reducedRef.current && (minFrameMs === 0 || now - lastDrawMs >= minFrameMs)) {
          lastDrawMs = now;
          drawFrame((now - startMs) / 1000);
        }
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
    });

    return () => {
      disposed = true;
      loadedRef.current = false;
      cancelMask();
      cancelMain();
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      renderer.dispose();
      rendererRef.current = null;
    };
  }, [src, mode]);

  useEffect(() => {
    activeRef.current = active;
    reducedRef.current = reducedMotion;
    if (!active || !loadedRef.current || rendererRef.current === null || canvasRef.current === null) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const cssW = Math.max(1, Math.round(rect.width > 0 ? rect.width : window.innerWidth));
    const cssH = Math.max(1, Math.round(rect.height > 0 ? rect.height : window.innerHeight));
    const rawDpr = window.devicePixelRatio;
    const dpr = Math.min(rawDpr > 0 ? rawDpr : 1, isMobileDevice() ? 0.85 : 1.5);
    rendererRef.current.render(cssW, cssH, dpr, 0, reducedMotion);
  }, [active, reducedMotion]);

  const cls = ready && active ? 'briefing-fx ready' : 'briefing-fx';
  return <canvas key={mode} ref={canvasRef} className={cls} data-testid="home-backdrop-fx" aria-hidden="true" />;
}
