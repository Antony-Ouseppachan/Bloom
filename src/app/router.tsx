import { lazy, Suspense } from 'react';
import { createHashRouter, Navigate } from 'react-router-dom';
import type { JourneyBrandId } from '@/data/brands/brandConfigs';
import { BrandLoaderGate } from '@/features/loaders/BrandLoaderGate';
import { AppLayout } from './Layout';

const CubeHomePage = lazy(() =>
  import('@/features/cube/CubeHomePage').then((m) => ({ default: m.CubeHomePage }))
);
const BrandLayout = lazy(() =>
  import('@/features/brandJourney/BrandLayout').then((m) => ({ default: m.BrandLayout }))
);
const BrandStartPage = lazy(() =>
  import('@/features/brandJourney/BrandStartPage').then((m) => ({ default: m.BrandStartPage }))
);
const BrandQuizPage = lazy(() =>
  import('@/features/brandJourney/BrandQuizPage').then((m) => ({ default: m.BrandQuizPage }))
);
const BrandBaselinePage = lazy(() =>
  import('@/features/brandJourney/BrandBaselinePage').then((m) => ({
    default: m.BrandBaselinePage
  }))
);
const BrandSpecialistPage = lazy(() =>
  import('@/features/brandJourney/BrandSpecialistPage').then((m) => ({
    default: m.BrandSpecialistPage
  }))
);
const BrandPlanPage = lazy(() =>
  import('@/features/brandJourney/BrandPlanPage').then((m) => ({ default: m.BrandPlanPage }))
);
const BrandShelfPage = lazy(() =>
  import('@/features/brandJourney/BrandShelfPage').then((m) => ({ default: m.BrandShelfPage }))
);
const BrandTodayPage = lazy(() =>
  import('@/features/brandJourney/BrandTodayPage').then((m) => ({ default: m.BrandTodayPage }))
);
const BrandProgressPage = lazy(() =>
  import('@/features/brandJourney/BrandProgressPage').then((m) => ({
    default: m.BrandProgressPage
  }))
);
const BeBodywiseLayout = lazy(() =>
  import('@/features/beBodywise/BeBodywiseLayout').then((m) => ({ default: m.BeBodywiseLayout }))
);
const BwStartPage = lazy(() =>
  import('@/features/beBodywise/BwStartPage').then((m) => ({ default: m.BwStartPage }))
);
const BwQuizPage = lazy(() =>
  import('@/features/beBodywise/BwQuizPage').then((m) => ({ default: m.BwQuizPage }))
);
const BwBaselinePage = lazy(() =>
  import('@/features/beBodywise/BwBaselinePage').then((m) => ({ default: m.BwBaselinePage }))
);
const BwSpecialistPage = lazy(() =>
  import('@/features/beBodywise/BwSpecialistPage').then((m) => ({ default: m.BwSpecialistPage }))
);
const BwPlanPage = lazy(() =>
  import('@/features/beBodywise/BwPlanPage').then((m) => ({ default: m.BwPlanPage }))
);
const BwShelfPage = lazy(() =>
  import('@/features/beBodywise/BwShelfPage').then((m) => ({ default: m.BwShelfPage }))
);
const BwTodayPage = lazy(() =>
  import('@/features/beBodywise/BwTodayPage').then((m) => ({ default: m.BwTodayPage }))
);
const BwProgressPage = lazy(() =>
  import('@/features/beBodywise/BwProgressPage').then((m) => ({ default: m.BwProgressPage }))
);
const BwLearnPage = lazy(() =>
  import('@/features/beBodywise/BwLearnPage').then((m) => ({ default: m.BwLearnPage }))
);
const RootLabsPage = lazy(() =>
  import('@/features/brands/RootLabsPage').then((m) => ({ default: m.RootLabsPage }))
);

function brandJourneyChildren(brandId: JourneyBrandId, rootElement?: React.ReactNode) {
  return [
    { index: true, element: rootElement ?? <BrandStartPage brandId={brandId} /> },
    { path: 'start', element: <BrandStartPage brandId={brandId} /> },
    { path: 'quiz', element: <BrandQuizPage brandId={brandId} /> },
    { path: 'baseline', element: <BrandBaselinePage brandId={brandId} /> },
    { path: 'specialist', element: <BrandSpecialistPage brandId={brandId} /> },
    { path: 'plan', element: <BrandPlanPage brandId={brandId} /> },
    { path: 'shelf', element: <BrandShelfPage brandId={brandId} /> },
    { path: 'today', element: <BrandTodayPage brandId={brandId} /> },
    { path: 'progress', element: <BrandProgressPage brandId={brandId} /> }
  ];
}
const HowItWorksPage = lazy(() =>
  import('@/features/brands/HowItWorksPage').then((m) => ({ default: m.HowItWorksPage }))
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
const CartPage = lazy(() =>
  import('@/features/cart/CartPage').then((m) => ({ default: m.CartPage }))
);
const BrandSheetPage = lazy(() =>
  import('@/features/brand/BrandSheetPage').then((m) => ({ default: m.BrandSheetPage }))
);

function PageLoader({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0f2a1b]" aria-busy="true" />}>
      {children}
    </Suspense>
  );
}

export const router = createHashRouter([
  {
    path: '/',
    element: (
      <PageLoader>
        <CubeHomePage />
      </PageLoader>
    )
  },
  {
    path: '/',
    element: <AppLayout />,
    children: [
      {
        path: 'man-matters',
        element: (
          <PageLoader>
            <BrandLoaderGate loaderId="man-matters">
              <BrandLayout brandId="man-matters" />
            </BrandLoaderGate>
          </PageLoader>
        ),
        children: brandJourneyChildren('man-matters')
      },
      {
        path: 'be-bodywise',
        element: (
          <PageLoader>
            <BrandLoaderGate loaderId="be-bodywise">
              <BeBodywiseLayout />
            </BrandLoaderGate>
          </PageLoader>
        ),
        children: [
          { index: true, element: <BwStartPage /> },
          { path: 'start', element: <BwStartPage /> },
          { path: 'quiz', element: <BwQuizPage /> },
          { path: 'baseline', element: <BwBaselinePage /> },
          { path: 'specialist', element: <BwSpecialistPage /> },
          { path: 'plan', element: <BwPlanPage /> },
          { path: 'shelf', element: <BwShelfPage /> },
          { path: 'today', element: <BwTodayPage /> },
          { path: 'progress', element: <BwProgressPage /> },
          { path: 'learn', element: <BwLearnPage /> }
        ]
      },
      {
        path: 'little-joys',
        element: (
          <PageLoader>
            <BrandLoaderGate loaderId="little-joys">
              <BrandLayout brandId="little-joys" />
            </BrandLoaderGate>
          </PageLoader>
        ),
        children: brandJourneyChildren('little-joys')
      },
      {
        path: 'root-labs',
        element: (
          <PageLoader>
            <BrandLoaderGate loaderId="root-labs">
              <BrandLayout brandId="root-labs" />
            </BrandLoaderGate>
          </PageLoader>
        ),
        children: brandJourneyChildren('root-labs', <RootLabsPage />)
      },
      {
        path: 'bloom',
        element: (
          <PageLoader>
            <BrandLoaderGate loaderId="bloom">
              <JourneyPage />
            </BrandLoaderGate>
          </PageLoader>
        )
      },
      {
        path: 'how',
        element: (
          <PageLoader>
            <BrandLoaderGate loaderId="how">
              <HowItWorksPage />
            </BrandLoaderGate>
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
      { path: '*', element: <Navigate to="/" replace /> }
    ]
  }
]);
