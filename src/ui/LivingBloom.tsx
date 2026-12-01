import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import type { PlantStage } from '@/domain/types';
import { EASE_STANDARD, SPRING_BLOOM } from '@/styles/motion';

export interface LivingBloomProps {
  stage: PlantStage;
  paused?: boolean;
}

const PETAL_ANGLES = [0, 60, 120, 180, 240, 300] as const;
const PETAL_COLORS = ['#6fd67f', '#4ec764', '#2fb34a', '#259e3f', '#1e8a37', '#3dc057'] as const;

export function LivingBloom({ stage, paused = false }: LivingBloomProps) {
  const prefersReduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const { scrollYProgress } = useScroll();
  const scrollSpread = useTransform(scrollYProgress, [0, 0.35], [1, 1.08]);

  useEffect(() => {
    if (prefersReduced || typeof window.matchMedia !== 'function') return;
    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    if (isTouch) return;

    let raf = 0;
    const onMove = (e: PointerEvent) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const nx = (e.clientX / window.innerWidth - 0.5) * 12; // capped at +-6px
        const ny = (e.clientY / window.innerHeight - 0.5) * 10;
        setTilt({ x: nx, y: ny });
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [prefersReduced]);

  return (
    <div ref={containerRef} className="relative flex items-center justify-center">
      {/* Ambient soft green aura */}
      <div
        aria-hidden="true"
        className="absolute w-44 h-44 rounded-full blur-2xl opacity-45 pointer-events-none"
        style={{ background: 'radial-gradient(circle, var(--green-light), transparent 70%)' }}
      />

      <motion.svg
        width="172"
        height="172"
        viewBox="0 0 180 180"
        role="img"
        aria-label={`Living bloom at ${stage} stage${paused ? ', currently resting' : ''}`}
        style={{
          opacity: paused ? 0.78 : 1,
          scale: prefersReduced ? 1 : scrollSpread
        }}
      >
        <circle
          cx="90"
          cy="90"
          r="80"
          fill="var(--green-soft)"
          stroke="var(--border)"
          strokeWidth="3"
        />

        {/* Pot */}
        <path
          d="M60 132 L120 132 L111 156 L69 156 Z"
          fill="#c97d56"
          stroke="#8d5336"
          strokeWidth="2.5"
        />
        <rect
          x="54"
          y="126"
          width="72"
          height="10"
          rx="5"
          fill="#d98e68"
          stroke="#8d5336"
          strokeWidth="2.5"
        />

        {/* Stem */}
        <motion.path
          d="M90 126 Q88 94 90 62"
          stroke="#1e8a37"
          strokeWidth="6"
          strokeLinecap="round"
          fill="none"
          initial={prefersReduced ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.55, ease: EASE_STANDARD }}
        />

        {/* Leaves */}
        <motion.path
          d="M90 104 C66 96, 56 78, 68 68 C78 62, 88 82, 90 104Z"
          fill="#1c7c32"
          initial={prefersReduced ? false : { scale: 0.3, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ ...SPRING_BLOOM, delay: 0.2 }}
          style={{ transformOrigin: '90px 104px' }}
        />
        <motion.path
          d="M90 92 C114 84, 124 66, 112 56 C102 50, 92 70, 90 92Z"
          fill="#2fb34a"
          initial={prefersReduced ? false : { scale: 0.3, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ ...SPRING_BLOOM, delay: 0.3 }}
          style={{ transformOrigin: '90px 92px' }}
        />

        {/* Blossom head with subtle pointer parallax */}
        <motion.g
          transform={`translate(${90 + tilt.x * 0.6} ${52 + tilt.y * 0.6})`}
          animate={prefersReduced ? undefined : { scale: [1, 1.03, 1] }}
          transition={
            prefersReduced ? undefined : { duration: 4.2, repeat: Infinity, ease: 'easeInOut' }
          }
        >
          {PETAL_ANGLES.map((angle, i) => (
            <motion.rect
              key={angle}
              x="-7"
              y="-26"
              width="14"
              height="18"
              rx="5"
              fill={PETAL_COLORS[i]}
              initial={prefersReduced ? false : { scale: 0.2, opacity: 0, rotate: angle - 16 }}
              animate={{ scale: 1, opacity: 1, rotate: angle + 4 }}
              transition={{ ...SPRING_BLOOM, delay: 0.35 + i * 0.04 }}
            />
          ))}
          <circle cx="0" cy="0" r="7" fill="#f7c948" stroke="#1e8a37" strokeWidth="2" />
        </motion.g>
      </motion.svg>
    </div>
  );
}
