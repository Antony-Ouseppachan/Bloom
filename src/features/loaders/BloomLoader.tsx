import { useEffect } from 'react';
import { motion } from 'motion/react';
import { computeStreak } from '@/domain/streak/streakEngine';
import { useActiveJourney } from '@/store/useJourneyStore';
import { PlantIllustration } from '@/ui/PlantIllustration';
import type { BrandLoaderProps } from './types';

export function BloomLoader({ onDone, reducedMotion, isRepeat = false }: BrandLoaderProps) {
  const active = useActiveJourney();
  const stats = computeStreak(active.profile?.startDate, active.log);

  useEffect(() => {
    const ms = reducedMotion ? 400 : isRepeat ? 600 : 1800;
    const t = setTimeout(onDone, ms);
    return () => clearTimeout(t);
  }, [onDone, reducedMotion, isRepeat]);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Your bloom loading animation. Tap to skip."
      onClick={onDone}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onDone()}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center text-[#eef6f0] bg-[#0f2a1b] cursor-pointer select-none"
    >
      <motion.div
        initial={{ scale: reducedMotion ? 1 : 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.45 }}
      >
        <PlantIllustration stage={stats.stage} paused={stats.paused} size={156} />
      </motion.div>
      <div className="mt-4 text-3xl sm:text-4xl font-extrabold tracking-tight">Your bloom</div>
      <p className="mt-2 text-xs text-[#b0c4b6]">Tap to continue</p>
    </div>
  );
}
