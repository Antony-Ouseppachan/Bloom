import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent
} from 'react';
import { useReducedMotion } from 'motion/react';
import { CUBE_FACES, getCubeFace, type CubeFace, type CubeFaceId } from '@/data/cube';
import { clampPitch, nearestFace, shortestAngleDelta } from '@/domain/cube/cubeMath';
import { computeStreak } from '@/domain/streak/streakEngine';
import { useActiveJourney } from '@/store/useJourneyStore';
import { BrandCardMotif } from '@/ui/BrandCardMotif';
import type { BrandConfig } from '@/data/schemas';

export interface BloomCubeProps {
  initialFace?: CubeFaceId;
  divingFace: CubeFaceId | null;
  onSelectFace: (face: CubeFace) => void;
}

function supports3DAndCapable(): boolean {
  if (typeof window === 'undefined') return true;
  const lowCores =
    typeof navigator !== 'undefined' &&
    typeof navigator.hardwareConcurrency === 'number' &&
    navigator.hardwareConcurrency <= 2;
  if (lowCores) return false;
  if (typeof CSS !== 'undefined' && typeof CSS.supports === 'function') {
    return CSS.supports('transform-style', 'preserve-3d');
  }
  return true;
}

export function BloomCube({
  initialFace = 'man-matters',
  divingFace,
  onSelectFace
}: BloomCubeProps) {
  const prefersReduced = useReducedMotion();
  const canUse3D = !prefersReduced && supports3DAndCapable();

  const activeJourney = useActiveJourney();
  const streakStats = computeStreak(activeJourney.profile?.startDate, activeJourney.log);

  const initial = getCubeFace(initialFace);
  const [rot, setRot] = useState({ yaw: initial.targetYaw - 14, pitch: initial.targetPitch - 8 });
  const [activeId, setActiveId] = useState<CubeFaceId>(initialFace);
  const [hoveredId, setHoveredId] = useState<CubeFaceId | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    vx: number;
    vy: number;
    moved: boolean;
  } | null>(null);

  const interactedRef = useRef(false);
  const rotRef = useRef(rot);
  rotRef.current = rot;

  // Idle slow rotation until first interaction
  useEffect(() => {
    if (!canUse3D || divingFace) return;
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!interactedRef.current && !dragRef.current && !document.hidden) {
        const nextYaw = rotRef.current.yaw + dt * 10;
        const nextPitch = rotRef.current.pitch;
        setRot({ yaw: nextYaw, pitch: nextPitch });
        setActiveId(nearestFace(nextYaw, nextPitch));
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [canUse3D, divingFace]);

  // Snap to target face when diving
  useEffect(() => {
    if (!divingFace) return;
    const face = getCubeFace(divingFace);
    const dy = shortestAngleDelta(rotRef.current.yaw, face.targetYaw);
    setRot({ yaw: rotRef.current.yaw + dy, pitch: face.targetPitch });
    setActiveId(divingFace);
  }, [divingFace]);

  const snapToNearest = useCallback((yaw: number, pitch: number) => {
    const faceId = nearestFace(yaw, pitch);
    const target = getCubeFace(faceId);
    const dy = shortestAngleDelta(yaw, target.targetYaw);
    setRot({ yaw: yaw + dy, pitch: target.targetPitch });
    setActiveId(faceId);
  }, []);

  const rotateToFace = useCallback((faceId: CubeFaceId) => {
    interactedRef.current = true;
    const target = getCubeFace(faceId);
    const dy = shortestAngleDelta(rotRef.current.yaw, target.targetYaw);
    setRot({ yaw: rotRef.current.yaw + dy, pitch: target.targetPitch });
    setActiveId(faceId);
  }, []);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!canUse3D || divingFace) return;
    interactedRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      vx: 0,
      vy: 0,
      moved: false
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.lastX;
    const dy = e.clientY - d.lastY;
    if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > 6) {
      d.moved = true;
    }
    d.lastX = e.clientX;
    d.lastY = e.clientY;
    d.vx = dx;
    d.vy = dy;

    const nextYaw = rotRef.current.yaw + dx * 0.45;
    const nextPitch = clampPitch(rotRef.current.pitch - dy * 0.45);
    setRot({ yaw: nextYaw, pitch: nextPitch });
    setActiveId(nearestFace(nextYaw, nextPitch));
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    dragRef.current = null;
    setIsDragging(false);
    if (d.moved) {
      const inertiaYaw = rotRef.current.yaw + d.vx * 2.2;
      const inertiaPitch = clampPitch(rotRef.current.pitch - d.vy * 2.2);
      snapToNearest(inertiaYaw, inertiaPitch);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const sideOrder: CubeFaceId[] = ['man-matters', 'be-bodywise', 'little-joys', 'root-labs'];
    const currentIdx = sideOrder.indexOf(activeId);

    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = sideOrder[(currentIdx + 1) % sideOrder.length] ?? 'man-matters';
      rotateToFace(next);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev =
        sideOrder[(currentIdx - 1 + sideOrder.length) % sideOrder.length] ?? 'man-matters';
      rotateToFace(prev);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      rotateToFace('bloom');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      rotateToFace('how');
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelectFace(getCubeFace(activeId));
    }
  };

  // Fallback 3x2 calm tile selector for reduced-motion / low-power / no-3D
  if (!canUse3D) {
    return (
      <div className="w-full max-w-[780px] mx-auto space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {CUBE_FACES.map((face) => (
            <button
              key={face.id}
              type="button"
              onClick={() => onSelectFace(face)}
              className="text-left p-4 rounded-[18px] border border-white/15 bg-[#17251d]/90 text-[#eef6f0] hover:border-[var(--green-light)] transition-colors cursor-pointer min-h-[112px] flex flex-col justify-between"
              style={{ borderTop: `4px solid ${face.accent}` }}
            >
              <div>
                <div className="text-base font-extrabold">{face.name}</div>
                <div className="text-xs text-[#b0c4b6] mt-0.5">{face.descriptor}</div>
              </div>
              {face.id === 'bloom' && activeJourney.profile && (
                <div className="text-xs font-bold text-[#6fd67f]">
                  {streakStats.doneCount} days · {streakStats.stageLabel}
                </div>
              )}
              {face.status === 'coming-soon' && (
                <div className="text-[11px] font-bold text-[#6fd67f]">Coming soon</div>
              )}
            </button>
          ))}
        </div>
      </div>
    );
  }

  const activeFaceObj = getCubeFace(activeId);
  const activeIndex = CUBE_FACES.findIndex((f) => f.id === activeId) + 1;

  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      {/* Screen-reader live announcement */}
      <div className="sr-only" aria-live="polite">
        {`${activeFaceObj.name}, face ${activeIndex} of 6. ${activeFaceObj.descriptor}. Press Enter to open.`}
      </div>

      {/* Visually hidden accessible navigation list */}
      <nav aria-label="Cube destinations" className="sr-only">
        <ul>
          {CUBE_FACES.map((face) => (
            <li key={face.id}>
              <button type="button" onClick={() => onSelectFace(face)}>
                {face.name} — {face.descriptor}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {/* 3D Scene */}
      {/* eslint-disable jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/no-noninteractive-tabindex */}
      <div
        role="application"
        tabIndex={0}
        aria-label="Bloom 3D navigation cube. Use arrow keys to rotate between faces and Enter to open."
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative flex items-center justify-center touch-none cursor-grab active:cursor-grabbing focus-visible:ring-4 focus-visible:ring-[#6fd67f] rounded-3xl"
        style={{
          width: 'clamp(220px, 52vmin, 440px)',
          height: 'clamp(220px, 52vmin, 440px)',
          perspective: '1200px'
        }}
      >
        {/* eslint-enable jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/no-noninteractive-tabindex */}
        <div
          className="relative w-full h-full"
          style={{
            transformStyle: 'preserve-3d',
            transform: divingFace
              ? `scale(2.6) rotateX(${rot.pitch}deg) rotateY(${rot.yaw}deg)`
              : `rotateX(${rot.pitch}deg) rotateY(${rot.yaw}deg)`,
            transition: isDragging
              ? 'none'
              : divingFace
                ? 'transform 580ms cubic-bezier(.2,.8,.2,1)'
                : 'transform 520ms cubic-bezier(.2,.8,.2,1)',
            ['--cube-half' as string]: 'calc(clamp(220px, 52vmin, 440px) / 2)'
          }}
        >
          {CUBE_FACES.map((face) => {
            const isHovered = hoveredId === face.id && !isDragging;
            const zOffset = isHovered ? 'calc(var(--cube-half) + 12px)' : 'var(--cube-half)';
            const isBrand = ['man-matters', 'be-bodywise', 'little-joys', 'root-labs'].includes(
              face.id
            );

            return (
              <button
                key={face.id}
                type="button"
                onPointerEnter={() => setHoveredId(face.id)}
                onPointerLeave={() => setHoveredId(null)}
                onClick={() => {
                  if (dragRef.current?.moved) return;
                  onSelectFace(face);
                }}
                aria-label={`${face.name}: ${face.descriptor}`}
                className="absolute inset-0 rounded-[24px] p-5 flex flex-col justify-between text-left border border-white/20 text-[#eef6f0] overflow-hidden cursor-pointer"
                style={{
                  backfaceVisibility: 'hidden',
                  transform: `${face.faceTransform} translateZ(${zOffset})`,
                  transition: 'transform 220ms cubic-bezier(.2,.8,.2,1)',
                  background: `linear-gradient(145deg, ${face.accent}cc 0%, #0f2a1be6 100%)`,
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22)'
                }}
              >
                {/* Specular sheen */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-35"
                  style={{
                    background: `radial-gradient(circle at ${50 + rot.yaw * 0.25}% ${30 - rot.pitch * 0.25}%, rgba(255,255,255,0.28), transparent 60%)`
                  }}
                />

                <div className="relative flex items-start justify-between gap-2 w-full">
                  <span
                    className="inline-block w-8 h-1.5 rounded-full"
                    style={{ backgroundColor: face.accent }}
                  />
                  {isBrand && (
                    <BrandCardMotif brandId={face.id as BrandConfig['id']} accent="#eef6f0" />
                  )}
                </div>

                <div className="relative">
                  {face.id === 'bloom' && activeJourney.profile && (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#2fb34a]/25 border border-[#6fd67f]/50 text-xs font-bold text-[#6fd67f] mb-2">
                      <span className="w-2 h-2 rounded-full bg-[#6fd67f] animate-pulse" />
                      {streakStats.doneCount} days · {streakStats.stageLabel}
                    </div>
                  )}
                  {face.status === 'coming-soon' && (
                    <div className="text-xs font-bold text-[#6fd67f] mb-1">Coming soon</div>
                  )}
                  <div className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                    {face.name}
                  </div>
                  <div className="text-sm text-[#d2e4d8] mt-1 font-medium">{face.descriptor}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Soft green floor shadow */}
      <div
        aria-hidden="true"
        className="mt-6 w-48 h-6 rounded-full blur-xl opacity-50 pointer-events-none"
        style={{ background: 'radial-gradient(circle, #2fb34a, transparent 70%)' }}
      />
    </div>
  );
}
