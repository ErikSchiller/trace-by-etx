import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../noche/motion';
import { DURATION, SETTLED, type CardScene } from './cardVideo';

/** Plays the scene once; `run` starts it again. With reduced motion it shows the finished card. */
export function CardVideoPreview({ scene, run, label }: { scene: CardScene; run: number; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d', { alpha: false });
    if (!ctx) return;
    // Drawn at the size it is seen, so that small text stays clean.
    const k = Math.min(1, (ctx.canvas.clientWidth * (window.devicePixelRatio || 1)) / scene.w) || 1;
    ctx.canvas.width = Math.round(scene.w * k); ctx.canvas.height = Math.round(scene.h * k);
    ctx.scale(k, k);
    ctx.imageSmoothingQuality = 'high';
    if (prefersReducedMotion()) { scene.draw(ctx, DURATION); return; }
    let raf = 0;
    const t0 = performance.now();
    const step = () => {
      const t = (performance.now() - t0) / 1000;
      scene.draw(ctx, t);
      if (t < SETTLED) raf = requestAnimationFrame(step);
    };
    step();
    return () => cancelAnimationFrame(raf);
  }, [scene, run]);
  return <canvas ref={ref} className="pcm-video" role="img" aria-label={label} />;
}
