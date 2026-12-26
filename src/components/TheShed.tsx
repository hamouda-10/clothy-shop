import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { GARMENTS, type Garment } from '../data/catalog';
import { formatEGP } from '../lib/format';
import { onFrontGarmentsReady } from '../lib/spriteLoader';
import type { LoamyMetrics } from '../lib/viewport';
import { CanvasSprite } from './CanvasSprite';
import type { CursorMode } from './CursorLabel';

export interface AddToToteRequest {
  garment: Garment;
  size: string;
  qty: number;
  sourceRect: DOMRect;
  sourceSection: 'shed' | 'looks' | 'catalog';
  onPhaseChange?: (phase: 'adding' | 'added' | 'idle') => void;
}

interface TheShedProps {
  metrics: LoamyMetrics;
  openGarmentId: number | null;
  onOpenGarment: (id: number | null) => void;
  selectedSizes: Record<number, string>;
  onSelectSize: (id: number, size: string) => void;
  onRequestAdd: (req: AddToToteRequest) => void;
  busyGarmentIds: Set<number>;
  toteActive: boolean;
  onCursorMode: (m: CursorMode) => void;
  onSectionScrollToShop: () => void;
  sectionRef: React.RefObject<HTMLElement | null>;
}

const RAIL_ASPECT = (g: Garment) =>
  (g.frontBox[2] - g.frontBox[0]) / (g.frontBox[3] - g.frontBox[1]);

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export const TheShed: React.FC<TheShedProps> = ({
  metrics,
  openGarmentId,
  onOpenGarment,
  selectedSizes,
  onSelectSize,
  onRequestAdd,
  busyGarmentIds,
  toteActive,
  onCursorMode,
  onSectionScrollToShop,
  sectionRef,
}) => {
  const { vw, vh, u, isCompact, reducedMotion } = metrics;

  const [entered, setEntered] = useState(reducedMotion);
  const [hasDraggedHint, setHasDraggedHint] = useState(false);
  const [isBack, setIsBack] = useState(false);
  const [flipBlur, setFlipBlur] = useState(false);
  const [qty, setQty] = useState(1);
  const [addPhase, setAddPhase] = useState<'idle' | 'adding' | 'added'>('idle');
  const [showEmptyHangerForId, setShowEmptyHangerForId] = useState<number | null>(null);

  const railWrapRef = useRef<HTMLDivElement | null>(null);
  const garmentElsRef = useRef<Record<number, HTMLButtonElement | null>>({});
  const liftedRef = useRef<HTMLDivElement | null>(null);

  // Physics state kept outside React for silky 60fps
  const physRef = useRef<{
    scrollX: number;
    targetX: number;
    velX: number;
    isDragging: boolean;
    pointerDown: boolean;
    startX: number;
    startTarget: number;
    lastPointerX: number;
    lastPointerTime: number;
    draggedMoved: boolean;
    angles: number[];
    angVels: number[];
    lastMouseX: Record<number, number>;
    raf: number | null;
    lastFrame: number;
    prevScrollX: number;
  }>({
    scrollX: 0,
    targetX: 0,
    velX: 0,
    isDragging: false,
    pointerDown: false,
    startX: 0,
    startTarget: 0,
    lastPointerX: 0,
    lastPointerTime: 0,
    draggedMoved: false,
    angles: GARMENTS.map(() => 0),
    angVels: GARMENTS.map(() => 0),
    lastMouseX: {},
    raf: null,
    lastFrame: 0,
    prevScrollX: 0,
  });

  // Reset flip / qty when switching open garment
  useEffect(() => {
    setIsBack(false);
    setQty(1);
    setAddPhase('idle');
  }, [openGarmentId]);

  // Entrance trigger once half-size front garments arrive (or 6s timeout)
  useEffect(() => {
    if (reducedMotion) {
      setEntered(true);
      return;
    }
    let alive = true;
    onFrontGarmentsReady().then(() => {
      if (!alive) return;
      requestAnimationFrame(() => {
        setEntered(true);
        // Kick gentle swing as garments land
        GARMENTS.forEach((_, idx) => {
          setTimeout(() => {
            if (!alive) return;
            physRef.current.angVels[idx] += (idx % 2 === 0 ? 1 : -1) * 1.4;
            startLoop();
          }, 900 + idx * 75);
        });
      });
    });
    return () => {
      alive = false;
    };
  }, [reducedMotion]);

  // Compute exact horizontal positions of all 12 garments along the rail
  const layout = useMemo(() => {
    const railTop = isCompact
      ? (96 + Math.min(60, Math.max(0, (vh - 700) * 0.25))) * u
      : 152 * u;
    const barH = isCompact ? Math.max(3, 3.5 * u) : Math.max(3, 4 * u);
    const scale = isCompact ? 0.78 : 1;

    const items = GARMENTS.map((g) => {
      const h = g.railHeight * scale * u;
      const w = h * RAIL_ASPECT(g);
      return { garment: g, w, h };
    });

    let gap: number;
    if (isCompact) {
      gap = 12 * u;
    } else {
      const firstEightW = items.slice(0, 8).reduce((acc, it) => acc + it.w, 0);
      gap = Math.max(6 * u, (vw - 45 * u - 48 * u - firstEightW) / 8);
    }

    const startMargin = isCompact ? 18 * u : 45 * u;
    let x = startMargin;
    const placed = items.map((it) => {
      const pos = { ...it, x };
      x += it.w + gap;
      return pos;
    });
    const contentWidth = x - gap + startMargin;
    const maxScroll = Math.max(0, contentWidth - vw);

    return { railTop, barH, placed, maxScroll, gap };
  }, [vw, vh, u, isCompact]);

  const layoutRef = useRef(layout);
  layoutRef.current = layout;

  const openGarment = useMemo(
    () => (openGarmentId ? GARMENTS.find((g) => g.id === openGarmentId) ?? null : null),
    [openGarmentId]
  );

  // Main shared pendulum + rail inertia RAF loop
  const step = useCallback(
    (now: number) => {
      const p = physRef.current;
      const dt = Math.min(0.034, Math.max(0.001, (now - p.lastFrame) / 1000));
      p.lastFrame = now;

      const { maxScroll } = layoutRef.current;
      p.targetX = clamp(p.targetX, 0, maxScroll);

      if (!p.isDragging && Math.abs(p.velX) > 0.5) {
        p.targetX = clamp(p.targetX + p.velX * dt, 0, maxScroll);
        p.velX *= Math.exp(-3.4 * dt);
        if (p.targetX <= 0 || p.targetX >= maxScroll) p.velX = 0;
      }

      const followRate = p.isDragging ? 26 : 14;
      const alpha = 1 - Math.exp(-followRate * dt);
      p.scrollX += (p.targetX - p.scrollX) * alpha;
      if (Math.abs(p.targetX - p.scrollX) < 0.08 && !p.isDragging && Math.abs(p.velX) < 0.5) {
        p.scrollX = p.targetX;
      }

      const railSpeedPx = (p.scrollX - p.prevScrollX) / dt;
      p.prevScrollX = p.scrollX;
      const railSpeedU = railSpeedPx / Math.max(0.4, u);
      const pushFromRail = reducedMotion ? 0 : clamp(railSpeedU * 0.62, -520, 520) * (Math.PI / 180);

      if (railWrapRef.current) {
        railWrapRef.current.style.transform = `translate3d(${-p.scrollX}px, 0, 0)`;
      }

      let anyMoving =
        p.isDragging ||
        Math.abs(p.targetX - p.scrollX) > 0.08 ||
        Math.abs(p.velX) > 0.5;

      const maxRad = (11 * Math.PI) / 180;
      for (let i = 0; i < GARMENTS.length; i++) {
        if (!reducedMotion) {
          let a = p.angles[i];
          let v = p.angVels[i];
          v += (-68 * a - 7.2 * v + pushFromRail) * dt;
          a += v * dt;
          if (a > maxRad) {
            a = maxRad;
            v = Math.min(0, v);
          } else if (a < -maxRad) {
            a = -maxRad;
            v = Math.max(0, v);
          }
          if (Math.abs(a) < 0.0005 && Math.abs(v) < 0.004 && Math.abs(pushFromRail) < 0.05) {
            a = 0;
            v = 0;
          } else {
            anyMoving = true;
          }
          p.angles[i] = a;
          p.angVels[i] = v;

          const el = garmentElsRef.current[GARMENTS[i].id];
          if (el) {
            const deg = (a * 180) / Math.PI;
            el.style.transform = `rotate(${deg.toFixed(2)}deg)`;
          }
        }
      }

      if (anyMoving) {
        p.raf = requestAnimationFrame(step);
      } else {
        p.raf = null;
      }
    },
    [u, reducedMotion]
  );

  const startLoop = useCallback(() => {
    const p = physRef.current;
    if (p.raf === null) {
      p.lastFrame = performance.now();
      p.raf = requestAnimationFrame(step);
    }
  }, [step]);

  // Clamp scroll on resize
  useEffect(() => {
    const p = physRef.current;
    p.targetX = clamp(p.targetX, 0, layout.maxScroll);
    p.scrollX = clamp(p.scrollX, 0, layout.maxScroll);
    startLoop();
  }, [layout.maxScroll, startLoop]);

  // Cleanup RAF
  useEffect(() => {
    return () => {
      if (physRef.current.raf !== null) cancelAnimationFrame(physRef.current.raf);
    };
  }, []);

  // Rail pointer drag (works both mouse and touch, preserves vertical scroll on touch)
  const onStagePointerDown = (e: React.PointerEvent) => {
    if (openGarmentId !== null) return;
    if ((e.target as HTMLElement).closest('[data-interactive-ui="true"]')) return;
    const p = physRef.current;
    p.pointerDown = true;
    p.draggedMoved = false;
    p.isDragging = false;
    p.startX = e.clientX;
    p.startTarget = p.targetX;
    p.lastPointerX = e.clientX;
    p.lastPointerTime = performance.now();
    p.velX = 0;
  };

  const onStagePointerMove = (e: React.PointerEvent) => {
    const p = physRef.current;
    if (!p.pointerDown) return;
    const dx = e.clientX - p.startX;
    if (!p.isDragging && Math.abs(dx) > 6) {
      p.isDragging = true;
      p.draggedMoved = true;
      setHasDraggedHint(true);
    }
    if (p.isDragging) {
      const now = performance.now();
      const dt = Math.max(0.004, (now - p.lastPointerTime) / 1000);
      const stepDx = e.clientX - p.lastPointerX;
      p.velX = clamp((-stepDx * 1.15) / dt, -2600, 2600);
      p.lastPointerX = e.clientX;
      p.lastPointerTime = now;
      p.targetX = clamp(p.startTarget - dx * 1.15, 0, layoutRef.current.maxScroll);
      startLoop();
    }
  };

  const onStagePointerUp = () => {
    const p = physRef.current;
    p.pointerDown = false;
    if (p.isDragging) {
      p.isDragging = false;
      startLoop();
    }
  };

  // Horizontal wheel scrolling (never hijack vertical page scroll!)
  const onStageWheel = (e: React.WheelEvent) => {
    if (openGarmentId !== null) return;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 2) {
      e.preventDefault();
      setHasDraggedHint(true);
      const p = physRef.current;
      p.targetX = clamp(p.targetX + e.deltaX * 1.1, 0, layoutRef.current.maxScroll);
      p.velX = 0;
      startLoop();
    }
  };

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (openGarmentId !== null) {
        if (e.key === 'Escape' && !toteActive) {
          onOpenGarment(null);
        }
        return;
      }
      if (e.key === 'ArrowLeft') {
        physRef.current.targetX = clamp(
          physRef.current.targetX - 260 * u,
          0,
          layoutRef.current.maxScroll
        );
        startLoop();
      } else if (e.key === 'ArrowRight') {
        physRef.current.targetX = clamp(
          physRef.current.targetX + 260 * u,
          0,
          layoutRef.current.maxScroll
        );
        startLoop();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openGarmentId, toteActive, u, startLoop, onOpenGarment]);

  // Garment hover pendulum nudge
  const onGarmentPointerMove = (idx: number, e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || reducedMotion) return;
    const p = physRef.current;
    const prev = p.lastMouseX[idx];
    p.lastMouseX[idx] = e.clientX;
    if (prev !== undefined) {
      const dx = e.clientX - prev;
      if (Math.abs(dx) > 0.5) {
        p.angVels[idx] += clamp(-dx, -26, 26) * 1.5 * 0.032;
        startLoop();
      }
    }
  };

  const onGarmentPointerLeave = (idx: number) => {
    delete physRef.current.lastMouseX[idx];
  };

  // Bring focused garment into view
  const onGarmentFocus = (idx: number) => {
    const item = layoutRef.current.placed[idx];
    if (!item) return;
    const p = physRef.current;
    if (item.x < p.targetX + 24) {
      p.targetX = Math.max(0, item.x - 45 * u);
      startLoop();
    } else if (item.x + item.w > p.targetX + vw - 24) {
      p.targetX = Math.min(layoutRef.current.maxScroll, item.x + item.w - vw + 45 * u);
      startLoop();
    }
  };

  // Blurred flip front <-> back (.24s)
  const triggerFlip = useCallback(() => {
    if (reducedMotion) {
      setIsBack((b) => !b);
      return;
    }
    setFlipBlur(true);
    setTimeout(() => {
      setIsBack((b) => !b);
      setTimeout(() => setFlipBlur(false), 120);
    }, 120);
  }, [reducedMotion]);

  // Lifted piece drag-to-flip
  const liftDragRef = useRef<{ down: boolean; startX: number; flipped: boolean }>({
    down: false,
    startX: 0,
    flipped: false,
  });

  const handleAddClick = () => {
    if (!openGarment || busyGarmentIds.has(openGarment.id)) return;
    const rect = liftedRef.current?.getBoundingClientRect();
    if (!rect) return;
    const size = selectedSizes[openGarment.id] ?? openGarment.defaultSize;
    setShowEmptyHangerForId(openGarment.id);
    onRequestAdd({
      garment: openGarment,
      size,
      qty,
      sourceRect: rect,
      sourceSection: 'shed',
      onPhaseChange: (phase) => {
        setAddPhase(phase);
        if (phase === 'idle') {
          setShowEmptyHangerForId(null);
        }
      },
    });
  };

  const handleHangBack = () => {
    if (toteActive) return;
    onOpenGarment(null);
  };

  // Compute lifted piece geometry
  const liftedGeometry = useMemo(() => {
    if (!openGarment) return null;
    const aspect = RAIL_ASPECT(openGarment);
    if (isCompact) {
      const h = (openGarment.isTall ? 332 : 300) * u;
      const w = Math.min(vw * 0.78, h * aspect);
      return {
        left: (vw - w) / 2,
        top: 66 * u,
        w,
        h,
      };
    }
    const h = (openGarment.isTall ? 716 : 610) * u;
    const w = h * aspect;
    const hookTop = (openGarment.isTall ? 100 : 112) * u;
    return {
      left: vw * 0.292 - w / 2,
      top: hookTop,
      w,
      h,
    };
  }, [openGarment, vw, u, isCompact]);

  const shedMinHeight = isCompact
    ? openGarment
      ? `max(100svh, ${Math.round(860 * u)}px)`
      : `max(100svh, ${Math.round(700 * u)}px)`
    : '100svh';

  return (
    <section
      id="shed"
      ref={sectionRef}
      aria-label="المخزن - علاقة ملابس العمل"
      className="relative w-full overflow-x-clip select-none"
      style={{
        minHeight: shedMinHeight,
        height: isCompact && openGarment ? 'auto' : isCompact ? shedMinHeight : '100svh',
        backgroundColor: 'var(--bg)',
        paddingBottom: isCompact && openGarment ? '48px' : undefined,
        touchAction: openGarment ? 'auto' : 'pan-y',
      }}
      onPointerDown={onStagePointerDown}
      onPointerMove={onStagePointerMove}
      onPointerUp={onStagePointerUp}
      onPointerCancel={onStagePointerUp}
      onWheel={onStageWheel}
      onMouseMove={(e) => {
        if (isCompact) return;
        const target = e.target as HTMLElement;
        if (
          target.closest('header') ||
          target.closest('[data-details-col="true"]') ||
          target.closest('button[data-no-cursor="true"]')
        ) {
          onCursorMode('none');
          return;
        }
        if (target.closest('[data-lifted-garment="true"]')) {
          onCursorMode('turn');
        } else if (target.closest('[data-rail-garment="true"]') && !openGarment) {
          onCursorMode('view');
        } else if (!openGarment) {
          onCursorMode('drag');
        } else {
          onCursorMode('none');
        }
      }}
      onMouseLeave={() => onCursorMode('none')}
      onClick={(e) => {
        if (!openGarment || toteActive) return;
        const target = e.target as HTMLElement;
        if (
          target.closest('[data-details-col="true"]') ||
          target.closest('[data-lifted-garment="true"]') ||
          target.closest('[data-hang-back="true"]')
        ) {
          return;
        }
        onOpenGarment(null);
      }}
    >
      {/* Metal hanging bar (exact LTR coordinate stage) */}
      <div
        dir="ltr"
        aria-hidden="true"
        className="absolute inset-x-0 loamy-rail-bar pointer-events-none"
        style={{
          top: `${layout.railTop}px`,
          height: `${layout.barH}px`,
          opacity: openGarment ? 0.35 : 1,
          transition: 'opacity 0.38s ease',
          zIndex: 10,
        }}
      />

      {/* Sliding rail track of 12 hanging garments */}
      <div
        dir="ltr"
        className="absolute inset-0 overflow-hidden"
        style={{ pointerEvents: openGarment ? 'none' : 'auto', zIndex: 20 }}
      >
        <div
          ref={railWrapRef}
          className="absolute top-0 left-0 h-full will-change-transform"
          style={{ width: `${layout.placed[layout.placed.length - 1]?.x + 400}px` }}
        >
          {layout.placed.map((item, idx) => {
            const g = item.garment;
            const isOpen = openGarmentId === g.id;
            const screenX = item.x - physRef.current.scrollX;
            const behindDetails = openGarment && !isCompact && screenX + item.w > vw - 490 * u;
            const baseOpacity = isOpen ? 0 : openGarment ? (behindDetails ? 0.07 : 0.2) : 1;
            const enterDelay = reducedMotion ? 0 : 100 + idx * 75;
            const enterY = entered || reducedMotion ? 0 : -Math.max(460, layout.railTop + item.h + 120);

            return (
              <div
                key={g.id}
                className="absolute"
                style={{
                  left: `${item.x}px`,
                  top: `${layout.railTop - 4 * u}px`,
                  width: `${item.w}px`,
                  height: `${item.h}px`,
                  transform: `translate3d(0, ${enterY}px, 0)`,
                  transition: reducedMotion
                    ? 'opacity 0.35s ease'
                    : `transform 0.9s cubic-bezier(0.34, 0.08, 0.22, 1) ${enterDelay}ms, opacity 0.38s ease`,
                  opacity: baseOpacity,
                }}
              >
                <button
                  type="button"
                  data-rail-garment="true"
                  ref={(el) => {
                    garmentElsRef.current[g.id] = el;
                  }}
                  onFocus={() => onGarmentFocus(idx)}
                  onPointerMove={(e) => onGarmentPointerMove(idx, e)}
                  onPointerLeave={() => onGarmentPointerLeave(idx)}
                  onClick={() => {
                    if (physRef.current.draggedMoved) return;
                    onOpenGarment(g.id);
                  }}
                  aria-label={`عرض ${g.name} — ${formatEGP(g.price)}`}
                  className="block w-full h-full p-0 m-0 border-0 bg-transparent cursor-pointer relative"
                  style={{
                    transformOrigin: '50% 0%',
                    willChange: 'transform',
                  }}
                >
                  <CanvasSprite
                    spriteKey={`g-front-${g.id}`}
                    shadow
                    ariaLabel={g.name}
                    className="w-full h-full object-contain pointer-events-none"
                    style={{
                      width: '116%',
                      height: '116%',
                      marginLeft: '-8%',
                      marginTop: '-6%',
                    }}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Compact mobile drag hint pill */}
      {isCompact && !openGarment && (
        <div
          aria-hidden={hasDraggedHint}
          className="absolute left-1/2 -translate-x-1/2 pointer-events-none z-30 transition-opacity duration-500"
          style={{
            top: `${layout.railTop + 312 * u}px`,
            opacity: hasDraggedHint ? 0 : 1,
          }}
        >
          <div
            className="bg-[#12161c] text-white whitespace-nowrap px-4 py-1.5 font-semibold"
            style={{ fontSize: 11, borderRadius: 999 }}
          >
            ← اسحب لاستعراض العلاقة كاملة →
          </div>
        </div>
      )}

      {/* Hero Headline & corner editorial copy (fades out when garment is lifted) */}
      <div
        className="pointer-events-none transition-opacity duration-350"
        style={{
          opacity: openGarment ? 0 : entered ? 1 : 0,
          transitionDelay: openGarment ? '0.02s' : entered ? '0.35s' : '0s',
          zIndex: 25,
        }}
      >
        <h1
          className="font-ruqaa font-bold text-[#12161c] absolute left-1/2 -translate-x-1/2 text-center leading-none whitespace-nowrap"
          style={{
            bottom: isCompact ? 'calc(92 * var(--u))' : 'calc(38 * var(--u))',
            fontSize: isCompact ? 'calc(108 * var(--u))' : 'calc(188 * var(--u))',
            lineHeight: 1.05,
            letterSpacing: '-0.02em',
          }}
        >
          المخزن
        </h1>

        {/* Bottom right Arabic editorial note */}
        <div
          className="absolute loamy-cap text-right text-[#12161c]"
          style={{
            right: 'var(--margin)',
            bottom: isCompact ? 'calc(20 * var(--u))' : 'calc(46 * var(--u))',
            maxWidth: isCompact ? '52%' : '320px',
            fontSize: isCompact ? 'max(11px, calc(8.8 * var(--u)))' : undefined,
          }}
        >
          <div>اختر قطعة لرفعها عن العلاقة.</div>
          <div>أقلبها لمشاهدة الخياطة والظهر.</div>
          {!isCompact && <div>اسحب العلاقة لاستعراض باقي القطع.</div>}
        </div>

        {/* Bottom left season/location note */}
        <div
          className="absolute loamy-cap text-left text-[#12161c]"
          style={{
            left: 'var(--margin)',
            bottom: isCompact ? 'calc(20 * var(--u))' : 'calc(46 * var(--u))',
            maxWidth: isCompact ? '40%' : '300px',
            fontSize: isCompact ? 'max(11px, calc(8.8 * var(--u)))' : undefined,
          }}
        >
          <div>موسم الزراعة ٢٠٢٧</div>
          <div className={vw < 375 ? 'hidden' : 'block'}>
            جميع الأسعار بالجنيه المصري
          </div>
        </div>
      </div>

      {/* Lifted Garment Inspection Layer */}
      {openGarment && liftedGeometry && (
        <>
          {/* HANG IT BACK action */}
          <button
            type="button"
            data-hang-back="true"
            data-no-cursor="true"
            onClick={handleHangBack}
            disabled={toteActive}
            className="absolute loamy-cap text-[#12161c] hover:text-[#b3121d] transition-colors cursor-pointer z-40 pb-1 disabled:opacity-40"
            style={{
              right: 'var(--margin)',
              top: isCompact ? 'calc(68 * var(--u))' : 'calc(88 * var(--u))',
              borderBottom: '1.5px solid currentColor',
            }}
          >
            أعدها للتعليق
          </button>

          {/* Lifted garment image (flips front <-> back with blur) */}
          <div
            ref={liftedRef}
            dir="ltr"
            data-lifted-garment="true"
            className="absolute z-30 cursor-pointer"
            style={{
              left: `${liftedGeometry.left}px`,
              top: `${liftedGeometry.top}px`,
              width: `${liftedGeometry.w}px`,
              height: `${liftedGeometry.h}px`,
              transformOrigin: '50% 0%',
              transition: reducedMotion
                ? 'none'
                : 'left 0.72s cubic-bezier(0.36, 0, 0.1, 1), top 0.72s cubic-bezier(0.36, 0, 0.1, 1)',
            }}
            onPointerDown={(e) => {
              liftDragRef.current = { down: true, startX: e.clientX, flipped: false };
            }}
            onPointerMove={(e) => {
              if (!liftDragRef.current.down || liftDragRef.current.flipped) return;
              if (Math.abs(e.clientX - liftDragRef.current.startX) > 36) {
                liftDragRef.current.flipped = true;
                triggerFlip();
              }
            }}
            onPointerUp={() => {
              const wasDrag = liftDragRef.current.flipped;
              liftDragRef.current.down = false;
              if (!wasDrag) triggerFlip();
            }}
          >
            {/* Empty hanger stays behind while garment flies to the tote */}
            {showEmptyHangerForId === openGarment.id && (
              <div
                className="absolute left-1/2 -translate-x-1/2 top-0 pointer-events-none"
                style={{
                  width: openGarment.isTrouser ? '78%' : '62%',
                  height: openGarment.isTrouser ? '14%' : '20%',
                  zIndex: 1,
                }}
              >
                <CanvasSprite
                  spriteKey={openGarment.isTrouser ? 'hanger-clip' : 'hanger-wood'}
                  className="w-full h-full object-contain"
                />
              </div>
            )}

            <div
              className="w-full h-full relative"
              style={{
                opacity: showEmptyHangerForId === openGarment.id ? 0 : 1,
                filter: flipBlur ? `blur(${Math.max(3, 5 * u)}px)` : 'blur(0px)',
                transition: 'filter 0.14s ease, opacity 0.15s ease',
              }}
            >
              <CanvasSprite
                spriteKey={isBack ? `g-back-${openGarment.id}` : `g-front-${openGarment.id}`}
                shadow
                ariaLabel={`${openGarment.name} - ${isBack ? 'الظهر' : 'الواجهة'}`}
                className="w-full h-full object-contain pointer-events-none"
                style={{
                  width: '116%',
                  height: '116%',
                  marginLeft: '-8%',
                  marginTop: '-6%',
                }}
              />
            </div>
          </div>

          {/* Right Arabic Details Column */}
          <div
            data-details-col="true"
            className={isCompact ? 'relative mx-auto z-40 px-4' : 'absolute z-40 text-right'}
            style={
              isCompact
                ? {
                    marginTop: `${liftedGeometry.top + liftedGeometry.h + 24 * u}px`,
                    maxWidth: `${420 * u}px`,
                  }
                : {
                    right: 'var(--margin)',
                    top: 'calc(168 * var(--u))',
                    width: 'calc(404 * var(--u))',
                  }
            }
          >
            <div className="loamy-cap text-[#12161c]/80 flex items-center gap-2">
              <span>{openGarment.category}</span>
              <span aria-hidden="true">·</span>
              <span>{openGarment.colorName}</span>
            </div>

            <h2
              className="font-ruqaa font-bold text-[#12161c]"
              style={{
                fontSize: isCompact ? 'calc(38 * var(--u))' : 'calc(48 * var(--u))',
                lineHeight: 1.2,
                marginTop: 'calc(10 * var(--u))',
                marginBottom: 'calc(16 * var(--u))',
              }}
            >
              {openGarment.name}
            </h2>

            <div className="loamy-cap text-[#12161c]">
              <div>{openGarment.materialLines[0]}</div>
              <div>{openGarment.materialLines[1]}</div>
            </div>

            <div
              className="font-bold text-[#12161c] tabular-nums"
              style={{
                fontSize: isCompact ? 'calc(20 * var(--u))' : 'calc(24 * var(--u))',
                marginTop: 'calc(18 * var(--u))',
                marginBottom: 'calc(18 * var(--u))',
              }}
            >
              {formatEGP(openGarment.price)}
            </div>

            <p
              className="text-[#12161c]"
              style={{
                fontSize: isCompact ? 'calc(13.5 * var(--u))' : 'calc(15.5 * var(--u))',
                lineHeight: 1.65,
                margin: 0,
              }}
            >
              {openGarment.textLines[0]}، {openGarment.textLines[1]}
            </p>

            <div
              className="loamy-cap text-[#12161c] pb-3 mt-4 mb-4 flex items-center justify-between"
              style={{ borderBottom: '1px solid var(--line)' }}
            >
              <span>{openGarment.composition}</span>
              <span className="text-[#12161c]/70 tabular-nums">
                متوفر: {openGarment.inStock} قطعة
              </span>
            </div>

            {/* Sizes + Quantity */}
            <div className="flex items-end justify-between gap-4 mb-5">
              <div>
                <div className="loamy-cap text-[#12161c] mb-2">المقاس</div>
                <div className="flex items-center flex-wrap" style={{ gap: 'calc(9 * var(--u))' }}>
                  {openGarment.sizes.map((sz) => {
                    const active = (selectedSizes[openGarment.id] ?? openGarment.defaultSize) === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onSelectSize(openGarment.id, sz)}
                        className={`loamy-size ${active ? 'is-selected' : ''}`}
                        style={{
                          minWidth: 'max(34px, calc(42 * var(--u)))',
                          height: 'max(34px, calc(36 * var(--u)))',
                          paddingInline: '6px',
                        }}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="loamy-cap text-[#12161c] mb-2">الكمية</div>
                <div
                  className="inline-flex items-center"
                  style={{ border: '1px solid rgba(18,22,28,0.7)', height: 'max(34px, calc(36 * var(--u)))' }}
                >
                  <button
                    type="button"
                    aria-label="تقليل الكمية"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="w-8 h-full flex items-center justify-center hover:bg-[#12161c] hover:text-white transition-colors cursor-pointer"
                  >
                    <Minus size={13} />
                  </button>
                  <span className="w-8 text-center font-semibold text-sm tabular-nums">{qty}</span>
                  <button
                    type="button"
                    aria-label="زيادة الكمية"
                    onClick={() => setQty((q) => Math.min(openGarment.inStock, q + 1))}
                    className="w-8 h-full flex items-center justify-center hover:bg-[#12161c] hover:text-white transition-colors cursor-pointer"
                  >
                    <Plus size={13} />
                  </button>
                </div>
              </div>
            </div>

            {/* Action buttons: 1.28 to 1 side by side */}
            <div className="flex items-center" style={{ gap: 'calc(13 * var(--u))' }}>
              <button
                type="button"
                onClick={handleAddClick}
                disabled={busyGarmentIds.has(openGarment.id)}
                className={`loamy-btn ${
                  addPhase === 'adding' ? 'is-adding' : addPhase === 'added' ? 'is-added' : ''
                }`}
                style={{ flex: '1.28' }}
              >
                {addPhase === 'adding'
                  ? 'جاري الإضافة...'
                  : addPhase === 'added'
                    ? 'تمت الإضافة ✓'
                    : qty > 1
                      ? `أضف ${qty} للحقيبة`
                      : 'أضف إلى الحقيبة'}
              </button>
              <button
                type="button"
                onClick={triggerFlip}
                className="loamy-btn-outline"
                style={{ flex: '1' }}
              >
                {isBack ? 'شاهد الواجهة' : 'شاهد الظهر'}
              </button>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2">
              {!isCompact && (
                <div className="loamy-cap text-[#12161c]/75" style={{ fontSize: 11 }}>
                  اسحب أفقياً لقلب القطعة · ESC للإعادة
                </div>
              )}
              <button
                type="button"
                onClick={onSectionScrollToShop}
                className="loamy-cap text-[#b3121d] hover:text-[#12161c] underline underline-offset-4 cursor-pointer"
              >
                المزيد من {openGarment.category}
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
};
