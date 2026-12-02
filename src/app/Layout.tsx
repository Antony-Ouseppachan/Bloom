import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeftRight, BookOpen, Moon, ShoppingBag, Sun, Trash2, X } from 'lucide-react';
import { BRAND } from '@/brand/constants';
import { Logo } from '@/brand/Logo';
import type { JourneyBrandId } from '@/data/brands/brandConfigs';
import type { CubeFace, CubeFaceId } from '@/data/cube';
import { computeStreak } from '@/domain/streak/streakEngine';
import { ProfileAvatar } from '@/features/checkup/face/ProfileAvatar';
import { useBeBodywiseStore } from '@/store/useBeBodywiseStore';
import { useBrandStore } from '@/store/useBrandStore';
import { useActiveJourney, useJourneyStore } from '@/store/useJourneyStore';
import { usePetalsStore } from '@/store/usePetalsStore';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Chip } from '@/ui/Chip';
import { Toast } from '@/ui/Toast';

const BloomCube = lazy(() =>
  import('@/features/cube/BloomCube').then((m) => ({ default: m.BloomCube }))
);
const MythFactModal = lazy(() =>
  import('@/features/beBodywise/MythFactModal').then((m) => ({ default: m.MythFactModal }))
);
const BrandMythModal = lazy(() =>
  import('@/features/brandJourney/BrandMythModal').then((m) => ({ default: m.BrandMythModal }))
);
const PetalsBalanceModal = lazy(() =>
  import('@/features/brandJourney/PetalsBalanceModal').then((m) => ({
    default: m.PetalsBalanceModal
  }))
);
const PetalsStoreModal = lazy(() =>
  import('@/features/rewards/PetalsStoreModal').then((m) => ({
    default: m.PetalsStoreModal
  }))
);

const BRAND_ROUTES_KEY = 'bloom-brand-routes-v1';

const SWITCH_BRANDS: {
  id: Extract<CubeFaceId, 'be-bodywise' | 'man-matters' | 'little-joys' | 'root-labs'>;
  name: string;
  basePath: string;
}[] = [
  { id: 'be-bodywise', name: 'Be Bodywise', basePath: '/be-bodywise' },
  { id: 'man-matters', name: 'Man Matters', basePath: '/man-matters' },
  { id: 'little-joys', name: 'Little Joys', basePath: '/little-joys' },
  { id: 'root-labs', name: 'Root Labs', basePath: '/root-labs' }
];

function readSavedBrandRoutes(): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(BRAND_ROUTES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function saveBrandRoute(brandId: string, path: string) {
  try {
    const current = readSavedBrandRoutes();
    current[brandId] = path;
    window.localStorage.setItem(BRAND_ROUTES_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage quota errors
  }
}

export function AppLayout() {
  const theme = useJourneyStore((s) => s.theme);
  const toggleTheme = useJourneyStore((s) => s.toggleTheme);
  const exitSampleJourney = useJourneyStore((s) => s.exitSampleJourney);
  const showToast = useJourneyStore((s) => s.showToast);
  const isSample = useJourneyStore((s) => Boolean(s.sampleData));
  const active = useActiveJourney();
  const stats = computeStreak(active.profile?.startDate, active.log);

  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [cubeOverlayOpen, setCubeOverlayOpen] = useState(false);
  const [mythModalOpen, setMythModalOpen] = useState(false);
  const [petalsModalOpen, setPetalsModalOpen] = useState(false);
  const [storeModalOpen, setStoreModalOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteCountdown, setDeleteCountdown] = useState(5);

  const bwSlice = useBeBodywiseStore((s) => s);
  const bwHasProfile = Boolean(
    bwSlice.profile || bwSlice.gender || bwSlice.age !== null || bwSlice.isAdult !== null
  );
  const resetBeBodywise = bwSlice.resetBeBodywise;
  const brandSlices = useBrandStore((s) => s.brands);
  const resetBrand = useBrandStore((s) => s.resetBrand);

  const currentBrand = SWITCH_BRANDS.find((b) => pathname.startsWith(b.basePath)) ?? null;
  const isBeBodywise = currentBrand?.id === 'be-bodywise';
  const otherBrandId =
    currentBrand && currentBrand.id !== 'be-bodywise' ? (currentBrand.id as JourneyBrandId) : null;
  const otherSlice = otherBrandId ? brandSlices[otherBrandId] : null;
  const otherHasProfile = otherSlice
    ? Boolean(
        otherSlice.profile ||
        otherSlice.gender ||
        otherSlice.age !== null ||
        otherSlice.isAdult !== null
      )
    : false;
  const currentHasProfile = isBeBodywise ? bwHasProfile : otherHasProfile;
  const spentPetals = usePetalsStore((s) => s.spentPetals);
  const totalEarnedPetals =
    bwSlice.petals +
    Object.values(brandSlices).reduce((sum, s) => sum + (s?.petals ?? 0), 0) +
    active.seeds.balance;
  const availablePetals = Math.max(0, totalEarnedPetals - spentPetals);
  const currentPetals = isBeBodywise ? bwSlice.petals : (otherSlice?.petals ?? 0);
  const currentStats = isBeBodywise
    ? computeStreak(bwSlice.startDate, bwSlice.log)
    : computeStreak(otherSlice?.startDate, otherSlice?.log ?? []);
  const currentMythCorrect = isBeBodywise
    ? bwSlice.mythCorrectCount
    : (otherSlice?.mythCorrectCount ?? 0);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    if (currentBrand) {
      saveBrandRoute(currentBrand.id, pathname);
    }
  }, [currentBrand, pathname]);

  useEffect(() => {
    if (!cubeOverlayOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCubeOverlayOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cubeOverlayOpen]);

  useEffect(() => {
    if (!deleteConfirmOpen) return;
    setDeleteCountdown(5);
    const interval = window.setInterval(() => {
      setDeleteCountdown((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDeleteConfirmOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [deleteConfirmOpen]);

  const handleConfirmDelete = async () => {
    if (isBeBodywise) {
      await resetBeBodywise();
      setDeleteConfirmOpen(false);
      navigate('/be-bodywise/start');
      return;
    }
    if (otherBrandId) {
      await resetBrand(otherBrandId);
      setDeleteConfirmOpen(false);
      navigate(`${currentBrand!.basePath}/start`);
    }
  };

  const handleSelectCubeFace = (face: CubeFace) => {
    if (currentBrand && currentBrand.id !== face.id) {
      saveBrandRoute(currentBrand.id, pathname);
      showToast(`${currentBrand.name} progress saved`);
    }
    setCubeOverlayOpen(false);
    const saved = readSavedBrandRoutes();
    const target = saved[face.id] || face.route;
    navigate(target);
  };

  return (
    <div className="min-h-screen flex flex-col pb-8 relative">
      <div className="film-grain" aria-hidden="true" />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-[var(--green-btn)] focus:text-white focus:px-4 focus:py-2 focus:rounded-[10px] focus:font-bold"
      >
        Skip to main content
      </a>

      <header className="sticky top-3 z-40 w-full max-w-[1060px] mx-auto px-4 no-print">
        <div className="glass-nav border-[1.5px] border-[var(--border)] rounded-full px-3 py-1.5 shadow-[var(--shadow-card)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Switch brand"
              onClick={() => setCubeOverlayOpen(true)}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-2.5 sm:px-3.5 rounded-full bg-[var(--card-muted)] border border-[var(--border)] text-[var(--ink)] font-bold text-xs hover:border-[var(--green)] transition-colors cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Switch</span>
            </button>

            <Link
              to="/"
              aria-label="Bloom cube home"
              className="inline-flex items-center rounded-full px-1 py-1 hover:opacity-85 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--green)]"
            >
              <Logo variant="horizontal" size="sm" />
            </Link>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              aria-label={`Petals balance ${availablePetals} — Open Store`}
              onClick={() => setStoreModalOpen(true)}
              className="inline-flex items-center gap-1 min-h-[36px] px-2.5 sm:px-3 rounded-full bg-[var(--green-soft)] border border-[var(--green)]/35 text-xs font-bold text-[var(--green-btn)] dark:text-[var(--green-light)] hover:border-[var(--green)] transition-colors cursor-pointer"
            >
              <span>🌸 {availablePetals}</span>
            </button>
            <button
              type="button"
              aria-label="Store"
              onClick={() => setStoreModalOpen(true)}
              className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 sm:px-3 rounded-full bg-[var(--card-muted)] border border-[var(--border)] text-xs font-bold text-[var(--ink)] hover:border-[var(--green)] transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Store</span>
            </button>
            {currentBrand && (
              <>
                <button
                  type="button"
                  aria-label="Myth or fact"
                  onClick={() => setMythModalOpen(true)}
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 sm:px-3 rounded-full bg-[var(--card-muted)] border border-[var(--border)] text-xs font-bold text-[var(--green-btn)] dark:text-[var(--green-light)] hover:border-[var(--green)] transition-colors cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Myth or fact</span>
                </button>
                {currentHasProfile && (
                  <button
                    type="button"
                    aria-label="Delete profile"
                    onClick={() => setDeleteConfirmOpen(true)}
                    className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 sm:px-3 rounded-full bg-[var(--card-muted)] border border-[var(--border)] text-xs font-bold text-[#c92a2a] dark:text-[#ff8787] hover:border-[#c92a2a]/60 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Delete profile</span>
                  </button>
                )}
              </>
            )}
            {active.profile && !currentBrand && (
              <NavLink to="/bloom">
                <Chip tone="green">
                  🌸 {stats.doneCount}d · {active.seeds.balance} {BRAND.currency.plural}
                </Chip>
              </NavLink>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center justify-center min-w-[36px] min-h-[36px] sm:min-w-[40px] sm:min-h-[40px] rounded-full bg-[var(--card-muted)] border border-[var(--border)] text-[var(--ink)] cursor-pointer hover:border-[var(--green)] transition-colors"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
            {isBeBodywise && bwSlice.hasFaceAvatar && (
              <button
                type="button"
                aria-label="View profile & progress"
                onClick={() => navigate('/be-bodywise/progress')}
                className="inline-flex items-center justify-center rounded-full cursor-pointer hover:opacity-90 transition-opacity shrink-0"
              >
                <ProfileAvatar hasFaceAvatar={bwSlice.hasFaceAvatar} size={34} />
              </button>
            )}
          </div>
        </div>
      </header>

      {isSample && (
        <div className="bg-[var(--sky-soft)] border-y-2 border-[var(--sky)] px-4 py-2 text-sm mt-2 no-print">
          <div className="max-w-[1100px] mx-auto flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Sample mode:</strong> Viewing a 45-day demo journey (your saved data is
              untouched).
            </span>
            <button
              type="button"
              onClick={exitSampleJourney}
              className="underline font-bold cursor-pointer min-h-[36px] px-2"
            >
              Exit sample
            </button>
          </div>
        </div>
      )}

      <main
        id="main-content"
        className="flex-1 w-full max-w-[1100px] mx-auto px-4 py-5"
        tabIndex={-1}
      >
        <Outlet />
      </main>

      {cubeOverlayOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Switch brand"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex flex-col items-center justify-center p-4 no-print"
        >
          <button
            type="button"
            aria-label="Close brand switcher backdrop"
            tabIndex={-1}
            onClick={() => setCubeOverlayOpen(false)}
            className="absolute inset-0 w-full h-full cursor-default"
          />
          <button
            type="button"
            aria-label="Close brand switcher"
            onClick={() => setCubeOverlayOpen(false)}
            className="absolute top-5 right-5 z-10 w-11 h-11 rounded-full bg-white/15 border border-white/25 text-white flex items-center justify-center hover:bg-white/25 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>

          <div className="relative z-10 flex flex-col items-center">
            <Suspense
              fallback={<div className="text-sm font-semibold text-white/80">Loading 3D cube…</div>}
            >
              <BloomCube
                initialFace={currentBrand?.id ?? 'man-matters'}
                divingFace={null}
                assembling={false}
                onSelectFace={handleSelectCubeFace}
              />
            </Suspense>

            <p className="mt-4 text-xs font-semibold text-white/75">
              Drag to rotate · Tap a face to switch (current progress is saved)
            </p>
          </div>
        </div>
      )}

      {deleteConfirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="bw-delete-title"
        >
          <Card className="max-w-[420px] w-full p-6 space-y-4 shadow-[var(--shadow-lifted)]">
            <h2 id="bw-delete-title" className="text-xl font-extrabold m-0">
              Delete your profile?
            </h2>
            <p className="text-sm text-[var(--ink-muted)] m-0 leading-relaxed">
              This will permanently remove your profile, quiz answers, routine, shelf, streak, and
              all saved progress photos on this device.
            </p>
            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
              <Button type="button" variant="secondary" onClick={() => setDeleteConfirmOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="danger"
                disabled={deleteCountdown > 0}
                onClick={() => void handleConfirmDelete()}
              >
                {deleteCountdown > 0 ? `Confirm delete (${deleteCountdown}s)` : 'Confirm delete'}
              </Button>
            </div>
          </Card>
        </div>
      )}

      {mythModalOpen && (
        <Suspense fallback={null}>
          {isBeBodywise ? (
            <MythFactModal open={mythModalOpen} onClose={() => setMythModalOpen(false)} />
          ) : otherBrandId ? (
            <BrandMythModal
              brandId={otherBrandId}
              open={mythModalOpen}
              onClose={() => setMythModalOpen(false)}
            />
          ) : null}
        </Suspense>
      )}

      {storeModalOpen && (
        <Suspense fallback={null}>
          <PetalsStoreModal
            open={storeModalOpen}
            onClose={() => setStoreModalOpen(false)}
            totalEarnedPetals={totalEarnedPetals}
          />
        </Suspense>
      )}

      {petalsModalOpen && currentBrand && (
        <Suspense fallback={null}>
          <PetalsBalanceModal
            open={petalsModalOpen}
            onClose={() => setPetalsModalOpen(false)}
            brandName={currentBrand.name}
            petals={currentPetals}
            doneCount={currentStats.doneCount}
            mythCorrectCount={currentMythCorrect}
            stageLabel={currentStats.stageLabel}
          />
        </Suspense>
      )}

      <Toast />
    </div>
  );
}
