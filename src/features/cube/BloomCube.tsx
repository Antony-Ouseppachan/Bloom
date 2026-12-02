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
import {
  clampPitch,
  faceVisibilityZ,
  nearestFace,
  shortestAngleDelta
} from '@/domain/cube/cubeMath';
import { computeStreak } from '@/domain/streak/streakEngine';
import { ProfileAvatar } from '@/features/checkup/face/ProfileAvatar';
import { useBeBodywiseStore } from '@/store/useBeBodywiseStore';
import { useBrandStore } from '@/store/useBrandStore';
import { useActiveJourney } from '@/store/useJourneyStore';
import { usePetalsStore } from '@/store/usePetalsStore';

export interface BloomCubeProps {
  initialFace?: CubeFaceId;
  divingFace: CubeFaceId | null;
  assembling?: boolean;
  onSelectFace: (face: CubeFace) => void;
  onOpenStore?: () => void;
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

type PhysicsMode = 'idle' | 'dragging' | 'coasting' | 'spring' | 'settled';

export function BloomCube({
  initialFace = 'man-matters',
  divingFace,
  assembling = false,
  onSelectFace,
  onOpenStore
}: BloomCubeProps) {
  const prefersReduced = useReducedMotion();
  const canUse3D = !prefersReduced && supports3DAndCapable();

  const activeJourney = useActiveJourney();
  const streakStats = computeStreak(activeJourney.profile?.startDate, activeJourney.log);
  const bwSlice = useBeBodywiseStore((s) => s);
  const brandSlices = useBrandStore((s) => s.brands);
  const spentPetals = usePetalsStore((s) => s.spentPetals);
  const totalEarnedPetals =
    bwSlice.petals +
    Object.values(brandSlices).reduce((sum, s) => sum + (s?.petals ?? 0), 0) +
    activeJourney.seeds.balance;
  const availablePetals = Math.max(0, totalEarnedPetals - spentPetals);

  const activeBrandStreaks = [
    ...(bwSlice.profile
      ? [
          {
            id: 'be-bodywise' as const,
            name: 'Be Bodywise',
            streak: computeStreak(bwSlice.startDate, bwSlice.log).streak
          }
        ]
      : []),
    ...(['man-matters', 'little-joys', 'root-labs'] as const).flatMap((id) => {
      const slice = brandSlices[id];
      if (!slice?.profile) return [];
      return [
        {
          id,
          name: getCubeFace(id).name,
          streak: computeStreak(slice.startDate, slice.log).streak
        }
      ];
    })
  ];

  const getBrandStreakBadge = (faceId: CubeFaceId): string | null => {
    if (faceId === 'bloom' && activeJourney.profile) {
      return `${streakStats.streak}d streak · ${streakStats.stageLabel}`;
    }
    if (faceId === 'be-bodywise' && bwSlice.profile) {
      const s = computeStreak(bwSlice.startDate, bwSlice.log);
      return `${s.streak}d streak`;
    }
    if (faceId === 'man-matters' || faceId === 'little-joys' || faceId === 'root-labs') {
      const slice = brandSlices[faceId];
      if (slice?.profile) {
        const s = computeStreak(slice.startDate, slice.log);
        return `${s.streak}d streak`;
      }
    }
    return null;
  };

  const initial = getCubeFace(initialFace);
  const [rot, setRot] = useState({ yaw: initial.targetYaw - 14, pitch: initial.targetPitch - 8 });
  const [activeId, setActiveId] = useState<CubeFaceId>(initialFace);
  const [hoveredId, setHoveredId] = useState<CubeFaceId | null>(null);
  const hoveredRef = useRef<CubeFaceId | null>(null);
  hoveredRef.current = hoveredId;
  const [isDragging, setIsDragging] = useState(false);

  const physRef = useRef({
    mode: 'idle' as PhysicsMode,
    yaw: initial.targetYaw - 14,
    pitch: initial.targetPitch - 8,
    vyaw: 0, // deg/s
    vpitch: 0, // deg/s
    targetYaw: initial.targetYaw,
    targetPitch: initial.targetPitch
  });

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    lastTime: number;
    moved: boolean;
  } | null>(null);

  const [stretchDone, setStretchDone] = useState(!assembling);

  useEffect(() => {
    if (!assembling) {
      setStretchDone(true);
      return;
    }
    setStretchDone(false);
    const t = setTimeout(() => setStretchDone(true), 1550);
    return () => clearTimeout(t);
  }, [assembling]);

  // Unified rAF physics loop: idle rotation -> inertia coasting -> damped spring snap
  useEffect(() => {
    if (!canUse3D || divingFace || assembling) return;
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000));
      last = now;
      const p = physRef.current;

      if (!document.hidden && p.mode !== 'dragging' && p.mode !== 'settled') {
        if (p.mode === 'idle' && !hoveredRef.current) {
          p.yaw += dt * 11;
          setRot({ yaw: p.yaw, pitch: p.pitch });
          setActiveId(nearestFace(p.yaw, p.pitch));
        } else if (p.mode === 'coasting') {
          const friction = Math.exp(-5.4 * dt);
          p.vyaw *= friction;
          p.vpitch *= friction;
          p.yaw += p.vyaw * dt;
          p.pitch = clampPitch(p.pitch + p.vpitch * dt);

          // Bounce softly off ±90 pitch bounds
          if (p.pitch === 90 || p.pitch === -90) {
            p.vpitch *= -0.25;
          }

          setRot({ yaw: p.yaw, pitch: p.pitch });
          const faceId = nearestFace(p.yaw, p.pitch);
          setActiveId(faceId);

          if (Math.hypot(p.vyaw, p.vpitch) < 28) {
            const target = getCubeFace(faceId);
            p.targetYaw = p.yaw + shortestAngleDelta(p.yaw, target.targetYaw);
            p.targetPitch = target.targetPitch;
            p.mode = 'spring';
          }
        } else if (p.mode === 'spring') {
          const stiffness = 260;
          const damping = 28;
          const dy = p.targetYaw - p.yaw;
          const dp = p.targetPitch - p.pitch;

          const ay = stiffness * dy - damping * p.vyaw;
          const ap = stiffness * dp - damping * p.vpitch;

          p.vyaw += ay * dt;
          p.vpitch += ap * dt;
          p.yaw += p.vyaw * dt;
          p.pitch = clampPitch(p.pitch + p.vpitch * dt);

          setRot({ yaw: p.yaw, pitch: p.pitch });

          if (
            Math.abs(dy) < 0.08 &&
            Math.abs(dp) < 0.08 &&
            Math.abs(p.vyaw) < 0.5 &&
            Math.abs(p.vpitch) < 0.5
          ) {
            p.yaw = p.targetYaw;
            p.pitch = p.targetPitch;
            p.vyaw = 0;
            p.vpitch = 0;
            p.mode = 'settled';
            setRot({ yaw: p.yaw, pitch: p.pitch });
            setActiveId(nearestFace(p.yaw, p.pitch));
          }
        }
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [canUse3D, divingFace, assembling]);

  // Snap to target face when diving
  useEffect(() => {
    if (!divingFace) return;
    const face = getCubeFace(divingFace);
    const p = physRef.current;
    const dy = shortestAngleDelta(p.yaw, face.targetYaw);
    p.yaw += dy;
    p.pitch = face.targetPitch;
    p.vyaw = 0;
    p.vpitch = 0;
    p.mode = 'settled';
    setRot({ yaw: p.yaw, pitch: p.pitch });
    setActiveId(divingFace);
  }, [divingFace]);

  const springToFace = useCallback((faceId: CubeFaceId) => {
    const target = getCubeFace(faceId);
    const p = physRef.current;
    p.targetYaw = p.yaw + shortestAngleDelta(p.yaw, target.targetYaw);
    p.targetPitch = target.targetPitch;
    p.mode = 'spring';
    setActiveId(faceId);
  }, []);

  const wasDraggedRef = useRef(false);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!canUse3D || divingFace) return;
    wasDraggedRef.current = false;
    const p = physRef.current;
    p.mode = 'dragging';
    p.vyaw = 0;
    p.vpitch = 0;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      lastTime: performance.now(),
      moved: false
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const now = performance.now();
    const dt = Math.max(0.004, (now - d.lastTime) / 1000);
    const dx = e.clientX - d.lastX;
    const dy = e.clientY - d.lastY;

    if (!d.moved && Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > 10) {
      d.moved = true;
      wasDraggedRef.current = true;
      setIsDragging(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    }

    const p = physRef.current;
    const dYaw = dx * 0.42;
    const dPitch = -dy * 0.42;

    p.yaw += dYaw;
    p.pitch = clampPitch(p.pitch + dPitch);

    // Smooth EMA velocity in deg/s
    const instVyaw = dYaw / dt;
    const instVpitch = dPitch / dt;
    p.vyaw = p.vyaw * 0.45 + Math.max(-720, Math.min(720, instVyaw)) * 0.55;
    p.vpitch = p.vpitch * 0.45 + Math.max(-720, Math.min(720, instVpitch)) * 0.55;

    d.lastX = e.clientX;
    d.lastY = e.clientY;
    d.lastTime = now;

    setRot({ yaw: p.yaw, pitch: p.pitch });
    setActiveId(nearestFace(p.yaw, p.pitch));
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const ageMs = performance.now() - d.lastTime;
    dragRef.current = null;
    setIsDragging(false);

    const p = physRef.current;
    // If pointer paused > 90ms before release, zero out residual flick velocity
    if (ageMs > 90) {
      p.vyaw = 0;
      p.vpitch = 0;
    }

    if (d.moved) {
      p.mode = 'coasting';
    } else {
      p.mode = 'settled';
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const sideOrder: CubeFaceId[] = ['man-matters', 'be-bodywise', 'little-joys', 'root-labs'];
    const currentIdx = sideOrder.indexOf(activeId);

    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = sideOrder[(currentIdx + 1) % sideOrder.length] ?? 'man-matters';
      springToFace(next);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev =
        sideOrder[(currentIdx - 1 + sideOrder.length) % sideOrder.length] ?? 'man-matters';
      springToFace(prev);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      springToFace('bloom');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      springToFace('how');
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (activeId === 'bloom' && onOpenStore) {
        onOpenStore();
        return;
      }
      onSelectFace(getCubeFace(activeId));
    }
  };

  // Fallback 3x2 calm tile selector for reduced-motion / low-power / no-3D
  if (!canUse3D) {
    return (
      <div className="w-full max-w-[780px] mx-auto space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {CUBE_FACES.map((face) => {
            if (face.id === 'bloom') {
              return (
                <div
                  key={face.id}
                  className="relative overflow-hidden text-left p-4 rounded-[18px] border border-white/25 bg-[#17251d]/90 text-[#eef6f0] min-h-[140px] flex flex-col justify-between gap-2"
                  style={{ borderTop: `4px solid ${face.accent}` }}
                >
                  <div className="relative flex items-start justify-between gap-2">
                    <div>
                      <div className="text-base font-extrabold">{face.name}</div>
                      <div className="text-xs text-[#b0c4b6] mt-0.5">{face.descriptor}</div>
                    </div>
                    {bwSlice.hasFaceAvatar && (
                      <ProfileAvatar hasFaceAvatar={bwSlice.hasFaceAvatar} size={36} />
                    )}
                  </div>
                  <div className="relative flex flex-wrap gap-1.5">
                    {activeBrandStreaks.length > 0 ? (
                      activeBrandStreaks.map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => onSelectFace(getCubeFace(b.id))}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#2a9d5c]/25 border border-[#6fd69b]/50 hover:border-[#6fd69b] text-[11px] font-bold text-[#7de0a6] cursor-pointer"
                        >
                          🔥 {b.name} · {b.streak}d
                        </button>
                      ))
                    ) : (
                      <span className="text-xs font-bold text-[#6fd67f]">
                        {streakStats.streak}d streak
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => (onOpenStore ? onOpenStore() : onSelectFace(face))}
                    className="relative self-start inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/25 text-xs font-bold text-[#eef6f0] cursor-pointer"
                  >
                    🌸 {availablePetals} Petals · Visit Store →
                  </button>
                </div>
              );
            }
            return (
              <button
                key={face.id}
                type="button"
                onClick={() => onSelectFace(face)}
                aria-label={face.image ? `${face.name} — ${face.descriptor}` : undefined}
                className="relative overflow-hidden text-left p-4 rounded-[18px] border border-white/25 bg-[#17251d]/90 text-[#eef6f0] hover:border-[var(--green-light)] transition-colors cursor-pointer min-h-[140px] flex flex-col justify-between"
                style={{
                  borderTop: `4px solid ${face.accent}`,
                  boxShadow: face.image
                    ? `0 0 22px ${face.accent}55, 0 0 36px rgba(111, 214, 127, 0.18)`
                    : undefined
                }}
              >
                {face.image ? (
                  <>
                    <img
                      src={face.image}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 w-full h-full object-cover"
                      style={{ filter: 'brightness(1.12) contrast(1.05) saturate(1.08)' }}
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        boxShadow: 'inset 0 0 20px rgba(255, 255, 255, 0.3)',
                        background:
                          'radial-gradient(circle at 50% 35%, rgba(255, 255, 255, 0.16), transparent 65%)'
                      }}
                    />
                  </>
                ) : (
                  <>
                    <div className="relative">
                      <div className="text-base font-extrabold">{face.name}</div>
                      <div className="text-xs text-[#b0c4b6] mt-0.5">{face.descriptor}</div>
                    </div>
                    {getBrandStreakBadge(face.id) && (
                      <div className="relative text-xs font-bold text-[#6fd67f]">
                        {getBrandStreakBadge(face.id)}
                      </div>
                    )}
                  </>
                )}
              </button>
            );
          })}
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
        onClick={() => {
          if (wasDraggedRef.current) return;
          if (activeId === 'bloom' && onOpenStore) {
            onOpenStore();
            return;
          }
          onSelectFace(getCubeFace(activeId));
        }}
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
              : assembling
                ? `scaleX(1.06) scaleY(0.94) rotateX(${rot.pitch}deg) rotateY(${rot.yaw}deg)`
                : `scale(1) rotateX(${rot.pitch}deg) rotateY(${rot.yaw}deg)`,
            transition: divingFace
              ? 'transform 560ms cubic-bezier(.2,.8,.2,1)'
              : !stretchDone
                ? 'transform 480ms cubic-bezier(.2, 1.4, .35, 1)'
                : 'none',
            ['--cube-half' as string]: 'calc(clamp(220px, 52vmin, 440px) / 2)'
          }}
        >
          {CUBE_FACES.map((face, idx) => {
            const isHovered = hoveredId === face.id && !isDragging && !assembling;
            const zDot = faceVisibilityZ(face.id, rot.yaw, rot.pitch);
            const zOffset = assembling
              ? 'calc(var(--cube-half) + 260px)'
              : isHovered
                ? 'calc(var(--cube-half) + 14px)'
                : 'var(--cube-half)';

            const FaceTag = face.id === 'bloom' ? 'div' : 'button';

            return (
              <FaceTag
                key={face.id}
                {...(FaceTag === 'button'
                  ? {
                      type: 'button' as const,
                      'aria-label': face.image ? `${face.name} — ${face.descriptor}` : undefined
                    }
                  : {})}
                onPointerEnter={() => setHoveredId(face.id)}
                onPointerLeave={() => setHoveredId(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  if (wasDraggedRef.current) return;
                  if (face.id === 'bloom') {
                    if (onOpenStore) onOpenStore();
                    else onSelectFace(face);
                    return;
                  }
                  onSelectFace(face);
                }}
                className="absolute inset-0 rounded-[26px] p-6 flex flex-col justify-between text-left border border-white/25 text-[#edf5ef] overflow-hidden cursor-pointer"
                style={{
                  backfaceVisibility: 'hidden',
                  pointerEvents: zDot > 0.12 ? 'auto' : 'none',
                  opacity: assembling ? 0 : 1,
                  transform: `${face.faceTransform} translateZ(${zOffset})`,
                  transition: assembling
                    ? 'none'
                    : !stretchDone
                      ? `transform 620ms cubic-bezier(.2,.85,.25,1) ${idx * 75}ms, opacity 420ms ease ${idx * 75}ms, box-shadow 220ms ease`
                      : 'transform 160ms cubic-bezier(.2,.8,.2,1), box-shadow 180ms ease',
                  background: face.image
                    ? '#091c12'
                    : `radial-gradient(circle at 25% 20%, rgba(111, 214, 155, 0.16), transparent 60%), linear-gradient(155deg, #163b26 0%, #091c12 100%)`,
                  boxShadow: face.image
                    ? isHovered
                      ? `0 0 38px ${face.accent}aa, 0 0 70px rgba(111, 214, 155, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.45), inset 0 0 0 1px rgba(255, 255, 255, 0.16)`
                      : `0 0 28px ${face.accent}66, 0 0 54px rgba(111, 214, 155, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.35), inset 0 0 0 1px rgba(255, 255, 255, 0.12)`
                    : 'inset 0 1px 0 rgba(255, 255, 255, 0.32), inset 0 0 0 1px rgba(111, 214, 155, 0.18), 0 0 36px rgba(20, 92, 50, 0.35)'
                }}
              >
                {/* Brightened image + crystal bevel sheen for side faces (no text overlay) */}
                {face.image ? (
                  <>
                    <img
                      src={face.image}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 w-full h-full object-cover"
                      style={{ filter: 'brightness(1.14) contrast(1.06) saturate(1.08)' }}
                    />
                    {/* Dynamic diagonal glass reflection */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background: `linear-gradient(${128 + rot.yaw * 0.35}deg, rgba(255, 255, 255, 0.24) 0%, transparent 42%, rgba(5, 15, 10, 0.22) 100%)`
                      }}
                    />
                    {/* Soft emerald inner rim glow */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-[26px]"
                      style={{
                        boxShadow: 'inset 0 0 24px rgba(111, 214, 155, 0.28)'
                      }}
                    />
                  </>
                ) : (
                  <>
                    {/* Dynamic glass reflection on top/bottom faces */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background: `linear-gradient(${132 + rot.yaw * 0.35}deg, rgba(255, 255, 255, 0.14) 0%, transparent 48%)`
                      }}
                    />

                    <div className="relative flex items-center justify-between gap-2 w-full">
                      <span className="inline-block w-8 h-1 rounded-full bg-[#6fd69b]/80" />
                      <span className="w-2 h-2 rounded-full border border-[#6fd69b]/70" />
                    </div>

                    <div className="relative space-y-1.5">
                      {face.id === 'bloom' ? (
                        <div className="space-y-2 mb-1">
                          {bwSlice.hasFaceAvatar && (
                            <ProfileAvatar hasFaceAvatar={bwSlice.hasFaceAvatar} size={44} />
                          )}
                          <div className="flex flex-wrap gap-1.5">
                            {activeBrandStreaks.length > 0 ? (
                              activeBrandStreaks.map((b) => (
                                <button
                                  key={b.id}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (wasDraggedRef.current) return;
                                    onSelectFace(getCubeFace(b.id));
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#2a9d5c]/35 border border-[#6fd69b]/60 hover:border-[#6fd69b] hover:bg-[#2a9d5c]/55 text-[11px] font-bold text-[#7de0a6] cursor-pointer transition-colors"
                                >
                                  🔥 {b.name} · {b.streak}d →
                                </button>
                              ))
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#2a9d5c]/25 border border-[#6fd69b]/50 text-[11px] font-bold text-[#7de0a6]">
                                🔥 {streakStats.streak}d streak
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (wasDraggedRef.current) return;
                                if (onOpenStore) onOpenStore();
                                else onSelectFace(face);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/30 text-[11px] font-bold text-[#eef6f0] cursor-pointer transition-colors"
                            >
                              🌸 {availablePetals} Petals · Store →
                            </button>
                          </div>
                        </div>
                      ) : (
                        getBrandStreakBadge(face.id) && (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#2a9d5c]/25 border border-[#6fd69b]/50 text-xs font-bold text-[#7de0a6] mb-1">
                            <span className="w-2 h-2 rounded-full bg-[#7de0a6] animate-pulse" />
                            {getBrandStreakBadge(face.id)}
                          </div>
                        )
                      )}
                      <div className="text-2xl sm:text-3xl font-extrabold tracking-[-0.02em] leading-tight">
                        {face.name}
                      </div>
                      <div className="h-px w-10 bg-white/20" />
                      <div className="text-sm text-[#b9d1c3] font-medium">
                        {face.id === 'bloom'
                          ? 'Tap to open Petals Store →'
                          : face.descriptor}
                      </div>
                    </div>
                  </>
                )}
              </FaceTag>
            );
          })}
        </div>
      </div>

      {/* Double-layered studio floor reflection (tight contact core + emerald aura) */}
      <div
        aria-hidden="true"
        className="mt-7 relative flex items-center justify-center pointer-events-none"
        style={{
          transform: `translateX(${Math.max(-14, Math.min(14, rot.yaw * 0.08))}px) scaleX(${1 + Math.abs(Math.sin((rot.yaw * Math.PI) / 180)) * 0.14})`
        }}
      >
        <div
          className="w-56 h-7 rounded-full blur-xl opacity-45"
          style={{ background: 'radial-gradient(circle, #38bd72, transparent 72%)' }}
        />
        <div
          className="absolute w-32 h-3 rounded-full blur-md opacity-70"
          style={{ background: 'radial-gradient(circle, #030805, transparent 75%)' }}
        />
      </div>
    </div>
  );
}
