import { useEffect, useState } from 'react';

export interface LoamyMetrics {
  vw: number;
  vh: number;
  u: number;
  isCompact: boolean;
  margin: number;
  reducedMotion: boolean;
}

export function computeMetrics(): LoamyMetrics {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 900;
  const isCompact = vw <= 820 || vh > vw || vh <= 520;
  const u = isCompact
    ? Math.max(0.86, Math.min(vw / 390, vh / 780))
    : Math.min(vw / 1440, vh / 900);
  const margin = isCompact ? 18 * u : 45 * u;
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return { vw, vh, u, isCompact, margin, reducedMotion };
}

export function useLoamyMetrics(): LoamyMetrics {
  const [metrics, setMetrics] = useState<LoamyMetrics>(() => computeMetrics());

  useEffect(() => {
    let raf = 0;
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setMetrics(computeMetrics()));
    };
    window.addEventListener('resize', update);
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    mq.addEventListener?.('change', update);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', update);
      mq.removeEventListener?.('change', update);
    };
  }, []);

  return metrics;
}
