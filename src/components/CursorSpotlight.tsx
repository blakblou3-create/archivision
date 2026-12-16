import { useEffect, useRef, useState } from 'react';

const SPOTLIGHT_SIZE = 480;
const HALF_SIZE = SPOTLIGHT_SIZE / 2;

export function CursorSpotlight() {
  const glowRef = useRef<HTMLDivElement>(null);
  const currentRef = useRef({ x: -1000, y: -1000 });
  const targetRef = useRef({ x: -1000, y: -1000 });
  const scaleRef = useRef(1);
  const targetScaleRef = useRef(1);
  const hasMovedRef = useRef(false);
  const rafRef = useRef<number | null>(null);

  const [visible, setVisible] = useState(false);
  const [magneticActive, setMagneticActive] = useState(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reducedMotion.matches) {
      return;
    }

    const applyTransform = () => {
      const el = glowRef.current;
      if (!el) return;
      const cur = currentRef.current;
      el.style.transform = `translate3d(${(cur.x - HALF_SIZE).toFixed(1)}px, ${(cur.y - HALF_SIZE).toFixed(1)}px, 0) scale(${scaleRef.current.toFixed(3)})`;
    };

    const stopLoop = () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };

    const startLoop = () => {
      if (rafRef.current !== null) return;

      const animate = () => {
        const cur = currentRef.current;
        const tgt = targetRef.current;
        const dx = tgt.x - cur.x;
        const dy = tgt.y - cur.y;
        const ds = targetScaleRef.current - scaleRef.current;

        if (
          Math.abs(dx) < 0.15 &&
          Math.abs(dy) < 0.15 &&
          Math.abs(ds) < 0.002
        ) {
          cur.x = tgt.x;
          cur.y = tgt.y;
          scaleRef.current = targetScaleRef.current;
          applyTransform();
          rafRef.current = null;
          return;
        }

        cur.x += dx * 0.2;
        cur.y += dy * 0.2;
        scaleRef.current += ds * 0.16;
        applyTransform();
        rafRef.current = requestAnimationFrame(animate);
      };

      rafRef.current = requestAnimationFrame(animate);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        setVisible(false);
        setMagneticActive(false);
        return;
      }

      targetRef.current = { x: e.clientX, y: e.clientY };

      const targetEl = e.target instanceof Element ? e.target : null;
      const isMagnetic = Boolean(targetEl?.closest('[data-magnetic="true"]'));
      targetScaleRef.current = isMagnetic ? 0.68 : 1;
      setMagneticActive((prev) => (prev === isMagnetic ? prev : isMagnetic));

      if (!hasMovedRef.current) {
        hasMovedRef.current = true;
        currentRef.current = { x: e.clientX, y: e.clientY };
        scaleRef.current = targetScaleRef.current;
        applyTransform();
      }

      setVisible(true);
      startLoop();
    };

    const handleHide = () => {
      setVisible(false);
      setMagneticActive(false);
      targetScaleRef.current = 1;
    };

    const handleMouseOut = (e: MouseEvent) => {
      if (!e.relatedTarget) {
        handleHide();
      }
    };

    const handleReducedMotionChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        stopLoop();
        handleHide();
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('blur', handleHide);
    document.addEventListener('mouseout', handleMouseOut);
    document.documentElement.addEventListener('mouseleave', handleHide);
    reducedMotion.addEventListener('change', handleReducedMotionChange);

    return () => {
      stopLoop();
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('blur', handleHide);
      document.removeEventListener('mouseout', handleMouseOut);
      document.documentElement.removeEventListener('mouseleave', handleHide);
      reducedMotion.removeEventListener('change', handleReducedMotionChange);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[85] overflow-hidden"
    >
      <div
        ref={glowRef}
        className={`relative w-[480px] h-[480px] rounded-full will-change-transform transition-opacity duration-300 ${
          visible ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(23,23,23,0.14)_0%,rgba(23,23,23,0.065)_36%,rgba(23,23,23,0.02)_60%,transparent_74%)] dark:bg-[radial-gradient(circle,rgba(255,255,255,0.14)_0%,rgba(255,255,255,0.06)_36%,rgba(255,255,255,0.015)_60%,transparent_74%)]" />
        <div
          className={`absolute inset-[130px] rounded-full bg-[radial-gradient(circle,rgba(23,23,23,0.13)_0%,rgba(23,23,23,0.045)_52%,transparent_76%)] dark:bg-[radial-gradient(circle,rgba(255,255,255,0.12)_0%,rgba(255,255,255,0.04)_52%,transparent_76%)] transition-opacity duration-200 ${
            magneticActive ? 'opacity-100' : 'opacity-70'
          }`}
        />
      </div>
    </div>
  );
}
