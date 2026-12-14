import { useEffect, useRef, useState } from 'react';
import nightRiftMaskUrl from '@/assets/menu/night-rift-mask.webp';
import { createHomeBackdropFallback2D, createHomeBackdropWebGL, type HomeBackdropRenderer } from './home-backdrop-renderer';

interface HomeBackdropCanvasProps {
  src: string;
  active: boolean;
  reducedMotion: boolean;
}

/**
 * Full-frame GPU shader backdrop that animates the original night-rift.webp image itself
 * with a pixel-accurate mask (counter-clockwise black hole + cloud wisps, zero pole/house warp,
 * curling volumetric fog/smoke, fragmented misty drizzle, and concentric ground puddle ripples).
 * Stays mounted across menu tabs so returning to Home resumes instantly with zero WebGL churn.
 */
export function HomeBackdropCanvas({ src, active, reducedMotion }: HomeBackdropCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<HomeBackdropRenderer | null>(null);
  const loadedRef = useRef(false);
  const activeRef = useRef(active);
  const reducedRef = useRef(reducedMotion);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas === null) return;
    const renderer = createHomeBackdropWebGL(canvas) ?? createHomeBackdropFallback2D(canvas);
    if (renderer === null) return;
    rendererRef.current = renderer;

    let cssW = 0;
    let cssH = 0;
    let dpr = 1;
    let rafId = 0;
    let startMs = 0;
    let disposed = false;

    const measure = () => {
      const rect = canvas.getBoundingClientRect();
      cssW = Math.max(1, Math.round(rect.width > 0 ? rect.width : window.innerWidth));
      cssH = Math.max(1, Math.round(rect.height > 0 ? rect.height : window.innerHeight));
      const rawDpr = window.devicePixelRatio;
      dpr = Math.min(rawDpr > 0 ? rawDpr : 1, 1.5);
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

    const applyMask = (maskImg: HTMLImageElement) => {
      if (disposed || maskImg.naturalWidth <= 0) return;
      renderer.setMaskImage?.(maskImg);
      if (loadedRef.current) drawFrame(startMs === 0 ? 0 : (performance.now() - startMs) / 1000);
    };

    const maskImg = new Image();
    maskImg.decoding = 'async';
    maskImg.onload = () => {
      applyMask(maskImg);
    };
    maskImg.src = nightRiftMaskUrl;
    if (maskImg.complete && maskImg.naturalWidth > 0) {
      applyMask(maskImg);
    }

    const startLoop = (img: HTMLImageElement) => {
      if (disposed || loadedRef.current || img.naturalWidth <= 0) return;
      renderer.setImage(img);
      loadedRef.current = true;
      measure();
      drawFrame(0);
      setReady(true);
      const tick = (now: number) => {
        if (disposed) return;
        if (startMs === 0) startMs = now;
        if (activeRef.current && !reducedRef.current) {
          drawFrame((now - startMs) / 1000);
        }
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
    };

    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      startLoop(img);
    };
    img.src = src;
    if (img.complete && img.naturalWidth > 0) {
      startLoop(img);
    }

    return () => {
      disposed = true;
      loadedRef.current = false;
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      renderer.dispose();
      rendererRef.current = null;
    };
  }, [src]);

  useEffect(() => {
    activeRef.current = active;
    reducedRef.current = reducedMotion;
    if (!active || !loadedRef.current || rendererRef.current === null || canvasRef.current === null) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const cssW = Math.max(1, Math.round(rect.width > 0 ? rect.width : window.innerWidth));
    const cssH = Math.max(1, Math.round(rect.height > 0 ? rect.height : window.innerHeight));
    const rawDpr = window.devicePixelRatio;
    const dpr = Math.min(rawDpr > 0 ? rawDpr : 1, 1.5);
    rendererRef.current.render(cssW, cssH, dpr, 0, reducedMotion);
  }, [active, reducedMotion]);

  const cls = ready && active ? 'briefing-fx ready' : 'briefing-fx';
  return <canvas ref={canvasRef} className={cls} data-testid="home-backdrop-fx" aria-hidden="true" />;
}
