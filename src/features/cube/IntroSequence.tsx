import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { SPRING_BLOOM } from '@/styles/motion';

export interface IntroSequenceProps {
  isRepeat: boolean;
  onComplete: () => void;
}

const PETALS = [
  { angle: 4, color: '#6fd67f' },
  { angle: 64, color: '#4ec764' },
  { angle: 124, color: '#2fb34a' },
  { angle: 184, color: '#259e3f' },
  { angle: 244, color: '#1e8a37' },
  { angle: 304, color: '#3dc057' }
] as const;

export function IntroSequence({ isRepeat, onComplete }: IntroSequenceProps) {
  const prefersReduced = useReducedMotion();
  const [phase, setPhase] = useState<'seed' | 'unfold' | 'fold'>(isRepeat ? 'fold' : 'seed');

  useEffect(() => {
    if (prefersReduced) {
      const t = setTimeout(onComplete, 400);
      return () => clearTimeout(t);
    }
    if (isRepeat) {
      const t = setTimeout(onComplete, 700);
      return () => clearTimeout(t);
    }

    const t1 = setTimeout(() => setPhase('unfold'), 1100);
    const t2 = setTimeout(() => setPhase('fold'), 2400);
    const t3 = setTimeout(onComplete, 3600);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [isRepeat, prefersReduced, onComplete]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        onComplete();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onComplete]);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Intro animation. Tap or press Space or Escape to skip."
      onClick={onComplete}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onComplete();
        }
      }}
      className="fixed inset-0 z-50 bg-[#0f2a1b] flex flex-col items-center justify-center text-[#eef6f0] cursor-pointer select-none"
    >
      {prefersReduced ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.35 }}
          className="text-center"
        >
          <img src="/brand/logo-mark.svg" alt="Bloom" className="w-20 h-20 mx-auto" />
        </motion.div>
      ) : (
        <div
          className="relative flex items-center justify-center w-48 h-48"
          style={{ perspective: '800px' }}
        >
          {/* Seed glow */}
          <motion.div
            animate={
              phase === 'seed'
                ? { scale: [0.85, 1.25, 1], opacity: [0.6, 1, 0.85] }
                : { scale: 0.4, opacity: 0 }
            }
            transition={{ duration: 1.1, ease: 'easeInOut' }}
            className="absolute w-6 h-6 rounded-full bg-[#6fd67f] shadow-[0_0_32px_#2fb34a]"
          />

          {/* Unfold -> Fold petals */}
          {phase !== 'seed' && (
            <motion.div
              animate={
                phase === 'fold'
                  ? { rotateX: -24, rotateY: 38, scale: 0.92 }
                  : { rotateX: 0, rotateY: 0, scale: 1 }
              }
              transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }}
              style={{ transformStyle: 'preserve-3d' }}
              className="relative w-32 h-32 flex items-center justify-center"
            >
              {PETALS.map((p, i) => (
                <motion.div
                  key={p.angle}
                  initial={{ scale: 0.2, opacity: 0, rotate: p.angle - 20 }}
                  animate={
                    phase === 'fold'
                      ? {
                          scale: 1,
                          opacity: 0.95,
                          rotate: i * 90,
                          rotateY: i % 2 === 0 ? 45 : -45,
                          x: 0,
                          y: 0
                        }
                      : {
                          scale: 1,
                          opacity: 1,
                          rotate: p.angle,
                          x: Math.sin((p.angle * Math.PI) / 180) * 34,
                          y: -Math.cos((p.angle * Math.PI) / 180) * 34
                        }
                  }
                  transition={{ ...SPRING_BLOOM, delay: phase === 'unfold' ? i * 0.06 : 0 }}
                  className="absolute w-8 h-11 rounded-[10px]"
                  style={{ backgroundColor: p.color }}
                />
              ))}
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: phase === 'fold' ? 0 : 1 }}
                transition={SPRING_BLOOM}
                className="w-4 h-4 rounded-full bg-[#1e8a37] border-2 border-[#6fd67f]"
              />
            </motion.div>
          )}
        </div>
      )}

      <p className="mt-6 text-xs text-[#b0c4b6] tracking-wide">Tap or press Space to skip</p>
    </div>
  );
}
