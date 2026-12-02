import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Camera, ClipboardList, Layers, Sparkles } from 'lucide-react';
import { BRAND_JOURNEY_CONFIGS, type JourneyBrandId } from '@/data/brands/brandConfigs';
import { useBrandStore } from '@/store/useBrandStore';
import { BrandLiveChat } from './BrandLiveChat';

export function BrandLayout({ brandId }: { brandId: JourneyBrandId }) {
  const cfg = BRAND_JOURNEY_CONFIGS[brandId];
  const slice = useBrandStore((s) => s.brands[brandId]);
  const { pathname } = useLocation();

  const showTabs = Boolean(slice.profile && slice.plan && !slice.plan.safetyGate.blocked);
  const isOnboarding =
    pathname === cfg.basePath ||
    pathname === `${cfg.basePath}/start` ||
    pathname === `${cfg.basePath}/quiz` ||
    pathname === `${cfg.basePath}/baseline` ||
    pathname === `${cfg.basePath}/specialist`;

  const tabClass = ({ isActive }: { isActive: boolean }) =>
    `flex flex-col items-center justify-center gap-0.5 min-h-[44px] rounded-full text-[11px] font-bold transition-all ${
      isActive
        ? 'bg-[var(--green-btn)] text-white shadow-sm'
        : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
    }`;

  return (
    <div className={`space-y-6 ${showTabs && !isOnboarding ? 'pb-24' : 'pb-6'}`}>
      <Outlet />

      {showTabs && !isOnboarding && (
        <>
          <BrandLiveChat brandId={brandId} />
          <div className="fixed bottom-4 left-0 right-0 z-40 px-4 no-print pointer-events-none">
          <nav
            aria-label={`${cfg.name} journey`}
            className="pointer-events-auto glass-nav border-[1.5px] border-[var(--border)] shadow-[var(--shadow-lifted)] rounded-full h-[54px] grid grid-cols-4 p-1 gap-1 max-w-[420px] mx-auto"
          >
            <NavLink to={`${cfg.basePath}/today`} className={tabClass}>
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Today</span>
            </NavLink>
            <NavLink to={`${cfg.basePath}/shelf`} className={tabClass}>
              <Layers className="w-4 h-4" aria-hidden="true" />
              <span>Shelf</span>
            </NavLink>
            <NavLink to={`${cfg.basePath}/progress`} className={tabClass}>
              <Camera className="w-4 h-4" aria-hidden="true" />
              <span>Progress</span>
            </NavLink>
            <NavLink to={`${cfg.basePath}/plan`} className={tabClass}>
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
