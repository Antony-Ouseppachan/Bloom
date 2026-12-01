import { useEffect, useState } from 'react';
import { useReducedMotion } from 'motion/react';

export function CustomCursor() {
  const prefersReduced = useReducedMotion();
  const [pos, setPos] = useState<{ x: number; y: number; active: boolean } | null>(null);

  useEffect(() => {
    if (prefersReduced || typeof window.matchMedia !== 'function') return;
    if (!window.matchMedia('(pointer: fine)').matches) return;
    if (
      typeof navigator !== 'undefined' &&
      navigator.hardwareConcurrency &&
      navigator.hardwareConcurrency <= 4
    ) {
      return;
    }

    let raf = 0;
    const onMove = (e: PointerEvent) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const target = e.target as HTMLElement | null;
        const isInput = Boolean(target?.closest('input, textarea, select'));
        if (isInput) {
          setPos(null);
          return;
        }
        const isInteractive = Boolean(target?.closest('a, button, [role="button"]'));
        setPos({ x: e.clientX, y: e.clientY, active: isInteractive });
      });
    };

    const onLeave = () => setPos(null);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [prefersReduced]);

  if (!pos) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 pointer-events-none z-50 rounded-full transition-transform duration-150"
      style={{
        width: pos.active ? 28 : 12,
        height: pos.active ? 28 : 12,
        backgroundColor: 'rgba(47, 179, 74, 0.25)',
        border: '1.5px solid var(--green)',
        transform: `translate3d(${pos.x - (pos.active ? 14 : 6)}px, ${pos.y - (pos.active ? 14 : 6)}px, 0)`
      }}
    />
  );
}
