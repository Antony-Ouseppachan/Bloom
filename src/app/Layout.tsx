import { useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Camera,
  Gift,
  Home,
  Moon,
  RotateCcw,
  ShoppingCart,
  Sparkles,
  Sprout,
  Sun
} from 'lucide-react';
import { useActiveJourney, useJourneyStore } from '@/store/useJourneyStore';
import { Toast } from '@/ui/Toast';

export function AppLayout() {
  const theme = useJourneyStore((s) => s.theme);
  const toggleTheme = useJourneyStore((s) => s.toggleTheme);
  const loadSampleJourney = useJourneyStore((s) => s.loadSampleJourney);
  const exitSampleJourney = useJourneyStore((s) => s.exitSampleJourney);
  const resetEverything = useJourneyStore((s) => s.resetEverything);
  const isSample = useJourneyStore((s) => Boolean(s.sampleData));
  const cartCount = useActiveJourney().cart.length;
  const { pathname } = useLocation();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const isBrandRoute = [
    '/brands',
    '/man-matters',
    '/be-bodywise',
    '/little-joys',
    '/root-labs'
  ].includes(pathname);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center min-h-[44px] px-3.5 py-2 rounded-[12px] text-[0.95rem] font-semibold transition-colors ${
      isActive
        ? 'bg-[var(--green-soft)] text-[var(--green-btn)] dark:text-[var(--green-light)] font-bold'
        : 'text-[var(--ink-muted)] hover:bg-[var(--card-muted)] hover:text-[var(--ink)]'
    }`;

  const bottomTabClass = ({ isActive }: { isActive: boolean }) =>
    `flex flex-col items-center justify-center gap-0.5 min-h-[44px] rounded-[12px] text-xs font-semibold ${
      isActive
        ? 'bg-[var(--green-soft)] text-[var(--green-btn)] dark:text-[var(--green-light)] font-bold'
        : 'text-[var(--ink-muted)]'
    }`;

  return (
    <div className="min-h-screen flex flex-col pb-[84px] md:pb-8">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-[var(--green-btn)] focus:text-white focus:px-4 focus:py-2 focus:rounded-[10px] focus:font-bold"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-40 bg-[var(--card)] border-b-2 border-[var(--border)] min-h-[64px] flex items-center px-4 py-2 no-print">
        <div className="w-full max-w-[1100px] mx-auto flex items-center justify-between gap-3">
          <NavLink
            to="/home"
            className="inline-flex items-center gap-2.5 font-extrabold text-[1.08rem] text-[var(--ink)] min-h-[44px] px-1.5 rounded-[12px]"
          >
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <rect width="28" height="28" rx="8" fill="#1c7c32" />
              <path
                d="M14 21V11M14 13C14 9.5 17 7 20 7C20 10.5 17.5 13 14 13ZM14 15C14 12 11 9.5 8 9.5C8 12.5 10.5 15 14 15Z"
                stroke="#fff"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>Mosaic Journeys</span>
          </NavLink>

          <nav className="hidden md:flex items-center gap-1.5" aria-label="Primary">
            <NavLink to="/home" className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/brands" className={() => navLinkClass({ isActive: isBrandRoute })}>
              Brands
            </NavLink>
            <NavLink to="/journey" className={navLinkClass}>
              Journey
            </NavLink>
            <NavLink to="/checkup" className={navLinkClass}>
              Check-up
            </NavLink>
            <NavLink to="/rewards" className={navLinkClass}>
              Rewards
            </NavLink>
          </nav>

          <div className="flex items-center gap-2">
            <NavLink
              to="/cart"
              aria-label={`Demo cart with ${cartCount} items`}
              className="inline-flex items-center justify-center gap-1.5 min-w-[44px] min-h-[44px] px-3 rounded-[12px] bg-[var(--card-muted)] border-2 border-[var(--border)] text-[var(--ink)] font-bold text-sm"
            >
              <ShoppingCart className="w-4 h-4" aria-hidden="true" />
              <span>{cartCount}</span>
            </NavLink>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] px-3 rounded-[12px] bg-[var(--card-muted)] border-2 border-[var(--border)] text-[var(--ink)] cursor-pointer"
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
        <div className="bg-[var(--sky-soft)] border-b-2 border-[var(--sky)] px-4 py-2 text-sm no-print">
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

      <footer className="max-w-[1100px] w-full mx-auto px-4 py-5 mt-6 border-t-2 border-[var(--border)] flex flex-col md:flex-row md:items-center justify-between gap-3 text-sm text-[var(--ink-muted)] no-print">
        <div>
          <strong className="text-[var(--ink)]">Mosaic Journeys</strong> — A concept built for a
          fellowship application. Sample protocols, not medical advice.
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => loadSampleJourney()}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-[12px] bg-[var(--card-muted)] border-2 border-[var(--border)] text-[var(--ink)] font-bold text-sm cursor-pointer"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            Try a sample journey
          </button>
          <button
            type="button"
            onClick={() => void resetEverything()}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-[12px] bg-[var(--card-muted)] border-2 border-[var(--border)] text-[var(--ink)] font-bold text-sm cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Reset everything
          </button>
        </div>
      </footer>

      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--card)] border-t-2 border-[var(--border)] h-[68px] grid grid-cols-4 px-1.5 py-1 no-print"
        aria-label="Mobile navigation"
      >
        <NavLink to="/home" className={bottomTabClass}>
          <Home className="w-5 h-5" aria-hidden="true" />
          <span>Home</span>
        </NavLink>
        <NavLink to="/journey" className={bottomTabClass}>
          <Sprout className="w-5 h-5" aria-hidden="true" />
          <span>Journey</span>
        </NavLink>
        <NavLink to="/checkup" className={bottomTabClass}>
          <Camera className="w-5 h-5" aria-hidden="true" />
          <span>Check-up</span>
        </NavLink>
        <NavLink to="/rewards" className={bottomTabClass}>
          <Gift className="w-5 h-5" aria-hidden="true" />
          <span>Rewards</span>
        </NavLink>
      </nav>

      <Toast />
    </div>
  );
}
