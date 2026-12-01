import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { CUBE_FACES } from '@/data/cube';
import { SPRING_BLOOM } from '@/styles/motion';

export interface IntroSequenceProps {
  isRepeat: boolean;
  onComplete: () => void;
}

type IntroBeat = 'spark' | 'blueprint' | 'assemble' | 'lock';

const FACE_ORDER = [
  { id: 'man-matters', rotate: 'rotateY(0deg)', delay: 0 },
  { id: 'be-bodywise', rotate: 'rotateY(90deg)', delay: 0.14 },
  { id: 'little-joys', rotate: 'rotateY(180deg)', delay: 0.28 },
  { id: 'root-labs', rotate: 'rotateY(270deg)', delay: 0.42 },
  { id: 'bloom', rotate: 'rotateX(90deg)', delay: 0.56 },
  { id: 'how', rotate: 'rotateX(-90deg)', delay: 0.7 }
] as const;

export function IntroSequence({ isRepeat, onComplete }: IntroSequenceProps) {
  const prefersReduced = useReducedMotion();
  const [beat, setBeat] = useState<IntroBeat>(isRepeat ? 'assemble' : 'spark');

  useEffect(() => {
    if (prefersReduced) {
      const t = setTimeout(onComplete, 350);
      return () => clearTimeout(t);
    }
    if (isRepeat) {
      const t = setTimeout(onComplete, 700);
      return () => clearTimeout(t);
    }

    const t1 = setTimeout(() => setBeat('blueprint'), 550);
    const t2 = setTimeout(() => setBeat('assemble'), 1350);
    const t3 = setTimeout(() => setBeat('lock'), 2650);
    const t4 = setTimeout(onComplete, 3550);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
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

  const faceMap = new Map(CUBE_FACES.map((f) => [f.id, f]));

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
      className="fixed inset-0 z-50 bg-[#0f2a1b] flex flex-col items-center justify-center text-[#eef6f0] cursor-pointer select-none overflow-hidden"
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
          className="relative flex items-center justify-center w-64 h-64"
          style={{ perspective: '1100px' }}
        >
          {/* Beat 1: Ignition spark + expanding ripple + axis hairlines */}
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={
              beat === 'spark'
                ? { scale: [0.3, 1.35, 1], opacity: [0, 1, 0.9] }
                : { scale: 0.2, opacity: 0 }
            }
            transition={{ duration: 0.55, ease: [0.2, 0.8, 0.2, 1] }}
            className="absolute w-5 h-5 rounded-full bg-[#6fd67f] shadow-[0_0_40px_10px_rgba(111,214,127,0.7)]"
          />

          <motion.div
            initial={{ scale: 0.2, opacity: 0 }}
            animate={
              beat === 'spark'
                ? { scale: 2.8, opacity: [0.7, 0] }
                : beat === 'lock'
                  ? { scale: [0.8, 2.6], opacity: [0.8, 0] }
                  : { opacity: 0 }
            }
            transition={{ duration: 0.75, ease: 'easeOut' }}
            className="absolute w-24 h-24 rounded-full border border-[#6fd67f]/70"
          />

          {/* Precision axis hairlines */}
          {beat !== 'spark' && (
            <>
              <motion.div
                initial={{ scaleX: 0, opacity: 0 }}
                animate={{ scaleX: beat === 'lock' ? 0 : 1, opacity: beat === 'lock' ? 0 : 0.25 }}
                transition={{ duration: 0.45 }}
                className="absolute w-64 h-px bg-gradient-to-r from-transparent via-[#6fd67f] to-transparent"
              />
              <motion.div
                initial={{ scaleY: 0, opacity: 0 }}
                animate={{ scaleY: beat === 'lock' ? 0 : 1, opacity: beat === 'lock' ? 0 : 0.25 }}
                transition={{ duration: 0.45 }}
                className="absolute h-64 w-px bg-gradient-to-b from-transparent via-[#6fd67f] to-transparent"
              />
            </>
          )}

          {/* 3D Assembly Stage */}
          {beat !== 'spark' && (
            <motion.div
              initial={{ rotateX: -32, rotateY: -55, scale: 0.72 }}
              animate={
                beat === 'blueprint'
                  ? { rotateX: -20, rotateY: -28, scale: 0.88 }
                  : beat === 'assemble'
                    ? { rotateX: -14, rotateY: 22, scale: 0.96 }
                    : { rotateX: -10, rotateY: -14, scale: 1.04 }
              }
              transition={{ duration: 0.95, ease: [0.2, 0.8, 0.2, 1] }}
              style={{ transformStyle: 'preserve-3d' }}
              className="relative w-36 h-36"
            >
              {/* Beat 2: 3D Blueprint wireframe cage */}
              {FACE_ORDER.map((item) => (
                <motion.div
                  key={`wire-${item.id}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: beat === 'lock' ? 0 : 0.65 }}
                  transition={{ duration: 0.35 }}
                  className="absolute inset-0 rounded-[18px] border border-dashed border-[#6fd67f]/70"
                  style={{ transform: `${item.rotate} translateZ(72px)` }}
                />
              ))}

              {/* Beat 3: Exploded faces fly in & seal into the 3D cube */}
              {(beat === 'assemble' || beat === 'lock') &&
                FACE_ORDER.map((item) => {
                  const face = faceMap.get(item.id);
                  return (
                    <motion.div
                      key={item.id}
                      initial={{
                        opacity: 0,
                        transform: `${item.rotate} translateZ(148px) scale(0.55)`
                      }}
                      animate={{
                        opacity: 1,
                        transform: `${item.rotate} translateZ(72px) scale(1)`
                      }}
                      transition={{ ...SPRING_BLOOM, delay: isRepeat ? 0 : item.delay }}
                      className="absolute inset-0 rounded-[18px] overflow-hidden border border-white/30"
                      style={{
                        backfaceVisibility: 'hidden',
                        background: face?.image
                          ? '#0f2a1b'
                          : `linear-gradient(145deg, ${face?.accent ?? '#2fb34a'}cc, #0f2a1be6)`,
                        boxShadow:
                          beat === 'lock'
                            ? '0 0 26px rgba(111, 214, 127, 0.45), inset 0 0 18px rgba(255,255,255,0.28)'
                            : '0 0 14px rgba(111, 214, 127, 0.2)'
                      }}
                    >
                      {face?.image && (
                        <img
                          src={face.image}
                          alt=""
                          aria-hidden="true"
                          className="w-full h-full object-cover"
                          style={{ filter: 'brightness(1.14) contrast(1.05) saturate(1.1)' }}
                        />
                      )}
                    </motion.div>
                  );
                })}
            </motion.div>
          )}
        </div>
      )}

      {/* Subtle status + skip hint */}
      {beat !== 'spark' && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.78 }}
          transition={{ duration: 0.3 }}
          className="mt-8 text-xs text-[#b0c4b6] tracking-wide"
        >
          Tap or press Space to skip
        </motion.p>
      )}
    </div>
  );
}
