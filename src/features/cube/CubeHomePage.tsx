import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { Flame, ShoppingBag } from 'lucide-react';
import { BRAND } from '@/brand/constants';
import { getCubeFace, type CubeFace } from '@/data/cube';
import { computeStreak } from '@/domain/streak/streakEngine';
import { PetalsStoreModal } from '@/features/rewards/PetalsStoreModal';
import { useBeBodywiseStore } from '@/store/useBeBodywiseStore';
import { useBrandStore } from '@/store/useBrandStore';
import { readIntroSeenSession, useCubeUIStore } from '@/store/useCubeUIStore';
import { useActiveJourney } from '@/store/useJourneyStore';
import { usePetalsStore } from '@/store/usePetalsStore';
import { BloomCube } from './BloomCube';

export function CubeHomePage() {
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const activeJourney = useActiveJourney();
  const bwSlice = useBeBodywiseStore((s) => s);
  const brandSlices = useBrandStore((s) => s.brands);

  const brandStreaks = [
    ...(bwSlice.profile
      ? [
          {
            id: 'be-bodywise' as const,
            name: 'Be Bodywise',
            streak: computeStreak(bwSlice.startDate, bwSlice.log).streak
          }
        ]
      : []),
    ...(['man-matters', 'little-joys', 'root-labs'] as const).flatMap((id) => {
      const slice = brandSlices[id];
      if (!slice?.profile) return [];
      const face = getCubeFace(id);
      return [
        {
          id,
          name: face.name,
          streak: computeStreak(slice.startDate, slice.log).streak
        }
      ];
    })
  ];

  const hasAnyBrandProfile = brandStreaks.length > 0;
  const hasActiveJourney = Boolean(activeJourney.profile) || hasAnyBrandProfile;

  const introSeen = useCubeUIStore((s) => s.introSeen);
  const setIntroSeen = useCubeUIStore((s) => s.setIntroSeen);
  const divingFace = useCubeUIStore((s) => s.divingFace);
  const startDive = useCubeUIStore((s) => s.startDive);
  const clearDive = useCubeUIStore((s) => s.clearDive);

  const [wasSeenSession] = useState(() => readIntroSeenSession());
  const shouldAnimateEntry = !introSeen && !hasActiveJourney && !prefersReduced;

  // 1. Blank canvas -> 2. Cube faces fly in from all sides & stretch-settle -> 3. UI generates
  const [assembling, setAssembling] = useState(shouldAnimateEntry);
  const [uiReady, setUiReady] = useState(!shouldAnimateEntry);
  const [washColor, setWashColor] = useState<string | null>(null);
  const [storeOpen, setStoreOpen] = useState(false);

  const spentPetals = usePetalsStore((s) => s.spentPetals);
  const totalEarnedPetals =
    bwSlice.petals +
    Object.values(brandSlices).reduce((sum, s) => sum + (s?.petals ?? 0), 0) +
    activeJourney.seeds.balance;
  const availablePetals = Math.max(0, totalEarnedPetals - spentPetals);

  useEffect(() => {
    if (!shouldAnimateEntry) return;

    const blankMs = wasSeenSession ? 80 : 280;
    const uiMs = wasSeenSession ? 650 : 1280;

    const tAssemble = setTimeout(() => setAssembling(false), blankMs);
    const tUi = setTimeout(() => {
      setUiReady(true);
      setIntroSeen(true);
    }, uiMs);

    return () => {
      clearTimeout(tAssemble);
      clearTimeout(tUi);
    };
  }, [shouldAnimateEntry, wasSeenSession, setIntroSeen]);

  const handleSkip = useCallback(() => {
    setAssembling(false);
    setUiReady(true);
    setIntroSeen(true);
  }, [setIntroSeen]);

  useEffect(() => {
    if (uiReady) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        handleSkip();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [uiReady, handleSkip]);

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

  return (
    <div
      onClick={!uiReady ? handleSkip : undefined}
      role="presentation"
      className="min-h-screen text-[#edf5ef] flex flex-col justify-between relative overflow-hidden"
      style={{
        background: 'radial-gradient(ellipse at 50% 44%, #133823 0%, #091c12 58%, #050f0a 100%)'
      }}
    >
      <div className="film-grain" aria-hidden="true" />
      {/* Ambient studio emerald orbs generate after cube locks & stretches */}
      <motion.div
        aria-hidden="true"
        initial={false}
        animate={{ opacity: uiReady ? 0.24 : 0 }}
        transition={{ duration: prefersReduced ? 0.2 : 0.8 }}
        className="pointer-events-none absolute -top-28 -left-24 w-[28rem] h-[28rem] rounded-full blur-3xl"
        style={{ background: 'radial-gradient(circle, #6fd69b, transparent 70%)' }}
      />
      <motion.div
        aria-hidden="true"
        initial={false}
        animate={{ opacity: uiReady ? 0.18 : 0 }}
        transition={{ duration: prefersReduced ? 0.2 : 0.8, delay: prefersReduced ? 0 : 0.12 }}
        className="pointer-events-none absolute -bottom-28 -right-24 w-[28rem] h-[28rem] rounded-full blur-3xl"
        style={{ background: 'radial-gradient(circle, #2a9d5c, transparent 70%)' }}
      />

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
        transition={{ duration: prefersReduced ? 0.2 : 0.45 }}
        className="relative z-10 w-full max-w-[1100px] mx-auto px-5 pt-5 flex items-center justify-between gap-3"
      >
        <span className="font-extrabold tracking-[-0.02em] text-lg text-[#eef6f0]">
          {BRAND.wordmark}
        </span>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {brandStreaks.length > 0 ? (
            brandStreaks.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => handleSelectFace(getCubeFace(b.id))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1b4a2f]/80 border border-[#6fd69b]/40 text-xs font-bold text-[#eef6f0] hover:border-[#6fd69b] transition-colors cursor-pointer"
              >
                <Flame className="w-3.5 h-3.5 text-[#ffd43b]" aria-hidden="true" />
                <span>
                  {b.name} · {b.streak}d streak
                </span>
              </button>
            ))
          ) : (
            <span className="text-xs text-[#b0c4b6] font-semibold">
              {hasActiveJourney ? 'Welcome back' : 'Spin to explore'}
            </span>
          )}
          <button
            type="button"
            onClick={() => setStoreOpen(true)}
            aria-label={`Store · ${availablePetals} Petals`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1b4a2f]/80 border border-[#6fd69b]/40 text-xs font-bold text-[#eef6f0] hover:border-[#6fd69b] transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-[#7de0a6]" aria-hidden="true" />
            <span>Store · 🌸 {availablePetals}</span>
          </button>
        </div>
      </motion.header>

      {/* Centrepiece 3D Cube — assembles directly from all sides with a single stretch */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-6">
        <BloomCube
          initialFace={hasActiveJourney ? 'bloom' : 'man-matters'}
          divingFace={divingFace}
          assembling={assembling}
          onSelectFace={handleSelectFace}
          onOpenStore={() => setStoreOpen(true)}
        />

        {/* Tagline + hint generate right after the cube settles */}
        <motion.div
          initial={false}
          animate={uiReady ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
          transition={{ duration: prefersReduced ? 0.2 : 0.5, delay: prefersReduced ? 0 : 0.12 }}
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
        transition={{ duration: prefersReduced ? 0.2 : 0.5, delay: prefersReduced ? 0 : 0.22 }}
        className="relative z-10 w-full max-w-[1100px] mx-auto px-5 pb-5 text-center text-xs text-[#8fa396]"
      >
        {BRAND.footerLockup}. {BRAND.disclaimer}
      </motion.footer>

      <PetalsStoreModal
        open={storeOpen}
        onClose={() => setStoreOpen(false)}
        totalEarnedPetals={totalEarnedPetals}
      />
    </div>
  );
}
