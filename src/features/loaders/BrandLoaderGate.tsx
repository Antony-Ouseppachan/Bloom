import { lazy, Suspense, useCallback, useState, type ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';
import type { CubeFaceId } from '@/data/cube';

const ManMattersLoader = lazy(() =>
  import('./ManMattersLoader').then((m) => ({ default: m.ManMattersLoader }))
);
const BeBodywiseLoader = lazy(() =>
  import('./BeBodywiseLoader').then((m) => ({ default: m.BeBodywiseLoader }))
);
const LittleJoysLoader = lazy(() =>
  import('./LittleJoysLoader').then((m) => ({ default: m.LittleJoysLoader }))
);
const RootLabsLoader = lazy(() =>
  import('./RootLabsLoader').then((m) => ({ default: m.RootLabsLoader }))
);
const BloomLoader = lazy(() => import('./BloomLoader').then((m) => ({ default: m.BloomLoader })));
const HowLoader = lazy(() => import('./HowLoader').then((m) => ({ default: m.HowLoader })));

function hasSeenLoader(id: string): boolean {
  try {
    return window.sessionStorage.getItem(`bloom-loader-${id}`) === '1';
  } catch {
    return false;
  }
}

function markLoaderSeen(id: string): void {
  try {
    window.sessionStorage.setItem(`bloom-loader-${id}`, '1');
  } catch {
    // Ignore
  }
}

export function BrandLoaderGate({
  loaderId,
  children
}: {
  loaderId: CubeFaceId;
  children: ReactNode;
}) {
  const prefersReduced = Boolean(useReducedMotion());
  const [isRepeat] = useState(() => hasSeenLoader(loaderId));
  const [done, setDone] = useState(false);

  const handleDone = useCallback(() => {
    markLoaderSeen(loaderId);
    setDone(true);
  }, [loaderId]);

  if (!done) {
    const props = { onDone: handleDone, reducedMotion: prefersReduced, isRepeat };
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-[#0f2a1b]" />}>
        {loaderId === 'man-matters' && <ManMattersLoader {...props} />}
        {loaderId === 'be-bodywise' && <BeBodywiseLoader {...props} />}
        {loaderId === 'little-joys' && <LittleJoysLoader {...props} />}
        {loaderId === 'root-labs' && <RootLabsLoader {...props} />}
        {loaderId === 'bloom' && <BloomLoader {...props} />}
        {loaderId === 'how' && <HowLoader {...props} />}
      </Suspense>
    );
  }

  return <>{children}</>;
}
