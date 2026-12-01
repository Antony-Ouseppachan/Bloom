import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { BookOpen, Camera, ClipboardList, Layers, Sparkles } from 'lucide-react';
import { useBeBodywiseStore } from '@/store/useBeBodywiseStore';

export function BeBodywiseLayout() {
  const profile = useBeBodywiseStore((s) => s.profile);
  const plan = useBeBodywiseStore((s) => s.plan);
  const { pathname } = useLocation();

  const showTabs = Boolean(profile && plan && !plan.safetyGate.blocked);
  const isOnboarding =
    pathname === '/be-bodywise' ||
    pathname === '/be-bodywise/start' ||
    pathname === '/be-bodywise/quiz' ||
    pathname === '/be-bodywise/baseline';

  const tabClass = ({ isActive }: { isActive: boolean }) =>
    `flex flex-col items-center justify-center gap-0.5 min-h-[44px] rounded-full text-[11px] font-bold transition-all ${
      isActive
        ? 'bg-[var(--green-btn)] text-white shadow-sm'
        : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
    }`;

  return (
    <div className="space-y-5 pb-24">
      <div className="rounded-full px-4 py-2 border border-[var(--border)] bg-[var(--card-muted)]/80 text-xs text-[var(--ink-muted)] flex flex-wrap items-center justify-between gap-2">
        <span>
          <strong className="text-[var(--ink)]">be bodywise</strong> · Draft protocol, to be
          validated by Be Bodywise specialists. Not medical advice.
        </span>
        <NavLink
          to="/be-bodywise/learn"
          className="inline-flex items-center gap-1 font-bold text-[var(--green-btn)] dark:text-[var(--green-light)] hover:underline"
        >
          <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
          Myth or fact
        </NavLink>
      </div>

      <Outlet />

      {showTabs && !isOnboarding && (
        <div className="fixed bottom-4 left-0 right-0 z-40 px-4 pointer-events-none no-print">
          <nav
            aria-label="Be Bodywise journey"
            className="pointer-events-auto glass-nav border-[1.5px] border-[var(--border)] shadow-[var(--shadow-lifted)] rounded-full h-[60px] grid grid-cols-4 p-1.5 gap-1 max-w-[440px] mx-auto"
          >
            <NavLink to="/be-bodywise/today" className={tabClass}>
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Today</span>
            </NavLink>
            <NavLink to="/be-bodywise/shelf" className={tabClass}>
              <Layers className="w-4 h-4" aria-hidden="true" />
              <span>Shelf</span>
            </NavLink>
            <NavLink to="/be-bodywise/progress" className={tabClass}>
              <Camera className="w-4 h-4" aria-hidden="true" />
              <span>Progress</span>
            </NavLink>
            <NavLink to="/be-bodywise/plan" className={tabClass}>
              <ClipboardList className="w-4 h-4" aria-hidden="true" />
              <span>Plan</span>
            </NavLink>
          </nav>
        </div>
      )}
    </div>
  );
}
