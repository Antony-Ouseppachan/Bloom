import { lazy, Suspense } from 'react';
import { createHashRouter, Navigate } from 'react-router-dom';
import { AppLayout } from './Layout';

const HomePage = lazy(() =>
  import('@/features/home/HomePage').then((m) => ({ default: m.HomePage }))
);
const BrandsHubPage = lazy(() =>
  import('@/features/brands/BrandsPage').then((m) => ({ default: m.BrandsHubPage }))
);
const BrandDetailPage = lazy(() =>
  import('@/features/brands/BrandsPage').then((m) => ({ default: m.BrandDetailPage }))
);
const QuizPage = lazy(() =>
  import('@/features/quiz/QuizPage').then((m) => ({ default: m.QuizPage }))
);
const PlanPage = lazy(() =>
  import('@/features/plan/PlanPage').then((m) => ({ default: m.PlanPage }))
);
const JourneyPage = lazy(() =>
  import('@/features/journey/JourneyPage').then((m) => ({ default: m.JourneyPage }))
);
const CheckupPage = lazy(() =>
  import('@/features/checkup/CheckupPage').then((m) => ({ default: m.CheckupPage }))
);
const RewardsPage = lazy(() =>
  import('@/features/rewards/RewardsPage').then((m) => ({ default: m.RewardsPage }))
);
const BrandSheetPage = lazy(() =>
  import('@/features/brand/BrandSheetPage').then((m) => ({ default: m.BrandSheetPage }))
);
const CartPage = lazy(() =>
  import('@/features/cart/CartPage').then((m) => ({ default: m.CartPage }))
);

function PageLoader({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-[var(--ink-muted)] font-semibold">Loading…</div>
      }
    >
      {children}
    </Suspense>
  );
}

export const router = createHashRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <Navigate to="/home" replace /> },
      {
        path: 'home',
        element: (
          <PageLoader>
            <HomePage />
          </PageLoader>
        )
      },
      {
        path: 'brands',
        element: (
          <PageLoader>
            <BrandsHubPage />
          </PageLoader>
        )
      },
      {
        path: 'man-matters',
        element: (
          <PageLoader>
            <BrandDetailPage brandId="man-matters" />
          </PageLoader>
        )
      },
      {
        path: 'be-bodywise',
        element: (
          <PageLoader>
            <BrandDetailPage brandId="be-bodywise" />
          </PageLoader>
        )
      },
      {
        path: 'little-joys',
        element: (
          <PageLoader>
            <BrandDetailPage brandId="little-joys" />
          </PageLoader>
        )
      },
      {
        path: 'root-labs',
        element: (
          <PageLoader>
            <BrandDetailPage brandId="root-labs" />
          </PageLoader>
        )
      },
      {
        path: 'quiz',
        element: (
          <PageLoader>
            <QuizPage />
          </PageLoader>
        )
      },
      {
        path: 'plan',
        element: (
          <PageLoader>
            <PlanPage />
          </PageLoader>
        )
      },
      {
        path: 'journey',
        element: (
          <PageLoader>
            <JourneyPage />
          </PageLoader>
        )
      },
      {
        path: 'checkup',
        element: (
          <PageLoader>
            <CheckupPage />
          </PageLoader>
        )
      },
      {
        path: 'rewards',
        element: (
          <PageLoader>
            <RewardsPage />
          </PageLoader>
        )
      },
      {
        path: 'cart',
        element: (
          <PageLoader>
            <CartPage />
          </PageLoader>
        )
      },
      {
        path: 'brand',
        element: (
          <PageLoader>
            <BrandSheetPage />
          </PageLoader>
        )
      },
      { path: '*', element: <Navigate to="/home" replace /> }
    ]
  }
]);
