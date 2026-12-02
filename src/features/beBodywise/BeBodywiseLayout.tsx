import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Camera, ClipboardList, Layers, Lock, Sparkles } from 'lucide-react';
import { useBeBodywiseStore } from '@/store/useBeBodywiseStore';
import { Button, Card, Chip } from '@/ui';
import { SpecialistLiveChat } from './SpecialistLiveChat';

export function BeBodywiseLayout() {
  const profile = useBeBodywiseStore((s) => s.profile);
  const plan = useBeBodywiseStore((s) => s.plan);
  const hasFaceReference = useBeBodywiseStore((s) => s.hasFaceReference);
  const checkups = useBeBodywiseStore((s) => s.checkups);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const hasBaselinePhoto = hasFaceReference && checkups.length > 0;
  const isUnlockedRoute =
    pathname === '/be-bodywise' ||
    pathname === '/be-bodywise/start' ||
    pathname === '/be-bodywise/learn';
  const locked = !isUnlockedRoute && !hasBaselinePhoto;

  const showTabs = Boolean(profile && plan && !plan.safetyGate.blocked && hasBaselinePhoto);
  const isOnboarding =
    pathname === '/be-bodywise' ||
    pathname === '/be-bodywise/start' ||
    pathname === '/be-bodywise/quiz' ||
    pathname === '/be-bodywise/baseline' ||
    pathname === '/be-bodywise/specialist';

  const tabClass = ({ isActive }: { isActive: boolean }) =>
    `flex flex-col items-center justify-center gap-0.5 min-h-[44px] rounded-full text-[11px] font-bold transition-all ${
      isActive
        ? 'bg-[var(--green-btn)] text-white shadow-sm'
        : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
    }`;

  return (
    <div className={`space-y-6 ${showTabs && !isOnboarding ? 'pb-24' : 'pb-6'}`}>
      {locked ? (
        <Card className="max-w-[560px] mx-auto text-center space-y-4">
          <div className="flex justify-center">
            <Chip tone="warn">
              <Lock className="w-3.5 h-3.5 mr-1 inline" aria-hidden="true" />
              Photo required
            </Chip>
          </div>
          <h1 className="text-2xl font-extrabold m-0">Baseline photo required to unlock</h1>
          <p className="text-sm text-[var(--ink-muted)] m-0">
            Take your Week 0 &amp; profile photo in setup to unlock your routine, shelf, specialist
            chat, and progress tracking.
          </p>
          <Button type="button" onClick={() => navigate('/be-bodywise/start')}>
            Take baseline photo
          </Button>
        </Card>
      ) : (
        <Outlet />
      )}

      {showTabs && !isOnboarding && (
        <>
          <SpecialistLiveChat />
          <div className="fixed bottom-4 left-0 right-0 z-40 px-4 no-print pointer-events-none">
            <nav
              aria-label="Be Bodywise journey"
              className="pointer-events-auto glass-nav border-[1.5px] border-[var(--border)] shadow-[var(--shadow-lifted)] rounded-full h-[54px] grid grid-cols-4 p-1 gap-1 max-w-[420px] mx-auto"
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
        </>
      )}
    </div>
  );
}
