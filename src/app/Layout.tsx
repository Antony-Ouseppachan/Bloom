import { useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Moon, RotateCcw, Sparkles, Sun } from 'lucide-react';
import { BRAND } from '@/brand/constants';
import { Logo } from '@/brand/Logo';
import { useJourneyStore } from '@/store/useJourneyStore';
import { Toast } from '@/ui/Toast';

export function AppLayout() {
  const theme = useJourneyStore((s) => s.theme);
  const toggleTheme = useJourneyStore((s) => s.toggleTheme);
  const loadSampleJourney = useJourneyStore((s) => s.loadSampleJourney);
  const exitSampleJourney = useJourneyStore((s) => s.exitSampleJourney);
  const resetEverything = useJourneyStore((s) => s.resetEverything);
  const isSample = useJourneyStore((s) => Boolean(s.sampleData));
  const { pathname } = useLocation();
  const isHome = pathname === '/home' || pathname === '/';

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return (
    <div className="min-h-screen flex flex-col pb-8 relative">
      <div className="film-grain" aria-hidden="true" />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-[var(--green-btn)] focus:text-white focus:px-4 focus:py-2 focus:rounded-[10px] focus:font-bold"
      >
        Skip to main content
      </a>

      <div className="w-full max-w-[1100px] mx-auto px-4 pt-4 pb-1 flex items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-3">
          <NavLink
            to="/home"
            aria-label={`${BRAND.name} Home`}
            className="inline-flex items-center min-h-[44px] px-1 rounded-[12px]"
          >
            <Logo variant="horizontal" size="md" animated />
          </NavLink>
          {!isHome && (
            <NavLink
              to="/home"
              className="text-sm font-bold text-[var(--ink-muted)] hover:text-[var(--ink)] min-h-[44px] inline-flex items-center px-2"
            >
              ← Home
            </NavLink>
          )}
        </div>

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

      <footer className="max-w-[1100px] w-full mx-auto px-4 py-5 mt-6 border-t-2 border-[var(--border)] flex flex-col md:flex-row md:items-center justify-between gap-3 text-sm text-[var(--ink-muted)] no-print">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>
            <strong className="text-[var(--ink)]">{BRAND.footerLockup}</strong> · {BRAND.disclaimer}
          </span>
          <NavLink to="/brand" className="underline hover:text-[var(--ink)]">
            Brand sheet
          </NavLink>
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

      <Toast />
    </div>
  );
}
