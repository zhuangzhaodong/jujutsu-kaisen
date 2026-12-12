import { useEffect, useRef } from 'react';
import { createHomeBackdropScene, renderHomeBackdropFrame } from './home-backdrop-renderer';

interface HomeBackdropCanvasProps {
  reducedMotion: boolean;
}

/**
 * Dynamic atmospheric overlay synced to night-rift.webp (object-fit: cover, object-position: 57% center):
 * rotating swirling black hole rift + gentle slow misty rain + drifting night smoke/mist clouds.
 */
export function HomeBackdropCanvas({ reducedMotion }: HomeBackdropCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas === null) return;
    const context = canvas.getContext('2d');
    if (context === null) return;

    const scene = createHomeBackdropScene();
    let cssW = 0;
    let cssH = 0;
    let dpr = 1;
    let rafId = 0;
    let startMs = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      cssW = Math.max(1, Math.round(rect.width));
      cssH = Math.max(1, Math.round(rect.height));
      const rawDpr = window.devicePixelRatio;
      dpr = Math.min(rawDpr > 0 ? rawDpr : 1, 1.5);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    };

    const drawAt = (timeSec: number) => {
      renderHomeBackdropFrame(context, cssW, cssH, dpr, timeSec, scene);
    };

    resize();
    const observer = new ResizeObserver(() => {
      resize();
      if (reducedMotion) drawAt(0);
    });
    observer.observe(canvas);

    if (reducedMotion) {
      drawAt(0);
      return () => {
        observer.disconnect();
      };
    }

    const tick = (now: number) => {
      if (startMs === 0) startMs = now;
      drawAt((now - startMs) / 1000);
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [reducedMotion]);

  return <canvas ref={canvasRef} className="briefing-fx" data-testid="home-backdrop-fx" aria-hidden="true" />;
}
