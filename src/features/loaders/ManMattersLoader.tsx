import { useEffect } from 'react';
import { motion } from 'motion/react';
import type { BrandLoaderProps } from './types';

const STRANDS = Array.from({ length: 28 }, (_, i) => ({
  x: 16 + i * 10,
  h: 55 + ((i * 19) % 70),
  delay: (i % 7) * 0.06
}));

export function ManMattersLoader({ onDone, reducedMotion, isRepeat = false }: BrandLoaderProps) {
  useEffect(() => {
    const ms = reducedMotion ? 400 : isRepeat ? 600 : 2200;
    const t = setTimeout(onDone, ms);
    return () => clearTimeout(t);
  }, [onDone, reducedMotion, isRepeat]);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Man Matters loading animation. Tap to skip."
      onClick={onDone}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onDone()}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center text-[#eef6f0] cursor-pointer select-none"
      style={{ background: 'linear-gradient(160deg, #1f3a5f 0%, #0f2a1b 100%)' }}
    >
      {!reducedMotion && (
        <svg width="300" height="150" viewBox="0 0 300 150" aria-hidden="true" className="mb-4">
          {STRANDS.map((s) => (
            <motion.line
              key={s.x}
              x1={s.x}
              y1="140"
              x2={s.x}
              y2={140 - s.h}
              stroke="#6fd67f"
              strokeWidth="3"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0.2 }}
              animate={{ pathLength: 1, opacity: 0.9 }}
              transition={{
                duration: 0.9,
                delay: isRepeat ? 0 : s.delay,
                ease: [0.2, 0.8, 0.2, 1]
              }}
            />
          ))}
        </svg>
      )}
      <motion.div
        initial={{ opacity: 0, y: reducedMotion ? 0 : 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: reducedMotion ? 0 : isRepeat ? 0.1 : 0.9 }}
        className="text-4xl sm:text-5xl font-extrabold tracking-tight"
      >
        Man Matters
      </motion.div>
      <p className="mt-3 text-xs text-[#b0c4b6]">Tap to continue</p>
    </div>
  );
}
