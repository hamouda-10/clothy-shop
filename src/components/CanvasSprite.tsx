import React, { useEffect, useRef, useState } from 'react';
import { getSprite, subscribeSprite } from '../lib/spriteLoader';

interface CanvasSpriteProps {
  spriteKey: string;
  className?: string;
  style?: React.CSSProperties;
  /** Draw baked soft garment shadow rgba(40,28,24,.26), blur 11u, offset (3u,7u) */
  shadow?: boolean;
  /** Optional alt label for canvas accessibility */
  ariaLabel?: string;
  /** Extra padding ratio when drawing baked shadow so it never clips */
  shadowPadRatio?: number;
}

export const CanvasSprite: React.FC<CanvasSpriteProps> = ({
  spriteKey,
  className,
  style,
  shadow = false,
  ariaLabel,
  shadowPadRatio = 0.08,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    return subscribeSprite((k) => {
      if (k === spriteKey) setTick((t) => t + 1);
    });
  }, [spriteKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const bmp = getSprite(spriteKey);
    if (!bmp) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bw = bmp.width;
    const bh = bmp.height;

    if (shadow) {
      const padX = Math.max(12, Math.round(bw * shadowPadRatio));
      const padY = Math.max(14, Math.round(bh * shadowPadRatio));
      canvas.width = bw + padX * 2;
      canvas.height = bh + padY * 2;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.shadowColor = 'rgba(40, 28, 24, 0.26)';
      ctx.shadowBlur = Math.max(8, Math.round(bw * 0.032));
      ctx.shadowOffsetX = Math.max(2, Math.round(bw * 0.008));
      ctx.shadowOffsetY = Math.max(5, Math.round(bh * 0.015));
      ctx.drawImage(bmp, padX, padY, bw, bh);
      ctx.restore();
    } else {
      canvas.width = bw;
      canvas.height = bh;
      ctx.clearRect(0, 0, bw, bh);
      ctx.drawImage(bmp, 0, 0, bw, bh);
    }
  }, [spriteKey, shadow, shadowPadRatio, tick]);

  const hasBmp = Boolean(getSprite(spriteKey));

  return (
    <canvas
      ref={canvasRef}
      aria-label={ariaLabel}
      role={ariaLabel ? 'img' : undefined}
      className={className}
      style={{
        display: 'block',
        opacity: hasBmp ? 1 : 0,
        transition: 'opacity 0.28s ease',
        ...style,
      }}
    />
  );
};
