import { useEffect } from 'react';
import { motion } from 'motion/react';
import type { BrandLoaderProps } from './types';

const TILES = ['Pick a goal', 'Show up', 'See the change'] as const;

export function HowLoader({ onDone, reducedMotion, isRepeat = false }: BrandLoaderProps) {
  useEffect(() => {
    const ms = reducedMotion ? 400 : isRepeat ? 600 : 1800;
    const t = setTimeout(onDone, ms);
    return () => clearTimeout(t);
  }, [onDone, reducedMotion, isRepeat]);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="How Bloom works loading animation. Tap to skip."
      onClick={onDone}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onDone()}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center text-[#eef6f0] bg-[#0f2a1b] cursor-pointer select-none px-4"
    >
      {!reducedMotion && (
        <div className="flex flex-wrap justify-center gap-3 mb-5">
          {TILES.map((t, i) => (
            <motion.div
              key={t}
              initial={{ scale: 0.7, opacity: 0, rotate: -6 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{
                delay: isRepeat ? 0 : i * 0.14,
                type: 'spring',
                stiffness: 260,
                damping: 22
              }}
              className="px-4 py-2.5 rounded-[14px] bg-[#1e8a37] border border-[#6fd67f]/50 font-bold text-sm"
            >
              {t}
            </motion.div>
          ))}
        </div>
      )}
      <div className="text-3xl sm:text-4xl font-extrabold tracking-tight">How Bloom works</div>
      <p className="mt-2 text-xs text-[#b0c4b6]">Tap to continue</p>
    </div>
  );
}
