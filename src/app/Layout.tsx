import { lazy, Suspense, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeftRight, Moon, Sun, X } from 'lucide-react';
import { BRAND } from '@/brand/constants';
import { Logo } from '@/brand/Logo';
import type { CubeFace, CubeFaceId } from '@/data/cube';
import { computeStreak } from '@/domain/streak/streakEngine';
import { useActiveJourney, useJourneyStore } from '@/store/useJourneyStore';
import { Chip } from '@/ui/Chip';
import { Toast } from '@/ui/Toast';

const BloomCube = lazy(() =>
  import('@/features/cube/BloomCube').then((m) => ({ default: m.BloomCube }))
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

  const currentBrand = SWITCH_BRANDS.find((b) => pathname.startsWith(b.basePath)) ?? null;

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

  const handleSelectCubeFace = (face: CubeFace) => {
    if (currentBrand && currentBrand.id !== face.id) {
      saveBrandRoute(currentBrand.id, pathname);
      showToast(`${currentBrand.name} progress saved locally`);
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
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              aria-label="Switch brand"
              onClick={() => setCubeOverlayOpen(true)}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-full bg-[var(--card-muted)] border border-[var(--border)] text-[var(--ink)] font-bold text-xs hover:border-[var(--green)] transition-colors cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Switch</span>
            </button>

            <Logo variant="horizontal" size="sm" />
          </div>

          <div className="flex items-center gap-2">
            {active.profile && (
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
              className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded-full bg-[var(--card-muted)] border border-[var(--border)] text-[var(--ink)] cursor-pointer hover:border-[var(--green)] transition-colors"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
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
              Drag to rotate · Tap a face to switch (current progress is saved locally)
            </p>
          </div>
        </div>
      )}

      <Toast />
    </div>
  );
}
