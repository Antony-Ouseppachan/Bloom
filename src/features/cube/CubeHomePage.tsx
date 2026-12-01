import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { BRAND } from '@/brand/constants';
import type { CubeFace } from '@/data/cube';
import { readIntroSeenSession, useCubeUIStore } from '@/store/useCubeUIStore';
import { useActiveJourney } from '@/store/useJourneyStore';
import { BloomCube } from './BloomCube';
import { IntroSequence } from './IntroSequence';

export function CubeHomePage() {
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const activeJourney = useActiveJourney();
  const hasActiveJourney = Boolean(activeJourney.profile);

  const introSeen = useCubeUIStore((s) => s.introSeen);
  const setIntroSeen = useCubeUIStore((s) => s.setIntroSeen);
  const divingFace = useCubeUIStore((s) => s.divingFace);
  const startDive = useCubeUIStore((s) => s.startDive);
  const clearDive = useCubeUIStore((s) => s.clearDive);

  const [wasSeenSession] = useState(() => readIntroSeenSession());
  const [showIntro, setShowIntro] = useState(() => !introSeen && !hasActiveJourney);
  const [washColor, setWashColor] = useState<string | null>(null);

  const handleIntroComplete = useCallback(() => {
    setIntroSeen(true);
    setShowIntro(false);
  }, [setIntroSeen]);

  const handleSelectFace = useCallback(
    (face: CubeFace) => {
      if (divingFace) return;
      startDive(face.id);
      setWashColor(face.accent);
      const delay = prefersReduced ? 180 : 580;
      setTimeout(() => {
        clearDive();
        navigate(face.route);
      }, delay);
    },
    [divingFace, startDive, prefersReduced, clearDive, navigate]
  );

  const uiReady = !showIntro;

  return (
    <div className="min-h-screen bg-[#0f2a1b] text-[#eef6f0] flex flex-col justify-between relative overflow-hidden">
      {/* Ambient blurred gradient orbs generate after cube settles */}
      <motion.div
        aria-hidden="true"
        initial={false}
        animate={{ opacity: uiReady ? 0.28 : 0 }}
        transition={{ duration: prefersReduced ? 0.2 : 0.7 }}
        className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full blur-3xl"
        style={{ background: 'radial-gradient(circle, #6fd67f, transparent 70%)' }}
      />
      <motion.div
        aria-hidden="true"
        initial={false}
        animate={{ opacity: uiReady ? 0.22 : 0 }}
        transition={{ duration: prefersReduced ? 0.2 : 0.7, delay: prefersReduced ? 0 : 0.1 }}
        className="pointer-events-none absolute -bottom-24 -right-24 w-96 h-96 rounded-full blur-3xl"
        style={{ background: 'radial-gradient(circle, #2fb34a, transparent 70%)' }}
      />

      {showIntro && <IntroSequence isRepeat={wasSeenSession} onComplete={handleIntroComplete} />}

      {/* Dive colour wash */}
      {washColor && (
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: prefersReduced ? 0.15 : 0.42, delay: prefersReduced ? 0 : 0.16 }}
          className="fixed inset-0 z-50 pointer-events-none"
          style={{ backgroundColor: washColor }}
        />
      )}

      {/* Header generates after cube settles */}
      <motion.header
        initial={false}
        animate={uiReady ? { opacity: 1, y: 0 } : { opacity: 0, y: -10 }}
        transition={{ duration: prefersReduced ? 0.2 : 0.45, delay: prefersReduced ? 0 : 0.08 }}
        className="relative z-10 w-full max-w-[1100px] mx-auto px-5 pt-5 flex items-center justify-between"
      >
        <span className="font-extrabold tracking-[-0.02em] text-lg text-[#eef6f0]">
          {BRAND.wordmark}
        </span>
        <span className="text-xs text-[#b0c4b6] font-semibold">
          {hasActiveJourney ? 'Welcome back' : 'Spin to explore'}
        </span>
      </motion.header>

      {/* Centrepiece 3D Cube */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-6">
        <motion.div
          initial={false}
          animate={uiReady ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.92 }}
          transition={{ duration: prefersReduced ? 0.2 : 0.45 }}
        >
          <BloomCube
            initialFace={hasActiveJourney ? 'bloom' : 'man-matters'}
            divingFace={divingFace}
            onSelectFace={handleSelectFace}
          />
        </motion.div>

        {/* Tagline + hint generate right after the cube */}
        <motion.div
          initial={false}
          animate={uiReady ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
          transition={{ duration: prefersReduced ? 0.2 : 0.5, delay: prefersReduced ? 0 : 0.16 }}
          className="mt-6 text-center space-y-1.5"
        >
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#eef6f0] m-0">
            {BRAND.tagline}
          </h1>
          <p className="text-xs sm:text-sm text-[#b0c4b6] m-0">
            Drag to explore · Tap a face or press Enter
          </p>
        </motion.div>
      </main>

      {/* Calm concept footer generates last */}
      <motion.footer
        initial={false}
        animate={uiReady ? { opacity: 1 } : { opacity: 0 }}
        transition={{ duration: prefersReduced ? 0.2 : 0.5, delay: prefersReduced ? 0 : 0.25 }}
        className="relative z-10 w-full max-w-[1100px] mx-auto px-5 pb-5 text-center text-xs text-[#8fa396]"
      >
        {BRAND.footerLockup}. {BRAND.disclaimer}
      </motion.footer>
    </div>
  );
}
