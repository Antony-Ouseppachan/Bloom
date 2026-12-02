import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type PointerEvent as ReactPointerEvent
} from 'react';
import {
  AlertTriangle,
  CalendarCheck,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  MoveHorizontal,
  Play,
  RotateCcw,
  ScanFace,
  ShieldAlert,
  Trash2,
  Upload,
  X,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import { type JourneyBrandId } from '@/data/brands/brandConfigs';
import { adaptBwPlan } from '@/domain/beBodywise/specialistEngine';
import { getVerifiedCheckups, summariseProgress } from '@/domain/checkup/progressEngine';
import {
  evaluateSamePerson,
  type FaceReferenceEntry,
  type SamePersonEvaluation
} from '@/domain/face/match';
import { computeStreak } from '@/domain/streak/streakEngine';
import type { SamePersonStatus } from '@/domain/types';
import {
  JourneyMontageModal,
  type MontageFrame
} from '@/features/beBodywise/JourneyMontageModal';
import { CaptureCoach } from '@/features/checkup/face/CaptureCoach';
import { ConsentScreen } from '@/features/checkup/face/ConsentScreen';
import { EnrolFlow } from '@/features/checkup/face/EnrolFlow';
import { FaceAlignedCompare } from '@/features/checkup/face/FaceAlignedCompare';
import { UploadCheck } from '@/features/checkup/face/UploadCheck';
import { processPhotoOnDevice, type ProcessedPhoto } from '@/lib/image/processPhoto';
import { getFaceGallery, getPhoto } from '@/lib/storage/photoStore';
import { useBrandStore } from '@/store/useBrandStore';
import { Button, Card, Chip, Notice } from '@/ui';

function SimpleCompareSlider({ firstUrl, lastUrl }: { firstUrl: string; lastUrl: string }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [sliderPos, setSliderPos] = useState(50);
  const [dragging, setDragging] = useState(false);

  const updateFromClientX = (clientX: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSliderPos(Math.round(Math.max(0, Math.min(100, pct))));
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    updateFromClientX(e.clientX);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    updateFromClientX(e.clientX);
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  return (
    <div
      ref={containerRef}
      role="slider"
      tabIndex={0}
      aria-label="Before and after comparison slider"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={sliderPos}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') setSliderPos((p) => Math.max(0, p - 4));
        if (e.key === 'ArrowRight') setSliderPos((p) => Math.min(100, p + 4));
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      className="relative w-full aspect-[4/3] rounded-[14px] overflow-hidden border border-[var(--border)] bg-black select-none touch-none cursor-ew-resize"
    >
      <img
        src={firstUrl}
        alt="Week 0"
        draggable={false}
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
      />
      <div
        className="absolute inset-0 overflow-hidden pointer-events-none"
        style={{ clipPath: `inset(0 0 0 ${sliderPos}%)` }}
      >
        <img
          src={lastUrl}
          alt="Latest"
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-y-0 w-0.5 bg-white/95 shadow-[0_0_8px_rgba(0,0,0,0.6)] pointer-events-none"
        style={{ left: `${sliderPos}%`, transform: 'translateX(-50%)' }}
      >
        <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white text-[#111] shadow-lg border border-black/15 flex items-center justify-center">
          <MoveHorizontal className="w-4 h-4" />
        </span>
      </div>
      <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-black/65 text-white text-[11px] font-bold pointer-events-none">
        Week 0
      </span>
      <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-black/65 text-white text-[11px] font-bold pointer-events-none">
        Latest
      </span>
    </div>
  );
}

export function BrandProgressPage({ brandId }: { brandId: JourneyBrandId }) {
  const isChild = brandId === 'little-joys';
  const useFaceCompare = brandId === 'man-matters';
  const slice = useBrandStore((s) => s.brands[brandId]);
  const addWeeklyPhoto = useBrandStore((s) => s.addWeeklyPhoto);
  const setFaceConsent = useBrandStore((s) => s.setFaceConsent);
  const saveFaceEnrolment = useBrandStore((s) => s.saveFaceEnrolment);
  const updateRollingFaceGallery = useBrandStore((s) => s.updateRollingFaceGallery);
  const deletePhoto = useBrandStore((s) => s.deletePhoto);
  const deleteAllPhotos = useBrandStore((s) => s.deleteAllPhotos);
  const faceCheckConsent = slice.faceCheckConsent ?? 'unset';
  const hasFaceReference = Boolean(slice.hasFaceReference);
  const samePersonActive = !isChild && faceCheckConsent === 'granted' && hasFaceReference;

  const stats = computeStreak(slice.startDate, slice.log);
  const verifiedCheckups = samePersonActive
    ? getVerifiedCheckups(slice.checkups)
    : slice.checkups;
  const verdict = summariseProgress(slice.checkups, stats.doneCount, stats.consistencyPct);
  const latestRating = verifiedCheckups[verifiedCheckups.length - 1]?.rating ?? null;
  const coachNote = adaptBwPlan(latestRating, stats.consistencyPct);

  const currentWeek = Math.floor(stats.totalDaysSinceStart / 7);
  const lastWeekly = [...slice.checkups].reverse().find((c) => c.kind !== 'snap') ?? null;
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const lastWeeklyMs = lastWeekly ? Date.parse(lastWeekly.date) : NaN;
  const daysSinceLastWeekly = Number.isFinite(lastWeeklyMs)
    ? Math.floor((todayUtc - lastWeeklyMs) / 86_400_000)
    : null;
  const weeklyDue = !lastWeekly || (daysSinceLastWeekly !== null && daysSinceLastWeekly >= 7);
  const captureKind: 'weekly' | 'snap' = weeklyDue ? 'weekly' : 'snap';
  const daysUntilNextWeekly =
    daysSinceLastWeekly !== null && daysSinceLastWeekly < 7 ? 7 - daysSinceLastWeekly : 0;

  const [pending, setPending] = useState<ProcessedPhoto | null>(null);
  const [pendingEval, setPendingEval] = useState<SamePersonEvaluation | null>(null);
  const [pendingEmbedding, setPendingEmbedding] = useState<number[] | null>(null);
  const [pendingGoodQuality, setPendingGoodQuality] = useState(false);
  const [isRetakeAfterUncertain, setIsRetakeAfterUncertain] = useState(false);
  const [gallery, setGallery] = useState<FaceReferenceEntry[]>([]);
  const [rating, setRating] = useState(3);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [montageOpen, setMontageOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [viewerZoom, setViewerZoom] = useState(1);
  const [viewerPan, setViewerPan] = useState({ x: 0, y: 0 });
  const [viewerDragging, setViewerDragging] = useState(false);
  const dragStartRef = useRef<{
    clientX: number;
    clientY: number;
    panX: number;
    panY: number;
    moved: boolean;
  } | null>(null);
  const [urls, setUrls] = useState<Record<string, string>>({});

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    setViewerZoom(1);
    setViewerPan({ x: 0, y: 0 });
    setViewerDragging(false);
    if (viewerIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setViewerIndex(null);
      else if (e.key === 'ArrowLeft') {
        setViewerIndex((prev) =>
          prev === null ? null : (prev - 1 + slice.checkups.length) % slice.checkups.length
        );
      } else if (e.key === 'ArrowRight') {
        setViewerIndex((prev) => (prev === null ? null : (prev + 1) % slice.checkups.length));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [slice.checkups.length, viewerIndex]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => {
    if (cameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraOpen]);

  useEffect(() => {
    if (!samePersonActive) return;
    let active = true;
    void getFaceGallery().then((g) => {
      if (active) setGallery(g);
    });
    return () => {
      active = false;
    };
  }, [samePersonActive, slice.hasFaceReference]);

  useEffect(() => {
    let active = true;
    const created: string[] = [];
    async function load() {
      const next: Record<string, string> = {};
      for (const c of slice.checkups) {
        if (!c.photoKey) continue;
        const rec = await getPhoto(c.photoKey);
        if (rec) {
          const u = URL.createObjectURL(rec.blob);
          created.push(u);
          next[c.photoKey] = u;
        }
      }
      if (active) setUrls(next);
    }
    if (slice.checkups.length > 0) void load();
    return () => {
      active = false;
      created.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [slice.checkups]);

  const handleOpenCamera = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Inbuilt camera is not supported in this browser. Please upload a photo.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: false
      });
      streamRef.current = stream;
      setCameraOpen(true);
    } catch {
      setError('Camera permission denied or unavailable. Please upload a photo instead.');
    }
  };

  const handleCapture = async () => {
    const video = videoRef.current;
    if (!video) return;
    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.92)
    );
    stopCamera();
    if (!blob) {
      setError('Could not capture photo from camera.');
      return;
    }
    try {
      const file = new File([blob], 'progress-camera.jpg', { type: 'image/jpeg' });
      const processed = await processPhotoOnDevice(file);
      setPending(processed);
    } catch {
      setError('Could not process captured photo.');
    }
  };

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setError(null);
      stopCamera();
      const processed = await processPhotoOnDevice(file);
      setPending(processed);
    } catch {
      setError('Could not process that image.');
    }
  };

  const clearPending = () => {
    if (pending) URL.revokeObjectURL(pending.previewUrl);
    setPending(null);
    setPendingEval(null);
    setPendingEmbedding(null);
    setPendingGoodQuality(false);
  };

  const handleSave = async () => {
    if (!pending) return;
    if (samePersonActive && (!pendingEval || pendingEval.outcome !== 'match')) {
      setError('Only photos matching your enrolled face can be saved.');
      return;
    }
    const status: SamePersonStatus | undefined = !samePersonActive
      ? undefined
      : 'match';
    await addWeeklyPhoto(
      brandId,
      pending.blob,
      rating,
      note.trim() ||
        (captureKind === 'snap'
          ? isChild
            ? 'Progress milestone'
            : 'Progress photo'
          : `Week ${currentWeek} check-in`),
      undefined,
      captureKind,
      status
    );
    if (
      samePersonActive &&
      pendingEval?.outcome === 'match' &&
      pendingEmbedding &&
      typeof pendingEval.score === 'number'
    ) {
      await updateRollingFaceGallery(
        brandId,
        pendingEmbedding,
        pendingEval.score,
        pendingGoodQuality
      );
      const refreshed = await getFaceGallery();
      setGallery(refreshed);
    }
    clearPending();
    setIsRetakeAfterUncertain(false);
    setNote('');
  };

  const firstUrl = verifiedCheckups[0]?.photoKey ? urls[verifiedCheckups[0].photoKey] : undefined;
  const lastUrl = verifiedCheckups[verifiedCheckups.length - 1]?.photoKey
    ? urls[verifiedCheckups[verifiedCheckups.length - 1]!.photoKey!]
    : undefined;

  return (
    <div className="space-y-5 max-w-[1060px] mx-auto">
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              {weeklyDue ? (
                <Chip tone="warn">Week {currentWeek} check-in required</Chip>
              ) : (
                <Chip tone="green">
                  <Check className="w-3 h-3 mr-1 inline" aria-hidden="true" />
                  Week {currentWeek} check-in logged
                </Chip>
              )}
              <span className="text-xs text-[var(--ink-muted)]">
                {weeklyDue
                  ? '7+ days since last weekly check-in — next photo saves as Weekly'
                  : `Next Weekly in ${daysUntilNextWeekly}d · photos before then save as Progress`}
              </span>
            </div>
            <h1 className="text-2xl font-extrabold m-0">
              {isChild ? 'Parent & child milestone check-ins' : 'Progress & photo check-ins'}
            </h1>
          </div>
          {slice.checkups.length > 0 && (
            <Button type="button" variant="danger" onClick={() => void deleteAllPhotos(brandId)}>
              Delete all photos
            </Button>
          )}
        </div>
        <Notice>
          <strong>Adaptive guidance:</strong> {coachNote}
        </Notice>
        <Notice tone="warn">
          <strong>Honest verdict:</strong> {verdict.message}
        </Notice>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="space-y-4">
          <div className="space-y-2">
            <h2 className="text-lg font-extrabold m-0">
              {isChild ? 'Add a milestone photo' : 'Add a photo'}
            </h2>
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--card-muted)] text-xs font-bold text-[var(--ink)]">
              <CalendarCheck className="w-3.5 h-3.5 text-[var(--green-btn)]" aria-hidden="true" />
              <span>
                {weeklyDue
                  ? `Saving as Weekly check-in (Week ${currentWeek})`
                  : `Saving as Progress photo (Weekly due in ${daysUntilNextWeekly}d)`}
              </span>
            </div>
          </div>

          {!isChild && !samePersonActive && faceCheckConsent === 'unset' ? (
            <ConsentScreen
              onConsent={() => setFaceConsent(brandId, 'granted')}
              onSkip={() => setFaceConsent(brandId, 'skipped')}
            />
          ) : !isChild && faceCheckConsent === 'granted' && !hasFaceReference ? (
            <EnrolFlow
              onComplete={async (enrolledGallery, avatarBlob, baselineBlob) => {
                await saveFaceEnrolment(brandId, enrolledGallery, avatarBlob);
                setGallery(enrolledGallery);
                if (slice.checkups.length === 0) {
                  await addWeeklyPhoto(
                    brandId,
                    baselineBlob,
                    3,
                    'Week 0 baseline',
                    undefined,
                    'weekly',
                    'match'
                  );
                }
              }}
              onCancel={() => setFaceConsent(brandId, 'skipped')}
            />
          ) : cameraOpen ? (
            samePersonActive ? (
              <CaptureCoach
                title="Weekly photo check"
                onCapture={(captured) => {
                  const evaluation =
                    captured.analysis.embedding && gallery.length > 0
                      ? evaluateSamePerson(captured.analysis.embedding, gallery, {
                          isRetakeAfterUncertain
                        })
                      : null;
                  setPending({
                    blob: captured.blob,
                    previewUrl: captured.previewUrl,
                    warnings: captured.analysis.coach.ready ? [] : [captured.analysis.coach.message]
                  });
                  setPendingEval(evaluation);
                  setPendingEmbedding(captured.analysis.embedding);
                  setPendingGoodQuality(captured.analysis.coach.ready);
                  setCameraOpen(false);
                }}
                onCancel={() => setCameraOpen(false)}
              />
            ) : (
              <div className="space-y-3">
                <div className="relative rounded-[18px] overflow-hidden border border-[var(--border)] bg-black">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full max-h-[240px] object-cover scale-x-[-1]"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" onClick={() => void handleCapture()}>
                    <Camera className="w-4 h-4 mr-1.5" aria-hidden="true" />
                    Capture
                  </Button>
                  <Button type="button" variant="secondary" onClick={stopCamera}>
                    <X className="w-4 h-4 mr-1" aria-hidden="true" />
                    Cancel
                  </Button>
                </div>
              </div>
            )
          ) : !pending ? (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (samePersonActive) setCameraOpen(true);
                  else void handleOpenCamera();
                }}
                className="flex flex-col items-center justify-center gap-1.5 min-h-[96px] p-3.5 rounded-[16px] border border-[var(--green-btn)]/30 bg-[var(--green-soft)]/55 hover:bg-[var(--green-soft)] hover:border-[var(--green-btn)] transition-all cursor-pointer text-center"
              >
                <span className="w-9 h-9 rounded-full bg-[var(--green-btn)] text-white flex items-center justify-center shadow-sm">
                  {samePersonActive ? (
                    <ScanFace className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Camera className="w-4 h-4" aria-hidden="true" />
                  )}
                </span>
                <span className="text-xs font-extrabold text-[var(--ink)]">Live camera</span>
                <span className="text-[11px] text-[var(--ink-muted)]">
                  {samePersonActive ? 'Auto-capture' : 'Quick snap'}
                </span>
              </button>

              {samePersonActive ? (
                <UploadCheck
                  variant="tile"
                  gallery={gallery}
                  isRetakeAfterUncertain={isRetakeAfterUncertain}
                  onAnalyzed={(res) => {
                    setPending({
                      blob: res.blob,
                      previewUrl: res.previewUrl,
                      warnings: res.quality.warnings
                    });
                    setPendingEval(res.evaluation);
                    setPendingEmbedding(res.embedding);
                    setPendingGoodQuality(res.quality.goodForGallery);
                  }}
                />
              ) : (
                <label className="flex flex-col items-center justify-center gap-1.5 min-h-[96px] p-3.5 rounded-[16px] border border-[var(--border)] bg-[var(--card-muted)]/60 hover:bg-[var(--card-muted)] hover:border-[var(--green-btn)] transition-all cursor-pointer text-center">
                  <span className="w-9 h-9 rounded-full bg-[var(--card)] border border-[var(--border)] flex items-center justify-center text-[var(--ink)]">
                    <Upload className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-extrabold text-[var(--ink)]">Upload photo</span>
                  <span className="text-[11px] text-[var(--ink-muted)]">From device</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="user"
                    aria-label="Upload progress photo"
                    onChange={(e) => void handleFile(e)}
                    className="sr-only"
                  />
                </label>
              )}
              {!isChild && !samePersonActive && (
                <button
                  type="button"
                  onClick={() => setFaceConsent(brandId, 'granted')}
                  className="col-span-2 inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 rounded-xl border border-[var(--green-btn)]/35 bg-[var(--green-soft)]/50 hover:bg-[var(--green-soft)] text-xs font-bold text-[var(--green-btn)] transition-colors cursor-pointer"
                >
                  <ScanFace className="w-4 h-4" aria-hidden="true" />
                  <span>Enable face detection &amp; auto-capture</span>
                </button>
              )}
            </div>
          ) : null}

          {error && <Notice tone="berry">{error}</Notice>}

          {pending && (
            <div className="space-y-3">
              <div className="relative rounded-[16px] overflow-hidden border border-[var(--border)] bg-black/5">
                <img
                  src={pending.previewUrl}
                  alt="Progress check-in preview"
                  className="w-full max-h-[220px] object-cover"
                />
                <button
                  type="button"
                  aria-label="Discard photo"
                  onClick={clearPending}
                  className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/65 text-white flex items-center justify-center hover:bg-black/80 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              {pendingEval && pendingEval.outcome === 'match' && (
                <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[var(--green-soft)] text-[var(--green-btn)] text-xs font-bold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    <strong>{pendingEval.message}</strong> Counts toward progress.
                  </span>
                </div>
              )}
              {pendingEval && pendingEval.outcome === 'uncertain' && (
                <Notice tone="warn">
                  <div className="space-y-2">
                    <p className="m-0 flex items-center gap-1.5 font-bold">
                      <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{pendingEval.message}</span>
                    </p>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        clearPending();
                        setIsRetakeAfterUncertain(true);
                        setCameraOpen(true);
                      }}
                    >
                      Retake straight-on photo
                    </Button>
                  </div>
                </Notice>
              )}
              {pendingEval && pendingEval.outcome === 'no-match' && (
                <div className="rounded-[16px] border border-[#f0c7cd] bg-[#fdf4f5] dark:bg-[#2a1518] dark:border-[#6e2b33] p-3.5 space-y-2.5">
                  <p className="m-0 flex items-center gap-1.5 text-xs font-bold text-[#b4233c] dark:text-[#ff9aa8]">
                    <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{pendingEval.message} This photo cannot be saved.</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      clearPending();
                      setCameraOpen(true);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--card-muted)] text-xs font-bold text-[var(--ink)] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Retake photo</span>
                  </button>
                </div>
              )}
              {(!samePersonActive || pendingEval?.outcome === 'match') && (
                <>
                  <label className="flex flex-col gap-1 text-sm font-bold">
                <span>
                  {isChild ? 'How is your child feeling? (1–5)' : 'How does it look/feel? (1–5)'}
                </span>
                <select
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="min-h-[44px] px-3 py-2 rounded-[12px] border border-[var(--border)] bg-[var(--card)]"
                >
                  {isChild ? (
                    <>
                      <option value={1}>1 — Tough day / restless</option>
                      <option value={2}>2 — Fussy / settling in</option>
                      <option value={3}>3 — Steady day</option>
                      <option value={4}>4 — Good energy &amp; tummy comfort</option>
                      <option value={5}>5 — Thriving / great routine!</option>
                    </>
                  ) : (
                    <>
                      <option value={1}>1 — Irritated / worse</option>
                      <option value={2}>2 — Unsure / sensitive</option>
                      <option value={3}>3 — Steady</option>
                      <option value={4}>4 — Looking calmer</option>
                      <option value={5}>5 — Clear improvement</option>
                    </>
                  )}
                </select>
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={isChild ? 'Optional milestone note (e.g. finished dinner!)' : 'Optional note'}
                aria-label="Optional photo note"
                maxLength={80}
                className="w-full min-h-[44px] px-3 py-2 rounded-[12px] border border-[var(--border)] bg-[var(--card)] text-sm"
              />
                  <Button type="button" onClick={() => void handleSave()}>
                    Save {captureKind === 'snap' ? 'progress photo' : 'weekly check-in'}
                  </Button>
                </>
              )}
            </div>
          )}
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold m-0">Compare Week 0 vs. Latest</h2>
            {firstUrl && lastUrl && verifiedCheckups.length >= 2 && (
              <button
                type="button"
                onClick={() => setMontageOpen(true)}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-[var(--green-btn)] hover:bg-[var(--green-btn-hover)] text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Play journey</span>
              </button>
            )}
          </div>
          {firstUrl && lastUrl && verifiedCheckups.length >= 2 ? (
            useFaceCompare ? (
              <FaceAlignedCompare firstUrl={firstUrl} lastUrl={lastUrl} />
            ) : (
              <SimpleCompareSlider firstUrl={firstUrl} lastUrl={lastUrl} />
            )
          ) : (
            <Notice>
              Save at least 2 photos (weekly or progress) to unlock the comparison slider and
              journey playback.
            </Notice>
          )}
        </Card>
      </div>

      {slice.checkups.length > 0 && (
        <Card className="space-y-3">
          <h2 className="text-lg font-extrabold m-0">
            {isChild ? `Milestone timeline (${slice.checkups.length})` : `Photo timeline (${slice.checkups.length})`}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {slice.checkups.map((c, idx) => {
              const thumb = c.photoKey ? urls[c.photoKey] : undefined;
              const isSnap = c.kind === 'snap';
              return (
                <div
                  key={c.photoKey ?? idx}
                  className="relative rounded-[16px] border border-[var(--border)] bg-[var(--card-muted)]/60 overflow-hidden hover:border-[var(--green-btn)] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => thumb && setViewerIndex(idx)}
                    className="w-full text-left cursor-pointer block"
                  >
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={c.note || (isSnap ? 'Progress photo' : `Check-in ${idx}`)}
                        className="w-full aspect-square object-cover"
                      />
                    ) : (
                      <div className="w-full aspect-square bg-[var(--card-muted)]" />
                    )}
                    <div className="p-2.5 space-y-0.5 text-xs">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-[var(--ink)]">
                          {idx === 0 ? 'Week 0' : isSnap ? 'Progress' : 'Weekly'}
                        </span>
                        <span className="text-[var(--ink-muted)]">{c.rating}/5</span>
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)] truncate">{c.date}</div>
                    </div>
                  </button>
                  {idx > 0 && c.photoKey && (
                    <button
                      type="button"
                      aria-label={`Delete ${isSnap ? 'progress' : 'weekly'} photo`}
                      onClick={() => void deletePhoto(brandId, c.photoKey!)}
                      className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/65 hover:bg-[#c92a2a] text-white flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {viewerIndex !== null &&
        slice.checkups[viewerIndex] &&
        (() => {
          const item = slice.checkups[viewerIndex]!;
          const photoUrl = item.photoKey ? urls[item.photoKey] : undefined;
          const isSnap = item.kind === 'snap';
          const label =
            viewerIndex === 0 ? 'Week 0' : isSnap ? 'Progress photo' : 'Weekly check-in';
          return (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="brand-timeline-photo-title"
              className="fixed inset-0 z-50 flex items-center justify-center p-4"
            >
              <button
                type="button"
                aria-label="Close photo view"
                onClick={() => setViewerIndex(null)}
                className="fixed inset-0 bg-black/75 backdrop-blur-sm cursor-pointer"
              />
              <Card className="relative z-10 w-full max-w-[640px] space-y-3 p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 id="brand-timeline-photo-title" className="text-base font-extrabold m-0">
                      {label} · {item.rating}/5
                    </h3>
                    <p className="text-xs text-[var(--ink-muted)] m-0">{item.date}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {photoUrl && (
                      <>
                        <button
                          type="button"
                          aria-label="Zoom out"
                          disabled={viewerZoom <= 1}
                          onClick={() => {
                            const next = Math.max(1, Number((viewerZoom - 0.5).toFixed(1)));
                            setViewerZoom(next);
                            if (next === 1) setViewerPan({ x: 0, y: 0 });
                          }}
                          className="w-8 h-8 rounded-full bg-[var(--card-muted)] hover:bg-[var(--border)] disabled:opacity-40 flex items-center justify-center cursor-pointer"
                        >
                          <ZoomOut className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label="Zoom in"
                          disabled={viewerZoom >= 3}
                          onClick={() => setViewerZoom((z) => Math.min(3, Number((z + 0.5).toFixed(1))))}
                          className="w-8 h-8 rounded-full bg-[var(--card-muted)] hover:bg-[var(--border)] disabled:opacity-40 flex items-center justify-center cursor-pointer"
                        >
                          <ZoomIn className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <a
                          href={photoUrl}
                          download={`${brandId}-${isSnap ? 'progress' : `week-${viewerIndex}`}-${item.date}.jpg`}
                          aria-label="Save photo"
                          className="inline-flex items-center gap-1 h-8 px-2.5 rounded-full bg-[var(--green-btn)] hover:bg-[var(--green-btn-hover)] text-white text-xs font-bold transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Save</span>
                        </a>
                        {viewerIndex > 0 && item.photoKey && (
                          <button
                            type="button"
                            aria-label="Delete photo"
                            onClick={() => {
                              const key = item.photoKey!;
                              setViewerIndex(null);
                              void deletePhoto(brandId, key);
                            }}
                            className="inline-flex items-center gap-1 h-8 px-2.5 rounded-full bg-[#c92a2a]/10 hover:bg-[#c92a2a] text-[#c92a2a] hover:text-white text-xs font-bold transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Delete</span>
                          </button>
                        )}
                      </>
                    )}
                    <button
                      type="button"
                      aria-label="Close photo view"
                      onClick={() => setViewerIndex(null)}
                      className="w-8 h-8 rounded-full bg-[var(--card-muted)] hover:bg-[var(--border)] flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {photoUrl && (
                  <div className="space-y-1.5">
                    <div
                      onPointerDown={(e) => {
                        if (e.button !== 0) return;
                        e.currentTarget.setPointerCapture(e.pointerId);
                        dragStartRef.current = {
                          clientX: e.clientX,
                          clientY: e.clientY,
                          panX: viewerPan.x,
                          panY: viewerPan.y,
                          moved: false
                        };
                        if (viewerZoom > 1) setViewerDragging(true);
                      }}
                      onPointerMove={(e) => {
                        const start = dragStartRef.current;
                        if (!start) return;
                        const dx = e.clientX - start.clientX;
                        const dy = e.clientY - start.clientY;
                        if (Math.hypot(dx, dy) >= 5) start.moved = true;
                        if (viewerZoom > 1 && start.moved) {
                          const limit = (viewerZoom - 1) * 160;
                          setViewerPan({
                            x: Math.max(-limit, Math.min(limit, start.panX + dx)),
                            y: Math.max(-limit, Math.min(limit, start.panY + dy))
                          });
                        }
                      }}
                      onPointerUp={(e) => {
                        const start = dragStartRef.current;
                        dragStartRef.current = null;
                        setViewerDragging(false);
                        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                          e.currentTarget.releasePointerCapture(e.pointerId);
                        }
                        if (e.button === 0 && start && !start.moved) {
                          setViewerZoom((z) => Math.min(3, Number((z + 0.5).toFixed(1))));
                        }
                      }}
                      onPointerCancel={() => {
                        dragStartRef.current = null;
                        setViewerDragging(false);
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        const next = Math.max(1, Number((viewerZoom - 0.5).toFixed(1)));
                        setViewerZoom(next);
                        if (next === 1) setViewerPan({ x: 0, y: 0 });
                      }}
                      className={`relative rounded-[14px] overflow-hidden bg-black select-none touch-none ${
                        viewerZoom === 1
                          ? 'cursor-zoom-in'
                          : viewerDragging
                            ? 'cursor-grabbing'
                            : 'cursor-grab'
                      }`}
                    >
                      <div className="max-h-[60vh] flex items-center justify-center overflow-hidden">
                        <img
                          src={photoUrl}
                          alt={item.note || label}
                          draggable={false}
                          style={{
                            transform: `translate3d(${viewerPan.x}px, ${viewerPan.y}px, 0) scale(${viewerZoom})`,
                            transformOrigin: 'center center'
                          }}
                          className={`w-full max-h-[60vh] object-contain mx-auto pointer-events-none ${
                            viewerDragging ? '' : 'transition-transform duration-150'
                          }`}
                        />
                      </div>
                      {slice.checkups.length > 1 && (
                        <>
                          <button
                            type="button"
                            aria-label="Previous photo"
                            onPointerDown={(e) => e.stopPropagation()}
                            onPointerUp={(e) => e.stopPropagation()}
                            onClick={() =>
                              setViewerIndex(
                                (viewerIndex - 1 + slice.checkups.length) % slice.checkups.length
                              )
                            }
                            className="absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/60 text-white hover:bg-black/80 flex items-center justify-center cursor-pointer"
                          >
                            <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            aria-label="Next photo"
                            onPointerDown={(e) => e.stopPropagation()}
                            onPointerUp={(e) => e.stopPropagation()}
                            onClick={() =>
                              setViewerIndex((viewerIndex + 1) % slice.checkups.length)
                            }
                            className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/60 text-white hover:bg-black/80 flex items-center justify-center cursor-pointer"
                          >
                            <ChevronRight className="w-5 h-5" aria-hidden="true" />
                          </button>
                        </>
                      )}
                    </div>
                    <p className="text-[11px] text-[var(--ink-muted)] text-center m-0">
                      {viewerZoom > 1
                        ? 'Drag to move · Left-click zoom in · Right-click zoom out'
                        : 'Left-click photo to zoom in · Right-click to zoom out'}
                    </p>
                  </div>
                )}

                {item.note && <p className="text-sm text-[var(--ink)] m-0">{item.note}</p>}
              </Card>
            </div>
          );
        })()}

      {montageOpen &&
        (() => {
          const montageFrames: MontageFrame[] = verifiedCheckups.flatMap((c, idx) => {
            const url = c.photoKey ? urls[c.photoKey] : undefined;
            if (!url) return [];
            return [
              {
                url,
                label:
                  idx === 0
                    ? 'Week 0'
                    : c.kind === 'snap'
                      ? isChild
                        ? 'Progress milestone'
                        : 'Progress photo'
                      : 'Weekly check-in',
                date: c.date,
                rating: c.rating,
                ...(c.note ? { note: c.note } : {})
              }
            ];
          });
          return montageFrames.length >= 2 ? (
            <JourneyMontageModal
              frames={montageFrames}
              skipFaceCrop={!useFaceCompare}
              onClose={() => setMontageOpen(false)}
            />
          ) : null;
        })()}
    </div>
  );
}
