import { useEffect } from 'react';
import { motion } from 'motion/react';
import type { BrandLoaderProps } from './types';

export function RootLabsLoader({ onDone, reducedMotion, isRepeat = false }: BrandLoaderProps) {
  useEffect(() => {
    const ms = reducedMotion ? 400 : isRepeat ? 600 : 2200;
    const t = setTimeout(onDone, ms);
    return () => clearTimeout(t);
  }, [onDone, reducedMotion, isRepeat]);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Root Labs loading animation. Tap to skip."
      onClick={onDone}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onDone()}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center text-[#eef6f0] cursor-pointer select-none"
      style={{ background: 'linear-gradient(160deg, #1e5b3a 0%, #0f2a1b 100%)' }}
    >
      {!reducedMotion && (
        <svg width="220" height="150" viewBox="0 0 220 150" aria-hidden="true" className="mb-4">
          <motion.path
            d="M110 8 V86 M110 38 L70 76 M110 52 L150 92 M110 86 L86 128 M110 86 L134 128"
            stroke="#6fd67f"
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.0, ease: [0.2, 0.8, 0.2, 1] }}
          />
          <motion.circle
            cx="110"
            cy="24"
            r="10"
            fill="#2fb34a"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.7, type: 'spring', stiffness: 260, damping: 20 }}
          />
        </svg>
      )}
      <motion.div
        initial={{ opacity: 0, y: reducedMotion ? 0 : 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: reducedMotion ? 0 : isRepeat ? 0.1 : 0.8 }}
        className="text-4xl sm:text-5xl font-extrabold tracking-tight"
      >
        Root Labs
      </motion.div>
      <p className="mt-3 text-xs text-[#b0c4b6]">Tap to continue</p>
    </div>
  );
}
