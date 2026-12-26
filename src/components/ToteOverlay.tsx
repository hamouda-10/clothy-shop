import React, { useEffect, useRef, useState } from 'react';
import { TOTE_BOXES } from '../data/catalog';
import type { LoamyMetrics } from '../lib/viewport';
import { CanvasSprite } from './CanvasSprite';
import type { AddToToteRequest } from './TheShed';

interface ToteOverlayProps {
  metrics: LoamyMetrics;
  activeBatch: AddToToteRequest[] | null;
  counterRef: React.RefObject<HTMLSpanElement | null>;
  onItemLanded: (req: AddToToteRequest) => void;
  onBatchComplete: () => void;
}

const TOTE_ASPECT =
  (TOTE_BOXES.tote[2] - TOTE_BOXES.tote[0]) /
  (TOTE_BOXES.tote[3] - TOTE_BOXES.tote[1]);

interface FlyingItemState {
  id: number;
  garmentId: number;
  phase: 'arc' | 'hover' | 'drop' | 'done';
  fromX: number;
  fromY: number;
  fromW: number;
  fromH: number;
}

export const ToteOverlay: React.FC<ToteOverlayProps> = ({
  metrics,
  activeBatch,
  counterRef,
  onItemLanded,
  onBatchComplete,
}) => {
  const { vw, vh, u, isCompact, reducedMotion } = metrics;

  const [toteState, setToteState] = useState<'hidden' | 'rise' | 'idle' | 'squash' | 'fly'>('hidden');
  const [flyTarget, setFlyTarget] = useState<{ x: number; y: number } | null>(null);
  const [flyingItem, setFlyingItem] = useState<FlyingItemState | null>(null);
  const [bunchId, setBunchId] = useState<number | null>(null);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  };

  useEffect(() => {
    if (!activeBatch || activeBatch.length === 0) return;
    clearTimers();

    const firstSection = activeBatch[0].sourceSection;

    if (reducedMotion) {
      activeBatch.forEach((req) => {
        req.onPhaseChange?.('added');
        onItemLanded(req);
      });
      schedule(() => {
        activeBatch.forEach((req) => req.onPhaseChange?.('idle'));
        onBatchComplete();
      }, 300);
      return;
    }

    // Target tote placement based on section
    const toteH = isCompact
      ? 250 * u
      : firstSection === 'looks'
        ? 300 * u
        : 348 * u;
    const toteW = toteH * TOTE_ASPECT;
    const toteCenterX = isCompact
      ? vw * 0.5
      : firstSection === 'looks'
        ? (vw - 635 * u) * 0.775
        : vw * 0.545;
    const toteBottomY = isCompact
      ? vh - 26 * u
      : firstSection === 'looks'
        ? vh - 54 * u
        : vh - 46 * u;

    setBunchId(null);
    setFlyingItem(null);
    setFlyTarget(null);

    // 1. Button -> ADDING
    activeBatch.forEach((req) => req.onPhaseChange?.('adding'));

    // 2. At .12s tote rises from below floor
    schedule(() => setToteState('rise'), 120);
    schedule(() => setToteState('idle'), 740);

    // 3. Stagger each garment (.5s apart)
    activeBatch.forEach((req, idx) => {
      const startOffset = 380 + idx * 500;
      const r = req.sourceRect;

      schedule(() => {
        setFlyingItem({
          id: Date.now() + idx,
          garmentId: req.garment.id,
          phase: 'arc',
          fromX: r.left + r.width / 2,
          fromY: r.top + r.height / 2,
          fromW: Math.max(80, r.width),
          fromH: Math.max(100, r.height),
        });
      }, startOffset);

      // Hang above rim for .26s
      schedule(() => {
        setFlyingItem((cur) => (cur ? { ...cur, phase: 'hover' } : null));
      }, startOffset + 560);

      // Drop in over .4s
      schedule(() => {
        setFlyingItem((cur) => (cur ? { ...cur, phase: 'drop' } : null));
      }, startOffset + 820);

      // Last third: folded bunch peeks over rim + tote squashes 1.2%
      schedule(() => {
        setBunchId(req.garment.id);
        setToteState('squash');
        setFlyingItem((cur) => (cur ? { ...cur, phase: 'done' } : null));
        onItemLanded(req);
        req.onPhaseChange?.('added');
      }, startOffset + 1140);

      schedule(() => setToteState('idle'), startOffset + 1320);
    });

    const totalEnd = 380 + (activeBatch.length - 1) * 500 + 1140;

    // 6. After 1.05s, tote flies into navbar counter
    schedule(() => {
      const counterRect = counterRef.current?.getBoundingClientRect();
      if (counterRect) {
        setFlyTarget({
          x: counterRect.left + counterRect.width / 2 - toteCenterX,
          y: counterRect.top + counterRect.height / 2 - (toteBottomY - toteH / 2),
        });
      } else {
        setFlyTarget({ x: -vw * 0.38, y: -vh * 0.78 });
      }
      setToteState('fly');
    }, totalEnd + 820);

    // 7. Reset
    schedule(() => {
      setToteState('hidden');
      setFlyingItem(null);
      setBunchId(null);
      setFlyTarget(null);
      activeBatch.forEach((req) => req.onPhaseChange?.('idle'));
      onBatchComplete();
    }, totalEnd + 1280);

    return clearTimers;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBatch]);

  if (toteState === 'hidden' && !flyingItem) return null;

  const firstSection = activeBatch?.[0]?.sourceSection ?? 'shed';
  const toteH = isCompact
    ? 250 * u
    : firstSection === 'looks'
      ? 300 * u
      : 348 * u;
  const toteW = toteH * TOTE_ASPECT;
  const toteCenterX = isCompact
    ? vw * 0.5
    : firstSection === 'looks'
      ? (vw - 635 * u) * 0.775
      : vw * 0.545;
  const toteBottomY = isCompact
    ? vh - 26 * u
    : firstSection === 'looks'
      ? vh - 54 * u
      : vh - 46 * u;
  const rimY = toteBottomY - toteH * (1 - 0.392);

  let toteTransform = `translate3d(0, ${toteH + 140}px, 0) rotate(-13deg)`;
  let toteOpacity = 1;
  let toteTransition = 'none';

  if (toteState === 'rise') {
    toteTransform = 'translate3d(0, 0, 0) rotate(0deg)';
    toteTransition = 'transform 0.62s cubic-bezier(0.32, 0.06, 0.3, 1.09)';
  } else if (toteState === 'idle') {
    toteTransform = 'translate3d(0, 0, 0) rotate(0deg) scale(1, 1)';
    toteTransition = 'transform 0.18s ease-out';
  } else if (toteState === 'squash') {
    toteTransform = 'translate3d(0, 0, 0) rotate(0deg) scale(1.012, 0.988)';
    toteTransition = 'transform 0.14s cubic-bezier(0.34, 1.56, 0.64, 1)';
  } else if (toteState === 'fly' && flyTarget) {
    toteTransform = `translate3d(${flyTarget.x}px, ${flyTarget.y}px, 0) scale(0.12)`;
    toteOpacity = 0;
    toteTransition = 'transform 0.42s cubic-bezier(0.45, 0, 0.85, 0.35), opacity 0.42s ease';
  }

  return (
    <div
      dir="ltr"
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[850] overflow-hidden"
    >
      {/* Tote container */}
      <div
        className="absolute"
        style={{
          left: `${toteCenterX - toteW / 2}px`,
          top: `${toteBottomY - toteH}px`,
          width: `${toteW}px`,
          height: `${toteH}px`,
          transform: toteTransform,
          transformOrigin: '50% 85%',
          opacity: toteOpacity,
          transition: toteTransition,
          willChange: 'transform, opacity',
        }}
      >
        {/* Back wall + handles of tote */}
        <div className="absolute inset-0 z-10">
          <CanvasSprite
            spriteKey="tote-full"
            className="w-full h-full object-contain"
          />
        </div>

        {/* Folded bunch resting inside, peeking above the rim (bottom at 53.5% of height) */}
        {bunchId !== null && (
          <div
            className="absolute left-1/2 -translate-x-1/2 z-20"
            style={{
              width: '74%',
              bottom: `${(1 - 0.535) * 100}%`,
              transition: 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <CanvasSprite
              spriteKey={`bunch-${bunchId}`}
              className="w-full h-auto object-contain"
            />
          </div>
        )}

        {/* Front cut wall of tote so clothes visually sit INSIDE the bag */}
        <div className="absolute inset-0 z-30">
          <CanvasSprite
            spriteKey="tote-front"
            className="w-full h-full object-contain"
          />
          {/* Live Arabic Ruq'ah wordmark on front canvas wall */}
          <div
            className="font-ruqaa font-bold absolute inset-x-0 text-center leading-none select-none"
            style={{
              top: '61%',
              fontSize: `${toteW * 0.28}px`,
              color: 'rgba(18, 22, 28, 0.93)',
            }}
          >
            لومي
          </div>
        </div>
      </div>

      {/* Flying clipped garment moving along arc into tote opening */}
      {flyingItem && flyingItem.phase !== 'done' && (() => {
        const targetW = toteW * 0.84;
        const scaleRatio = targetW / flyingItem.fromW;
        let x = flyingItem.fromX - flyingItem.fromW / 2;
        let y = flyingItem.fromY - flyingItem.fromH / 2;
        let scale = 1;
        let rot = 0;
        let trans = 'none';
        let op = 1;

        if (flyingItem.phase === 'arc') {
          x = toteCenterX - flyingItem.fromW / 2;
          y = rimY - flyingItem.fromH * scaleRatio * 0.92 - 22 * u;
          scale = scaleRatio;
          rot = 14;
          trans = 'transform 0.56s cubic-bezier(0.32, 0.06, 0.24, 1)';
        } else if (flyingItem.phase === 'hover') {
          x = toteCenterX - flyingItem.fromW / 2;
          y = rimY - flyingItem.fromH * scaleRatio * 0.82;
          scale = scaleRatio;
          rot = 0;
          trans = 'transform 0.26s ease-out';
        } else if (flyingItem.phase === 'drop') {
          x = toteCenterX - flyingItem.fromW / 2;
          y = rimY + 28 * u - flyingItem.fromH * scaleRatio * 0.2;
          scale = scaleRatio * 0.72;
          rot = -3;
          op = 0.0;
          trans = 'transform 0.4s cubic-bezier(0.5, 0, 0.9, 0.4), opacity 0.24s ease 0.16s';
        }

        return (
          <div
            key={flyingItem.id}
            className="absolute left-0 top-0"
            style={{
              width: `${flyingItem.fromW}px`,
              height: `${flyingItem.fromH}px`,
              transform: `translate3d(${x}px, ${y}px, 0) scale(${scale}) rotate(${rot}deg)`,
              transformOrigin: '50% 50%',
              opacity: op,
              transition: trans,
              zIndex: flyingItem.phase === 'drop' ? 840 : 860,
            }}
          >
            <CanvasSprite
              spriteKey={`g-front-clip-${flyingItem.garmentId}`}
              className="w-full h-full object-contain"
            />
          </div>
        );
      })()}
    </div>
  );
};
