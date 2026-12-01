import { useEffect } from 'react';
import { motion } from 'motion/react';
import type { BrandLoaderProps } from './types';

const BLOBS = [
  { x: -44, color: '#ffc531', delay: 0 },
  { x: 0, color: '#6fd67f', delay: 0.12 },
  { x: 44, color: '#ffd966', delay: 0.24 }
] as const;

export function LittleJoysLoader({ onDone, reducedMotion, isRepeat = false }: BrandLoaderProps) {
  useEffect(() => {
    const ms = reducedMotion ? 400 : isRepeat ? 600 : 2200;
    const t = setTimeout(onDone, ms);
    return () => clearTimeout(t);
  }, [onDone, reducedMotion, isRepeat]);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Little Joys loading animation. Tap to skip."
      onClick={onDone}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onDone()}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center text-[#23282f] cursor-pointer select-none"
      style={{ background: 'linear-gradient(160deg, #ffc531 0%, #fff3cc 100%)' }}
    >
      {!reducedMotion && (
        <div className="relative h-32 w-48 flex items-center justify-center mb-4">
          {BLOBS.map((b) => (
            <motion.div
              key={b.x}
              initial={{ y: -70, scaleY: 1.2, scaleX: 0.85, opacity: 0 }}
              animate={{ y: 0, scaleY: [0.75, 1.12, 1], scaleX: [1.2, 0.9, 1], opacity: 1 }}
              transition={{
                type: 'spring',
                stiffness: 260,
                damping: 16,
                delay: isRepeat ? 0 : b.delay
              }}
              className="absolute w-12 h-12 rounded-full border-2 border-[#23282f]/15 shadow-md"
              style={{ backgroundColor: b.color, left: `calc(50% + ${b.x}px - 24px)` }}
            />
          ))}
        </div>
      )}
      <motion.div
        initial={{ opacity: 0, scale: reducedMotion ? 1 : 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, delay: reducedMotion ? 0 : isRepeat ? 0.1 : 0.7 }}
        className="text-4xl sm:text-5xl font-extrabold tracking-tight"
      >
        Little Joys
      </motion.div>
      <p className="mt-3 text-xs text-[#4a4f57] font-semibold">Tap to continue</p>
    </div>
  );
}
