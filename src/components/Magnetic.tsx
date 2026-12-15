import { useEffect, useRef } from 'react';
import type { PointerEvent, ReactNode } from 'react';

interface MagneticProps {
  children: ReactNode;
  strength?: number;
  maxOffset?: number;
  className?: string;
}

export function Magnetic({
  children,
  strength = 0.32,
  maxOffset = 14,
  className = '',
}: MagneticProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const currentRef = useRef({ x: 0, y: 0 });
  const targetRef = useRef({ x: 0, y: 0 });
  const rafRef = useRef<number | null>(null);
  const reducedMotionRef = useRef(false);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = media.matches;

    const handleChange = (event: MediaQueryListEvent) => {
      reducedMotionRef.current = event.matches;
      if (event.matches && containerRef.current) {
        currentRef.current = { x: 0, y: 0 };
        targetRef.current = { x: 0, y: 0 };
        containerRef.current.style.transform = 'translate3d(0px, 0px, 0)';
      }
    };

    media.addEventListener('change', handleChange);
    return () => {
      media.removeEventListener('change', handleChange);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const startLoop = () => {
    if (rafRef.current !== null) return;

    const step = () => {
      const el = containerRef.current;
      if (!el) {
        rafRef.current = null;
        return;
      }

      const cur = currentRef.current;
      const tgt = targetRef.current;
      const dx = tgt.x - cur.x;
      const dy = tgt.y - cur.y;

      if (Math.abs(dx) < 0.05 && Math.abs(dy) < 0.05) {
        cur.x = tgt.x;
        cur.y = tgt.y;
        el.style.transform = `translate3d(${cur.x.toFixed(2)}px, ${cur.y.toFixed(2)}px, 0)`;
        rafRef.current = null;
        return;
      }

      cur.x += dx * 0.18;
      cur.y += dy * 0.18;
      el.style.transform = `translate3d(${cur.x.toFixed(2)}px, ${cur.y.toFixed(2)}px, 0)`;
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || reducedMotionRef.current) return;
    const el = containerRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const originCenterX = rect.left + rect.width / 2 - currentRef.current.x;
    const originCenterY = rect.top + rect.height / 2 - currentRef.current.y;
    const relX = e.clientX - originCenterX;
    const relY = e.clientY - originCenterY;

    const clampedX = Math.max(-maxOffset, Math.min(maxOffset, relX * strength));
    const clampedY = Math.max(-maxOffset, Math.min(maxOffset, relY * strength));

    targetRef.current = { x: clampedX, y: clampedY };
    startLoop();
  };

  const handlePointerLeave = () => {
    targetRef.current = { x: 0, y: 0 };
    startLoop();
  };

  return (
    <div
      ref={containerRef}
      data-magnetic="true"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`inline-flex will-change-transform ${className}`}
    >
      {children}
    </div>
  );
}
