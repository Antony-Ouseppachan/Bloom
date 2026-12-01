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
    `flex flex-col items-center justify-center gap-0.5 min-h-[44px] rounded-[12px] text-xs font-semibold ${
      isActive ? 'bg-[var(--sky-soft)] text-[var(--sky)] font-bold' : 'text-[var(--ink-muted)]'
    }`;

  return (
    <div className="space-y-4 pb-20">
      <div className="rounded-[14px] px-4 py-2.5 border border-[var(--border)] bg-[var(--card-muted)] text-xs text-[var(--ink-muted)] flex flex-wrap items-center justify-between gap-2">
        <span>
          <strong className="text-[var(--ink)]">Be Bodywise</strong> · Draft protocol, to be
          validated by Be Bodywise specialists. Not medical advice.
        </span>
        <NavLink
          to="/be-bodywise/learn"
          className="inline-flex items-center gap-1 font-bold text-[var(--sky)] underline"
        >
          <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
          Myth or fact
        </NavLink>
      </div>

      <Outlet />

      {showTabs && !isOnboarding && (
        <nav
          aria-label="Be Bodywise journey"
          className="fixed bottom-0 left-0 right-0 z-40 glass-nav border-t-2 border-[var(--border)] h-[68px] grid grid-cols-4 px-2 py-1 max-w-[1100px] mx-auto md:rounded-t-[18px] no-print"
        >
          <NavLink to="/be-bodywise/today" className={tabClass}>
            <Sparkles className="w-5 h-5" aria-hidden="true" />
            <span>Today</span>
          </NavLink>
          <NavLink to="/be-bodywise/shelf" className={tabClass}>
            <Layers className="w-5 h-5" aria-hidden="true" />
            <span>Shelf</span>
          </NavLink>
          <NavLink to="/be-bodywise/progress" className={tabClass}>
            <Camera className="w-5 h-5" aria-hidden="true" />
            <span>Progress</span>
          </NavLink>
          <NavLink to="/be-bodywise/plan" className={tabClass}>
            <ClipboardList className="w-5 h-5" aria-hidden="true" />
            <span>Plan</span>
          </NavLink>
        </nav>
      )}
    </div>
  );
}
