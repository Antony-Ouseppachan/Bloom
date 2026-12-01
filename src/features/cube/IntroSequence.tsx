import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { SPRING_BLOOM } from '@/styles/motion';

export interface IntroSequenceProps {
  isRepeat: boolean;
  onComplete: () => void;
}

const CUBE_BUILD_FACES = [
  { id: 'front', transform: 'rotateY(0deg) translateZ(72px)', delay: 0.1, color: '#1f3a5f' },
  { id: 'right', transform: 'rotateY(90deg) translateZ(72px)', delay: 0.22, color: '#3b8fd9' },
  { id: 'back', transform: 'rotateY(180deg) translateZ(72px)', delay: 0.34, color: '#ffc531' },
  { id: 'left', transform: 'rotateY(270deg) translateZ(72px)', delay: 0.46, color: '#1e5b3a' },
  { id: 'top', transform: 'rotateX(90deg) translateZ(72px)', delay: 0.58, color: '#2fb34a' },
  { id: 'bottom', transform: 'rotateX(-90deg) translateZ(72px)', delay: 0.7, color: '#1c7c32' }
] as const;

export function IntroSequence({ isRepeat, onComplete }: IntroSequenceProps) {
  const prefersReduced = useReducedMotion();
  const [stage, setStage] = useState<'blank' | 'wireframe' | 'assemble'>(
    isRepeat ? 'assemble' : 'blank'
  );

  useEffect(() => {
    if (prefersReduced) {
      const t = setTimeout(onComplete, 350);
      return () => clearTimeout(t);
    }
    if (isRepeat) {
      const t = setTimeout(onComplete, 650);
      return () => clearTimeout(t);
    }

    const t1 = setTimeout(() => setStage('wireframe'), 420);
    const t2 = setTimeout(() => setStage('assemble'), 980);
    const t3 = setTimeout(onComplete, 2500);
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
      aria-label="Tap or press Space to skip intro animation"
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
          transition={{ duration: 0.3 }}
          className="w-24 h-24 rounded-[20px] border border-[#6fd67f]/50 bg-[#17251d]"
        />
      ) : (
        <div
          className="relative flex items-center justify-center w-52 h-52"
          style={{ perspective: '1000px' }}
        >
          {/* Stage 1 -> 2: Blank canvas sparks a wireframe outline */}
          {stage !== 'blank' && (
            <motion.div
              initial={{ scale: 0.25, opacity: 0, rotateX: -28, rotateY: -35 }}
              animate={{
                scale: stage === 'assemble' ? 1 : 0.88,
                opacity: stage === 'assemble' ? 0.3 : 0.9,
                rotateX: -12,
                rotateY: stage === 'assemble' ? 22 : -14
              }}
              transition={{ duration: 0.55, ease: [0.2, 0.8, 0.2, 1] }}
              className="absolute w-36 h-36 rounded-[20px] border-2 border-dashed border-[#6fd67f]"
            />
          )}

          {/* Stage 3: 6 cube faces fly in and lock together in 3D */}
          {stage === 'assemble' && (
            <motion.div
              initial={{ rotateX: -26, rotateY: -45, scale: 0.8 }}
              animate={{ rotateX: -10, rotateY: -14, scale: 1 }}
              transition={{ duration: 1.25, ease: [0.2, 0.8, 0.2, 1] }}
              style={{ transformStyle: 'preserve-3d' }}
              className="relative w-36 h-36"
            >
              {CUBE_BUILD_FACES.map((f) => (
                <motion.div
                  key={f.id}
                  initial={{ opacity: 0, scale: 0.35 }}
                  animate={{ opacity: 0.92, scale: 1 }}
                  transition={{ ...SPRING_BLOOM, delay: isRepeat ? 0 : f.delay }}
                  className="absolute inset-0 rounded-[18px] border border-[#6fd67f]/60 shadow-[0_0_24px_rgba(111,214,127,0.28)]"
                  style={{
                    transform: f.transform,
                    background: `linear-gradient(145deg, ${f.color}cc, #0f2a1be6)`
                  }}
                />
              ))}
            </motion.div>
          )}
        </div>
      )}

      {stage !== 'blank' && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.75 }}
          transition={{ duration: 0.3 }}
          className="mt-8 text-xs text-[#b0c4b6] tracking-wide"
        >
          Tap or press Space to skip
        </motion.p>
      )}
    </div>
  );
}
