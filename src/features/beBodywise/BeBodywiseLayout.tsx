import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, Camera, ClipboardList, Layers, Sparkles, Trash2 } from 'lucide-react';
import { useBeBodywiseStore } from '@/store/useBeBodywiseStore';
import { Button, Card } from '@/ui';

export function BeBodywiseLayout() {
  const profile = useBeBodywiseStore((s) => s.profile);
  const plan = useBeBodywiseStore((s) => s.plan);
  const gender = useBeBodywiseStore((s) => s.gender);
  const age = useBeBodywiseStore((s) => s.age);
  const isAdult = useBeBodywiseStore((s) => s.isAdult);
  const resetBeBodywise = useBeBodywiseStore((s) => s.resetBeBodywise);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [countdown, setCountdown] = useState(5);

  const hasProfile = Boolean(profile || gender || age !== null || isAdult !== null);
  const showTabs = Boolean(profile && plan && !plan.safetyGate.blocked);
  const isOnboarding =
    pathname === '/be-bodywise' ||
    pathname === '/be-bodywise/start' ||
    pathname === '/be-bodywise/quiz' ||
    pathname === '/be-bodywise/baseline' ||
    pathname === '/be-bodywise/specialist';

  useEffect(() => {
    if (!confirmOpen) return;
    setCountdown(5);
    const interval = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [confirmOpen]);

  useEffect(() => {
    if (!confirmOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfirmOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmOpen]);

  const handleConfirmDelete = async () => {
    await resetBeBodywise();
    setConfirmOpen(false);
    navigate('/be-bodywise/start');
  };

  const tabClass = ({ isActive }: { isActive: boolean }) =>
    `flex flex-col items-center justify-center gap-0.5 min-h-[44px] rounded-full text-[11px] font-bold transition-all ${
      isActive
        ? 'bg-[var(--green-btn)] text-white shadow-sm'
        : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
    }`;

  return (
    <div className="space-y-6 pb-6">
      <div className="max-w-[680px] mx-auto px-1 text-xs flex items-center justify-end gap-4">
        <NavLink
          to="/be-bodywise/learn"
          className="inline-flex items-center gap-1 font-semibold text-[var(--green-btn)] dark:text-[var(--green-light)] hover:underline"
        >
          <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
          Myth or fact
        </NavLink>

        {hasProfile && (
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="inline-flex items-center gap-1 font-semibold text-[#c92a2a] dark:text-[#ff8787] hover:underline cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            Delete profile
          </button>
        )}
      </div>

      <Outlet />

      {showTabs && !isOnboarding && (
        <div className="px-4 pt-2 no-print">
          <nav
            aria-label="Be Bodywise journey"
            className="glass-nav border-[1.5px] border-[var(--border)] shadow-[var(--shadow-lifted)] rounded-full h-[54px] grid grid-cols-4 p-1 gap-1 max-w-[420px] mx-auto"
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

      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs"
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
              <Button type="button" variant="secondary" onClick={() => setConfirmOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="danger"
                disabled={countdown > 0}
                onClick={() => void handleConfirmDelete()}
              >
                {countdown > 0 ? `Confirm delete (${countdown}s)` : 'Confirm delete'}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
