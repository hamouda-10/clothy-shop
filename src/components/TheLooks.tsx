import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GARMENT_BY_ID, LOOKS, type Garment, type Look } from '../data/catalog';
import { calcBundlePrice, formatEGP } from '../lib/format';
import type { LoamyMetrics } from '../lib/viewport';
import { CanvasSprite } from './CanvasSprite';
import type { CursorMode } from './CursorLabel';
import type { AddToToteRequest } from './TheShed';

interface TheLooksProps {
  metrics: LoamyMetrics;
  selectedSizes: Record<number, string>;
  onSelectSize: (id: number, size: string) => void;
  onRequestAdd: (req: AddToToteRequest) => void;
  onRequestKit: (reqs: AddToToteRequest[]) => void;
  busyGarmentIds: Set<number>;
  toteActive: boolean;
  onCursorMode: (m: CursorMode) => void;
  onInspectGarment: (id: number) => void;
}

function mod(n: number, m: number) {
  return ((n % m) + m) % m;
}

const getModelAnchorStyle = (
  look: Look,
  isBack: boolean,
  heightPx: number,
  centerXPx: number,
  floorBottomPx: number
) => {
  const box = isBack ? look.backBox : look.frontBox;
  const bodyX = isBack ? look.backBodyCentreX : look.frontBodyCentreX;
  const bw = box[2] - box[0];
  const bh = box[3] - box[1];
  const h = isBack ? heightPx * 1.012 : heightPx;
  const w = h * (bw / bh);
  const relCenter = (bodyX - box[0]) / bw;
  const left = centerXPx - relCenter * w;
  return {
    left,
    width: w,
    height: h,
    bottom: floorBottomPx,
  };
};

export const TheLooks: React.FC<TheLooksProps> = ({
  metrics,
  selectedSizes,
  onSelectSize,
  onRequestAdd,
  onRequestKit,
  busyGarmentIds,
  toteActive,
  onCursorMode,
  onInspectGarment,
}) => {
  const { vw, u, isCompact, reducedMotion } = metrics;

  const [activeIdx, setActiveIdx] = useState(0);
  const [frontBack, setFrontBack] = useState(false);
  const [flipBlur, setFlipBlur] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [hoverPanel, setHoverPanel] = useState(false);
  const [hoveredPieceId, setHoveredPieceId] = useState<number | null>(null);
  const [piecePhases, setPiecePhases] = useState<Record<number, 'idle' | 'adding' | 'added'>>({});
  const [kitPhase, setKitPhase] = useState<'idle' | 'adding' | 'added'>('idle');
  const [railEntering, setRailEntering] = useState(false);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);

  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const railGarmentRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const lastManualRef = useRef(0);
  const dragRef = useRef({ down: false, startX: 0, moved: false });
  const prevIdx = mod(activeIdx - 1, LOOKS.length);
  const nextIdx = mod(activeIdx + 1, LOOKS.length);

  // IntersectionObserver so autoplay only runs while section is visible
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => setIsVisible(entries.some((en) => en.isIntersecting)),
      { threshold: 0.25 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const goLook = useCallback(
    (delta: number, isManual = true) => {
      if (isManual) lastManualRef.current = Date.now();
      setFrontBack(false);
      setRailEntering(true);
      setActiveIdx((i) => mod(i + delta, LOOKS.length));
      setTimeout(() => setRailEntering(false), 600);
    },
    []
  );

  // Autoplay: holds comfortably and pauses on hover, flipped model, or busy tote
  useEffect(() => {
    if (reducedMotion || !isVisible || hoverPanel || frontBack || toteActive) return;
    const timer = setInterval(() => {
      if (Date.now() - lastManualRef.current < 2500) return;
      goLook(1, false);
    }, 3800);
    return () => clearInterval(timer);
  }, [reducedMotion, isVisible, hoverPanel, frontBack, toteActive, goLook]);

  const flipFrontModel = useCallback(() => {
    lastManualRef.current = Date.now();
    if (reducedMotion) {
      setFrontBack((b) => !b);
      return;
    }
    setFlipBlur(true);
    setTimeout(() => {
      setFrontBack((b) => !b);
      setTimeout(() => setFlipBlur(false), 120);
    }, 120);
  }, [reducedMotion]);

  const activeLook = LOOKS[activeIdx];
  const outfitGarments = useMemo(
    () => activeLook.pieceIds.map((id) => GARMENT_BY_ID[id]).filter(Boolean),
    [activeLook]
  );
  const fullSum = outfitGarments.reduce((acc, g) => acc + g.price, 0);
  const bundlePrice = calcBundlePrice(fullSum);

  // Stage geometry
  const stageW = isCompact ? vw : Math.max(460, vw - 635 * u);
  const stageH = isCompact ? 470 * u : Math.max(640, metrics.vh);
  const floorBottom = isCompact ? 14 * u : 54 * u;
  const frontH = isCompact ? 376 * u : 742 * u;
  const sideH = frontH * 0.56;
  const centerStageX = isCompact ? stageW * 0.5 : stageW * 0.485;
  const sideSpan = isCompact ? Math.min(190 * u, stageW * 0.34) : stageW * 0.336;

  const handleAddSingle = (g: Garment) => {
    if (busyGarmentIds.has(g.id)) return;
    lastManualRef.current = Date.now();
    const el = railGarmentRefs.current[g.id];
    const fallbackRect = stageRef.current?.getBoundingClientRect() ?? new DOMRect(stageW / 2, 200, 120, 180);
    const rect = el?.getBoundingClientRect() ?? fallbackRect;
    const size = selectedSizes[g.id] ?? g.defaultSize;
    onRequestAdd({
      garment: g,
      size,
      qty: 1,
      sourceRect: rect,
      sourceSection: 'looks',
      onPhaseChange: (phase) => setPiecePhases((prev) => ({ ...prev, [g.id]: phase })),
    });
  };

  const handleAddKit = () => {
    lastManualRef.current = Date.now();
    const avail = outfitGarments.filter((g) => !busyGarmentIds.has(g.id));
    if (avail.length === 0) return;
    const reqs: AddToToteRequest[] = avail.map((g) => {
      const el = railGarmentRefs.current[g.id];
      const fallbackRect = stageRef.current?.getBoundingClientRect() ?? new DOMRect(stageW / 2, 200, 120, 180);
      return {
        garment: g,
        size: selectedSizes[g.id] ?? g.defaultSize,
        qty: 1,
        sourceRect: el?.getBoundingClientRect() ?? fallbackRect,
        sourceSection: 'looks',
        onPhaseChange: (phase) => {
          setPiecePhases((prev) => ({ ...prev, [g.id]: phase }));
          if (phase === 'adding') setKitPhase('adding');
          if (phase === 'added') setKitPhase('added');
          if (phase === 'idle') setKitPhase('idle');
        },
      };
    });
    onRequestKit(reqs);
  };

  const slots = [
    { idx: prevIdx, role: 'prev' as const, h: sideH, cx: centerStageX - sideSpan * 1.02, z: 10 },
    { idx: activeIdx, role: 'front' as const, h: frontH, cx: centerStageX + dragOffsetPx, z: 25 },
    { idx: nextIdx, role: 'next' as const, h: sideH, cx: centerStageX + sideSpan * 0.98, z: 10 },
  ];

  return (
    <section
      id="looks"
      ref={sectionRef}
      aria-label="الإطلالات - عروض تنسيق الملابس"
      className="relative w-full overflow-x-clip"
      style={{
        minHeight: isCompact ? undefined : '100svh',
        height: isCompact ? 'auto' : '100svh',
        backgroundColor: 'var(--bg)',
        paddingBottom: isCompact ? '48px' : undefined,
      }}
      onMouseLeave={() => onCursorMode('none')}
    >
      <div
        className={isCompact ? 'flex flex-col w-full' : 'relative w-full h-full'}
      >
        {/* Model Walking Stage (left side on desktop, full width top on compact) */}
        <div
          ref={stageRef}
          dir="ltr"
          className={isCompact ? 'relative w-full overflow-hidden' : 'absolute left-0 top-0 bottom-0 overflow-hidden'}
          style={{
            width: isCompact ? '100%' : `${stageW}px`,
            height: isCompact ? `${stageH}px` : '100%',
            touchAction: 'pan-y',
          }}
          onPointerDown={(e) => {
            dragRef.current = { down: true, startX: e.clientX, moved: false };
          }}
          onPointerMove={(e) => {
            if (!dragRef.current.down) return;
            const dx = e.clientX - dragRef.current.startX;
            if (Math.abs(dx) > 6) {
              dragRef.current.moved = true;
              setDragOffsetPx(dx * 0.55);
            }
          }}
          onPointerUp={(e) => {
            if (!dragRef.current.down) return;
            const dx = e.clientX - dragRef.current.startX;
            dragRef.current.down = false;
            setDragOffsetPx(0);
            if (Math.abs(dx) > stageW * 0.16) {
              goLook(dx < 0 ? 1 : -1, true);
            }
          }}
          onPointerCancel={() => {
            dragRef.current.down = false;
            setDragOffsetPx(0);
          }}
          onWheel={(e) => {
            if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 22) {
              e.preventDefault();
              goLook(e.deltaX > 0 ? 1 : -1, true);
            }
          }}
          onMouseMove={(e) => {
            if (isCompact) return;
            const t = e.target as HTMLElement;
            if (t.closest('[data-model-role="front"]')) {
              onCursorMode('turn');
            } else if (t.closest('[data-model-role="side"]')) {
              onCursorMode('view');
            } else {
              onCursorMode('drag');
            }
          }}
        >
          {/* Section subtle editorial title at top-left of stage */}
          <div
            dir="rtl"
            className="absolute pointer-events-none z-30 text-right"
            style={{
              right: isCompact ? 'var(--margin)' : 'calc(36 * var(--u))',
              top: isCompact ? 'calc(18 * var(--u))' : 'calc(92 * var(--u))',
            }}
          >
            <h2
              className="font-ruqaa font-bold text-[#12161c] leading-none"
              style={{
                fontSize: isCompact ? 'calc(36 * var(--u))' : 'calc(54 * var(--u))',
              }}
            >
              الإطلالات
            </h2>
            <div className="loamy-cap text-[#12161c]/70 mt-1 tabular-nums">
              {String(activeIdx + 1).padStart(2, '0')} / {String(LOOKS.length).padStart(2, '0')} · {activeLook.title}
            </div>
          </div>

          {/* Three Models positioned strictly by body centre */}
          {slots.map(({ idx, role, h, cx, z }) => {
            const look = LOOKS[idx];
            const showBack = role === 'front' && frontBack;
            const pos = getModelAnchorStyle(look, showBack, h, cx, floorBottom);
            const isFront = role === 'front';

            return (
              <React.Fragment key={`${role}-${look.id}`}>
                {/* Soft oval ground shadow under feet (no floor line) */}
                <div
                  aria-hidden="true"
                  className="absolute pointer-events-none rounded-full"
                  style={{
                    left: `${cx - pos.width * 0.28}px`,
                    bottom: `${floorBottom - 6 * u}px`,
                    width: `${pos.width * 0.56}px`,
                    height: `${Math.max(10, (isFront ? 18 : 11) * u)}px`,
                    background:
                      'radial-gradient(ellipse at center, rgba(40,28,24,0.22) 0%, rgba(40,28,24,0) 72%)',
                    zIndex: z - 1,
                    transition: dragOffsetPx !== 0 || reducedMotion
                      ? 'none'
                      : 'all 0.8s cubic-bezier(0.36, 0, 0.1, 1)',
                  }}
                />
                <button
                  type="button"
                  data-model-role={isFront ? 'front' : 'side'}
                  onClick={() => {
                    if (dragRef.current.moved) return;
                    if (isFront) flipFrontModel();
                    else goLook(role === 'prev' ? -1 : 1, true);
                  }}
                  aria-label={
                    isFront
                      ? `اقلب ${look.title}`
                      : `اعرض ${look.title}`
                  }
                  className="absolute p-0 m-0 border-0 bg-transparent cursor-pointer"
                  style={{
                    left: `${pos.left}px`,
                    bottom: `${pos.bottom}px`,
                    width: `${pos.width}px`,
                    height: `${pos.height}px`,
                    opacity: isFront ? 1 : 0.72,
                    filter: isFront
                      ? flipBlur
                        ? `blur(${Math.max(3, 5 * u)}px)`
                        : 'blur(0px)'
                      : `blur(${Math.max(0.8, 1.4 * u)}px)`,
                    zIndex: z,
                    transition:
                      dragOffsetPx !== 0 || reducedMotion
                        ? 'filter 0.14s ease, opacity 0.25s ease'
                        : 'left 0.8s cubic-bezier(0.36, 0, 0.1, 1), width 0.8s cubic-bezier(0.36, 0, 0.1, 1), height 0.8s cubic-bezier(0.36, 0, 0.1, 1), opacity 0.55s ease, filter 0.22s ease',
                  }}
                >
                  <CanvasSprite
                    spriteKey={showBack ? `m-back-${look.id}` : `m-front-${look.id}`}
                    ariaLabel={look.alt}
                    className="w-full h-full object-contain pointer-events-none"
                  />
                </button>
              </React.Fragment>
            );
          })}

          {/* Minimal dot pagination on bottom of stage */}
          <div
            className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2 z-30"
            aria-label="اختيار الإطلالة"
          >
            {LOOKS.map((l, i) => (
              <button
                key={l.id}
                type="button"
                aria-label={l.title}
                aria-current={i === activeIdx ? 'true' : undefined}
                onClick={() => {
                  lastManualRef.current = Date.now();
                  setFrontBack(false);
                  setActiveIdx(i);
                }}
                className="p-0 border-0 cursor-pointer transition-all duration-250"
                style={{
                  width: i === activeIdx ? 22 : 8,
                  height: 3,
                  backgroundColor: i === activeIdx ? '#b3121d' : 'rgba(18,22,28,0.35)',
                }}
              />
            ))}
          </div>
        </div>

        {/* Right Panel: Outfit caption, columns, hanging second rail, bundle button */}
        <div
          dir="rtl"
          className={
            isCompact
              ? 'relative w-full z-30'
              : 'absolute z-30 flex flex-col justify-between text-right'
          }
          style={
            isCompact
              ? {
                  paddingInline: vw < 351 ? '8px' : 'var(--margin)',
                  marginTop: '12px',
                }
              : {
                  right: 'var(--margin)',
                  top: 'calc(108 * var(--u))',
                  bottom: 'calc(40 * var(--u))',
                  width: 'calc(550 * var(--u))',
                }
          }
          onMouseEnter={() => {
            setHoverPanel(true);
            onCursorMode('none');
          }}
          onMouseLeave={() => setHoverPanel(false)}
        >
          {/* 1. Caption */}
          <div>
            <div className="loamy-cap text-[#12161c] flex items-center justify-between gap-2">
              <span>في هذه الإطلالة</span>
              <span className="text-[#12161c]/75">{activeLook.caption}</span>
            </div>
            <div
              style={{
                borderTop: '1px solid var(--line)',
                marginTop: 'calc(12 * var(--u))',
                marginBottom: 'calc(14 * var(--u))',
              }}
            />

            {/* 2. Per-piece columns */}
            <div
              className="grid items-stretch"
              style={{
                gridTemplateColumns: `repeat(${outfitGarments.length}, minmax(0, 1fr))`,
                gap: isCompact ? (vw < 351 ? '6px' : '10px') : 'calc(20 * var(--u))',
              }}
            >
              {outfitGarments.map((g) => {
                const isHov = hoveredPieceId === g.id;
                const phase = piecePhases[g.id] ?? 'idle';
                const sz = selectedSizes[g.id] ?? g.defaultSize;
                return (
                  <div
                    key={g.id}
                    className="flex flex-col justify-between min-w-0"
                    onMouseEnter={() => setHoveredPieceId(g.id)}
                    onMouseLeave={() => setHoveredPieceId(null)}
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => onInspectGarment(g.id)}
                        className="font-ruqaa font-bold text-right p-0 border-0 bg-transparent cursor-pointer transition-colors block leading-snug"
                        style={{
                          fontSize: isCompact ? 'max(17px, calc(19 * var(--u)))' : 'calc(23 * var(--u))',
                          color: isHov ? '#b3121d' : '#12161c',
                        }}
                      >
                        {g.name}
                      </button>
                      <p
                        className="text-[#12161c]/80 mt-1 mb-2"
                        style={{
                          fontSize: isCompact ? '11px' : 'max(11.5px, calc(12.2 * var(--u)))',
                          lineHeight: 1.45,
                        }}
                      >
                        {g.shortText}
                      </p>
                      <div
                        className="font-bold text-[#12161c] tabular-nums mb-2"
                        style={{ fontSize: isCompact ? '13.5px' : 'calc(16.5 * var(--u))' }}
                      >
                        {formatEGP(g.price)}
                      </div>
                    </div>

                    <div>
                      <div className="flex flex-wrap gap-1 mb-2">
                        {g.sizes.map((s) => {
                          const act = sz === s;
                          return (
                            <button
                              key={s}
                              type="button"
                              aria-pressed={act}
                              onClick={() => onSelectSize(g.id, s)}
                              className={`loamy-size ${act ? 'is-selected' : ''}`}
                              style={{
                                minWidth: isCompact ? 24 : 'max(28px, calc(31 * var(--u)))',
                                height: isCompact ? 26 : 'max(26px, calc(28 * var(--u)))',
                                paddingInline: 3,
                                fontSize: 11,
                              }}
                            >
                              {s}
                            </button>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddSingle(g)}
                        disabled={busyGarmentIds.has(g.id)}
                        className={`loamy-btn w-full ${
                          phase === 'adding' ? 'is-adding' : phase === 'added' ? 'is-added' : ''
                        }`}
                        style={{ height: isCompact ? 36 : 'max(34px, calc(40 * var(--u)))' }}
                      >
                        {phase === 'adding'
                          ? 'جاري...'
                          : phase === 'added'
                            ? 'تم ✓'
                            : 'أضف'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. Second hanging rail aligned with the columns */}
          <div
            className="relative w-full"
            style={{
              height: isCompact ? `${210 * u}px` : 'calc(240 * var(--u))',
              marginTop: isCompact ? '18px' : 'calc(18 * var(--u))',
              marginBottom: isCompact ? '14px' : 'calc(14 * var(--u))',
            }}
          >
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-3 loamy-rail-bar-panel"
              style={{ height: Math.max(2, 3 * u) }}
            />
            <div
              className="grid h-full pt-3"
              style={{
                gridTemplateColumns: `repeat(${outfitGarments.length}, minmax(0, 1fr))`,
                gap: isCompact ? (vw < 351 ? '6px' : '10px') : 'calc(20 * var(--u))',
              }}
            >
              {outfitGarments.map((g, idx) => {
                const isHov = hoveredPieceId === g.id;
                return (
                  <div
                    key={g.id}
                    className="flex justify-center items-start h-full"
                    style={{
                      transform: railEntering ? 'translateY(-36px)' : 'translateY(0)',
                      opacity: railEntering ? 0 : 1,
                      transition: reducedMotion
                        ? 'none'
                        : `transform 0.5s cubic-bezier(0.34, 0.08, 0.22, 1) ${220 + idx * 90}ms, opacity 0.35s ease ${180 + idx * 70}ms`,
                    }}
                  >
                    <button
                      type="button"
                      ref={(el) => {
                        railGarmentRefs.current[g.id] = el;
                      }}
                      onClick={() => handleAddSingle(g)}
                      onMouseEnter={() => {
                        setHoveredPieceId(g.id);
                        if (!isCompact) onCursorMode('add');
                      }}
                      onMouseLeave={() => {
                        setHoveredPieceId(null);
                        if (!isCompact) onCursorMode('none');
                      }}
                      aria-label={`أضف ${g.name} إلى الحقيبة`}
                      className="h-[92%] w-full max-w-[140px] p-0 m-0 border-0 bg-transparent cursor-pointer"
                      style={{
                        transformOrigin: '50% 0%',
                        transform: isHov && !reducedMotion ? 'rotate(-5deg)' : 'rotate(0deg)',
                        transition: 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
                      }}
                    >
                      <CanvasSprite
                        spriteKey={`g-front-${g.id}`}
                        shadow
                        ariaLabel={g.name}
                        className="w-full h-full object-contain pointer-events-none"
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4. Whole kit bundle CTA with 7% discount in EGP */}
          <button
            type="button"
            onClick={handleAddKit}
            className={`loamy-btn w-full justify-between px-5 ${
              kitPhase === 'adding' ? 'is-adding' : kitPhase === 'added' ? 'is-added' : ''
            }`}
            style={{ height: isCompact ? 48 : 'max(46px, calc(54 * var(--u)))' }}
          >
            <span className="font-ruqaa font-bold" style={{ fontSize: isCompact ? 18 : 'calc(22 * var(--u))' }}>
              {kitPhase === 'adding'
                ? 'جاري إضافة الطقم...'
                : kitPhase === 'added'
                  ? 'أُضيف الطقم للحقيبة ✓'
                  : 'أضف الطقم بالكامل'}
            </span>
            <span className="flex items-center gap-3 tabular-nums" dir="ltr">
              <span className="line-through text-white/60 text-sm">
                {formatEGP(fullSum)}
              </span>
              <span className="font-bold text-base">
                {formatEGP(bundlePrice)}
              </span>
            </span>
          </button>
        </div>
      </div>
    </section>
  );
};
