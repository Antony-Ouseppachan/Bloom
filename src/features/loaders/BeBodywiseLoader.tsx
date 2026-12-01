import { useEffect } from 'react';
import { motion } from 'motion/react';
import type { BrandLoaderProps } from './types';

export function BeBodywiseLoader({ onDone, reducedMotion, isRepeat = false }: BrandLoaderProps) {
  useEffect(() => {
    const ms = reducedMotion ? 400 : isRepeat ? 600 : 2200;
    const t = setTimeout(onDone, ms);
    return () => clearTimeout(t);
  }, [onDone, reducedMotion, isRepeat]);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Be Bodywise loading animation. Tap to skip."
      onClick={onDone}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onDone()}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center text-[#eef6f0] cursor-pointer select-none"
      style={{ background: 'linear-gradient(160deg, #1b4d7a 0%, #0f2a1b 100%)' }}
    >
      {!reducedMotion && (
        <svg width="280" height="140" viewBox="0 0 280 140" aria-hidden="true" className="mb-4">
          <motion.circle
            cx="140"
            cy="36"
            r="16"
            fill="#6fd67f"
            initial={{ scale: 0.5, opacity: 0.4 }}
            animate={{ scale: [0.6, 1.08, 1], opacity: 1 }}
            transition={{ duration: 1.2, ease: 'easeInOut' }}
          />
          <motion.path
            d="M16 96 Q 60 56, 104 96 T 192 96 T 264 96"
            fill="none"
            stroke="#3b8fd9"
            strokeWidth="5"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.1, ease: [0.2, 0.8, 0.2, 1] }}
          />
        </svg>
      )}
      <motion.div
        initial={{ opacity: 0, y: reducedMotion ? 0 : 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: reducedMotion ? 0 : isRepeat ? 0.1 : 0.8 }}
        className="text-4xl sm:text-5xl font-extrabold tracking-tight"
      >
        Be Bodywise
      </motion.div>
      <p className="mt-3 text-xs text-[#d2e4d8]">Tap to continue</p>
    </div>
  );
}
