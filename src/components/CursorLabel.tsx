import React, { useEffect, useRef } from 'react';

export type CursorMode = 'none' | 'view' | 'drag' | 'turn' | 'add';

interface CursorLabelProps {
  mode: CursorMode;
  enabled: boolean;
}

const LABELS: Record<Exclude<CursorMode, 'none'>, { text: string; bg: string }> = {
  view: { text: 'عرض', bg: '#b3121d' },
  drag: { text: 'اسحب', bg: '#12161c' },
  turn: { text: 'اقلب', bg: '#12161c' },
  add: { text: 'أضف', bg: '#b3121d' },
};

export const CursorLabel: React.FC<CursorLabelProps> = ({ mode, enabled }) => {
  const elRef = useRef<HTMLDivElement | null>(null);
  const posRef = useRef({ x: -120, y: -120, tx: -120, ty: -120, active: false });
  const rafRef = useRef<number | null>(null);
  const lastRef = useRef(0);

  useEffect(() => {
    if (!enabled) return;

    const tick = (now: number) => {
      const dt = Math.min(0.034, (now - lastRef.current) / 1000);
      lastRef.current = now;
      const p = posRef.current;
      const k = 1 - Math.exp(-13 * dt);
      p.x += (p.tx - p.x) * k;
      p.y += (p.ty - p.y) * k;
      if (elRef.current) {
        elRef.current.style.transform = `translate3d(${p.x - 34}px, ${p.y - 34}px, 0)`;
      }
      if (Math.abs(p.tx - p.x) > 0.2 || Math.abs(p.ty - p.y) > 0.2) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const p = posRef.current;
      if (!p.active) {
        p.x = e.clientX;
        p.y = e.clientY;
        p.active = true;
      }
      p.tx = e.clientX;
      p.ty = e.clientY;
      if (rafRef.current === null) {
        lastRef.current = performance.now();
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    const onLeave = () => {
      posRef.current.active = false;
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [enabled]);

  if (!enabled) return null;
  const info = mode !== 'none' ? LABELS[mode] : null;

  return (
    <div
      ref={elRef}
      aria-hidden="true"
      className="fixed top-0 left-0 pointer-events-none z-[1200] flex items-center justify-center rounded-full text-white font-bold select-none"
      style={{
        width: 68,
        height: 68,
        fontSize: 13,
        backgroundColor: info?.bg ?? '#12161c',
        opacity: info ? 1 : 0,
        transition: 'opacity 0.25s ease, background-color 0.2s ease',
        willChange: 'transform, opacity',
      }}
    >
      {info?.text ?? ''}
    </div>
  );
};
