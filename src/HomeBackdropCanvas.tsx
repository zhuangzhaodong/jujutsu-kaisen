import { useEffect, useRef, useState } from 'react';
import { createHomeBackdropWebGL } from './home-backdrop-renderer';

interface HomeBackdropCanvasProps {
  src: string;
  reducedMotion: boolean;
}

/**
 * Full-frame GPU shader backdrop that animates the original night-rift.webp image itself
 * (counter-clockwise black hole pixel advection, drifting mist/smoke, soft backlit misty rain,
 * and wet-pavement reflection ripples) rather than pasting separate lines on top.
 */
export function HomeBackdropCanvas({ src, reducedMotion }: HomeBackdropCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas === null) return;
    const renderer = createHomeBackdropWebGL(canvas);
    if (renderer === null) return;

    let cssW = 0;
    let cssH = 0;
    let dpr = 1;
    let rafId = 0;
    let startMs = 0;
    let disposed = false;

    const measure = () => {
      const rect = canvas.getBoundingClientRect();
      cssW = Math.max(1, Math.round(rect.width));
      cssH = Math.max(1, Math.round(rect.height));
      const rawDpr = window.devicePixelRatio;
      dpr = Math.min(rawDpr > 0 ? rawDpr : 1, 1.5);
    };

    const drawFrame = (timeSec: number) => {
      renderer.render(cssW, cssH, dpr, timeSec, reducedMotion);
    };

    measure();
    const observer = new ResizeObserver(() => {
      measure();
      if (reducedMotion) drawFrame(0);
    });
    observer.observe(canvas);

    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (disposed || img.naturalWidth <= 0) return;
      renderer.setImage(img);
      measure();
      drawFrame(0);
      setReady(true);
      if (reducedMotion) return;
      const tick = (now: number) => {
        if (disposed) return;
        if (startMs === 0) startMs = now;
        drawFrame((now - startMs) / 1000);
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
    };
    img.src = src;

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      renderer.dispose();
    };
  }, [src, reducedMotion]);

  return <canvas ref={canvasRef} className={ready ? 'briefing-fx ready' : 'briefing-fx'} data-testid="home-backdrop-fx" aria-hidden="true" />;
}
