import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeftRight, ChevronDown, Moon, Sun } from 'lucide-react';
import { BRAND } from '@/brand/constants';
import { Logo } from '@/brand/Logo';
import { computeStreak } from '@/domain/streak/streakEngine';
import { useBeBodywiseStore } from '@/store/useBeBodywiseStore';
import { useActiveJourney, useJourneyStore } from '@/store/useJourneyStore';
import { Chip } from '@/ui/Chip';
import { Toast } from '@/ui/Toast';

const BRAND_ROUTES_KEY = 'bloom-brand-routes-v1';

interface SwitchBrand {
  id: 'be-bodywise' | 'man-matters' | 'little-joys' | 'root-labs';
  name: string;
  basePath: string;
  dot: string;
}

const SWITCH_BRANDS: SwitchBrand[] = [
  { id: 'be-bodywise', name: 'Be Bodywise', basePath: '/be-bodywise', dot: '#2f855a' },
  { id: 'man-matters', name: 'Man Matters', basePath: '/man-matters', dot: '#215794' },
  { id: 'little-joys', name: 'Little Joys', basePath: '/little-joys', dot: '#e07a5f' },
  { id: 'root-labs', name: 'Root Labs', basePath: '/root-labs', dot: '#6b4c9a' }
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
  const bwHasProgress = useBeBodywiseStore((s) =>
    Boolean(s.profile || s.gender || Object.keys(s.quizAnswers).length > 0)
  );
  const active = useActiveJourney();
  const stats = computeStreak(active.profile?.startDate, active.log);

  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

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
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const handleSwitchTo = (targetPath: string, brandId?: SwitchBrand['id']) => {
    if (currentBrand && currentBrand.id !== brandId) {
      saveBrandRoute(currentBrand.id, pathname);
      showToast(`${currentBrand.name} progress saved locally`);
    }
    setMenuOpen(false);
    if (brandId) {
      const saved = readSavedBrandRoutes();
      navigate(saved[brandId] || targetPath);
      return;
    }
    navigate(targetPath);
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
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                aria-label="Switch brand"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                onClick={() => setMenuOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-full bg-[var(--card-muted)] border border-[var(--border)] text-[var(--ink)] font-bold text-xs hover:border-[var(--green)] transition-colors cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{currentBrand ? currentBrand.name : 'Switch'}</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-70" aria-hidden="true" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  aria-label="Brands"
                  className="absolute left-0 mt-2 w-56 rounded-[20px] border-[1.5px] border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-lifted)] p-1.5 z-50"
                >
                  {SWITCH_BRANDS.map((brand) => {
                    const isCurrent = currentBrand?.id === brand.id;
                    const hasSaved =
                      (brand.id === 'be-bodywise' && bwHasProgress) ||
                      (brand.id === 'man-matters' && Boolean(active.profile));
                    return (
                      <button
                        key={brand.id}
                        type="button"
                        role="menuitem"
                        onClick={() => handleSwitchTo(brand.basePath, brand.id)}
                        className={`w-full text-left px-3 py-2.5 rounded-[14px] text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          isCurrent
                            ? 'bg-[var(--green-soft)] text-[var(--green-btn)] dark:text-[var(--green-light)]'
                            : 'text-[var(--ink)] hover:bg-[var(--card-muted)]'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: brand.dot }}
                            aria-hidden="true"
                          />
                          {brand.name}
                        </span>
                        {hasSaved && (
                          <span className="text-[10px] font-semibold text-[var(--ink-muted)]">
                            Saved
                          </span>
                        )}
                      </button>
                    );
                  })}
                  <div className="my-1 border-t border-[var(--border)]" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleSwitchTo('/')}
                    className="w-full text-left px-3 py-2 rounded-[14px] text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--card-muted)] transition-colors cursor-pointer"
                  >
                    3D Cube home
                  </button>
                </div>
              )}
            </div>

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

      <Toast />
    </div>
  );
}
