import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  CalendarCheck,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Play,
  RotateCcw,
  ScanFace,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  X,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import { adaptBwPlan } from '@/domain/beBodywise/specialistEngine';
import { getVerifiedCheckups, summariseProgress } from '@/domain/checkup/progressEngine';
import { FACE_CHECK_CONFIG } from '@/domain/face/config';
import {
  evaluateSamePerson,
  type FaceReferenceEntry,
  type SamePersonEvaluation
} from '@/domain/face/match';
import { computeStreak } from '@/domain/streak/streakEngine';
import type { SamePersonStatus } from '@/domain/types';
import { CaptureCoach } from '@/features/checkup/face/CaptureCoach';
import { EnrolFlow } from '@/features/checkup/face/EnrolFlow';
import { FaceAlignedCompare } from '@/features/checkup/face/FaceAlignedCompare';
import { ProfileAvatar } from '@/features/checkup/face/ProfileAvatar';
import { UploadCheck } from '@/features/checkup/face/UploadCheck';
import { JourneyMontageModal, type MontageFrame } from './JourneyMontageModal';
import { processPhotoOnDevice, type ProcessedPhoto } from '@/lib/image/processPhoto';
import { getFaceGallery, getPhoto } from '@/lib/storage/photoStore';
import { useBeBodywiseStore } from '@/store/useBeBodywiseStore';
import { Button, Card, Chip, Notice } from '@/ui';

export function BwProgressPage() {
  const checkups = useBeBodywiseStore((s) => s.checkups);
  const startDate = useBeBodywiseStore((s) => s.startDate);
  const log = useBeBodywiseStore((s) => s.log);
  const gender = useBeBodywiseStore((s) => s.gender);
  const faceCheckConsent = useBeBodywiseStore((s) => s.faceCheckConsent);
  const hasFaceReference = useBeBodywiseStore((s) => s.hasFaceReference);
  const hasFaceAvatar = useBeBodywiseStore((s) => s.hasFaceAvatar);
  const addWeeklyPhoto = useBeBodywiseStore((s) => s.addWeeklyPhoto);
  const setFaceConsent = useBeBodywiseStore((s) => s.setFaceConsent);
  const saveFaceEnrolment = useBeBodywiseStore((s) => s.saveFaceEnrolment);
  const updateProfileAvatar = useBeBodywiseStore((s) => s.updateProfileAvatar);
  const updateRollingFaceGallery = useBeBodywiseStore((s) => s.updateRollingFaceGallery);
  const deleteBwPhoto = useBeBodywiseStore((s) => s.deleteBwPhoto);
  const deleteMyFaceData = useBeBodywiseStore((s) => s.deleteMyFaceData);

  const stats = computeStreak(startDate, log);
  const verifiedCheckups = getVerifiedCheckups(checkups);
  const verdict = summariseProgress(checkups, stats.doneCount, stats.consistencyPct);
  const latestRating = verifiedCheckups[verifiedCheckups.length - 1]?.rating ?? null;
  const coachNote = adaptBwPlan(latestRating, stats.consistencyPct);

  const currentWeek = Math.floor(stats.totalDaysSinceStart / 7);
  const lastWeekly = [...checkups].reverse().find((c) => c.kind !== 'snap') ?? null;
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
  const [updatingProfile, setUpdatingProfile] = useState(false);
  const [gallery, setGallery] = useState<FaceReferenceEntry[]>([]);

  const [rating, setRating] = useState(3);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [montageOpen, setMontageOpen] = useState(false);
  const [deleteFaceOpen, setDeleteFaceOpen] = useState(false);
  const [deleteFaceCountdown, setDeleteFaceCountdown] = useState(5);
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
          prev === null ? null : (prev - 1 + checkups.length) % checkups.length
        );
      } else if (e.key === 'ArrowRight') {
        setViewerIndex((prev) => (prev === null ? null : (prev + 1) % checkups.length));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [checkups.length, viewerIndex]);

  useEffect(() => {
    if (!deleteFaceOpen) return;
    setDeleteFaceCountdown(5);
    const interval = window.setInterval(() => {
      setDeleteFaceCountdown((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDeleteFaceOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [deleteFaceOpen]);

  useEffect(() => {
    if (faceCheckConsent === 'granted' && hasFaceReference) {
      void getFaceGallery().then(setGallery);
    } else {
      setGallery([]);
    }
  }, [faceCheckConsent, hasFaceReference]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  useEffect(() => {
    if (cameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraOpen]);

  useEffect(() => {
    let active = true;
    const created: string[] = [];
    async function load() {
      const next: Record<string, string> = {};
      for (const c of checkups) {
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
    if (checkups.length > 0) void load();
    return () => {
      active = false;
      created.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [checkups]);

  const handleOpenSimpleCamera = async () => {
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

  const handleSimpleCapture = async () => {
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
      setPendingEval(null);
    } catch {
      setError('Could not process captured photo.');
    }
  };

  const handleSimpleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setError(null);
      stopCamera();
      const processed = await processPhotoOnDevice(file);
      setPending(processed);
      setPendingEval(null);
    } catch {
      setError('Could not process that image.');
    }
  };

  const handleSave = async (overrideStatus?: SamePersonStatus) => {
    if (!pending) return;
    if (samePersonActive && (!pendingEval || pendingEval.outcome !== 'match')) {
      setError('Only photos matching your enrolled face can be saved.');
      return;
    }
    const status: SamePersonStatus =
      overrideStatus ?? (pendingEval?.outcome === 'match' ? 'match' : 'skipped');

    await addWeeklyPhoto(
      pending.blob,
      rating,
      note.trim() || (captureKind === 'snap' ? 'In-between snap' : `Week ${currentWeek} check-in`),
      undefined,
      captureKind,
      status,
      Boolean(pendingEval?.lowConfidence)
    );

    if (status === 'match' && pendingEmbedding && pendingEval) {
      await updateRollingFaceGallery(pendingEmbedding, pendingEval.score, pendingGoodQuality);
      // Update profile picture to the latest matched photo
      try {
        const size = FACE_CHECK_CONFIG.limits.avatarSizePx;
        const bitmap =
          typeof createImageBitmap === 'function' ? await createImageBitmap(pending.blob) : null;
        if (bitmap) {
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const side = Math.min(bitmap.width, bitmap.height);
          const sx = (bitmap.width - side) / 2;
          const sy = (bitmap.height - side) / 2;
          canvas.getContext('2d')?.drawImage(bitmap, sx, sy, side, side, 0, 0, size, size);
          bitmap.close();
          const avatarBlob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.88)
          );
          if (avatarBlob) {
            await updateProfileAvatar(avatarBlob);
          }
        }
      } catch {
        // Ignore if canvas avatar encoding unavailable
      }
      const updated = await getFaceGallery();
      setGallery(updated);
    }

    URL.revokeObjectURL(pending.previewUrl);
    setPending(null);
    setPendingEval(null);
    setPendingEmbedding(null);
    setPendingGoodQuality(false);
    setIsRetakeAfterUncertain(false);
    setNote('');
  };

  const clearPending = () => {
    if (pending) URL.revokeObjectURL(pending.previewUrl);
    setPending(null);
    setPendingEval(null);
    setPendingEmbedding(null);
  };

  const firstVerified = verifiedCheckups[0];
  const lastVerified = verifiedCheckups[verifiedCheckups.length - 1];
  const firstUrl = firstVerified?.photoKey ? urls[firstVerified.photoKey] : undefined;
  const lastUrl = lastVerified?.photoKey ? urls[lastVerified.photoKey] : undefined;
  const samePersonActive = faceCheckConsent === 'granted' && hasFaceReference;

  return (
    <div className="space-y-5">
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ProfileAvatar hasFaceAvatar={hasFaceAvatar} fallbackGender={gender} size={48} />
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                {weeklyDue ? (
                  <Chip tone="warn">Week {currentWeek} check-in required</Chip>
                ) : (
                  <Chip tone="green">
                    <Check className="w-3 h-3 mr-1 inline" aria-hidden="true" />
                    Week {currentWeek} check-in logged
                  </Chip>
                )}
                <span className="text-xs text-[var(--ink-muted)]">In-between snaps anytime</span>
              </div>
              <h1 className="text-2xl font-extrabold m-0">Progress &amp; photo check-ins</h1>
            </div>
          </div>

          {(checkups.length > 0 || hasFaceReference || hasFaceAvatar) && (
            <Button type="button" variant="danger" onClick={() => setDeleteFaceOpen(true)}>
              <Trash2 className="w-4 h-4 mr-1.5" aria-hidden="true" />
              Delete my face data
            </Button>
          )}
        </div>
        <Notice>
          <strong>Adaptive guidance:</strong> {coachNote}
        </Notice>
        <Notice tone="warn">
          <strong>Honest verdict:</strong> {verdict.message}
        </Notice>
        {samePersonActive && (
          <p className="text-xs text-[var(--ink-muted)] m-0">{FACE_CHECK_CONFIG.copy.disclaimer}</p>
        )}
      </Card>

      {updatingProfile && (
        <EnrolFlow
          onComplete={async (newGallery, avatarBlob, baselineBlob) => {
            await saveFaceEnrolment(newGallery, avatarBlob);
            setGallery(newGallery);
            if (!updatingProfile && checkups.length === 0) {
              await addWeeklyPhoto(
                baselineBlob,
                3,
                'Week 0 baseline',
                undefined,
                'weekly',
                'match',
                false
              );
            }
            setUpdatingProfile(false);
          }}
          onCancel={() => {
            setUpdatingProfile(false);
            if (!hasFaceReference) setFaceConsent('skipped');
          }}
        />
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-[var(--green-soft)] text-[var(--green-btn)] flex items-center justify-center shrink-0">
                <Camera className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-extrabold m-0 leading-tight">Add a photo</h2>
                <p className="text-xs text-[var(--ink-muted)] m-0">Private on-device check-in</p>
              </div>
            </div>
            {weeklyDue ? (
              <Chip tone="warn">
                <CalendarCheck className="w-3 h-3 mr-1 inline" aria-hidden="true" />
                Weekly photo
              </Chip>
            ) : (
              <Chip tone="green">
                <Sparkles className="w-3 h-3 mr-1 inline" aria-hidden="true" />
                Progress photo · {daysUntilNextWeekly}d to weekly
              </Chip>
            )}
          </div>

          {cameraOpen ? (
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
                  <Button type="button" onClick={() => void handleSimpleCapture()}>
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
                  if (samePersonActive) {
                    setCameraOpen(true);
                  } else {
                    void handleOpenSimpleCamera();
                  }
                }}
                className="flex flex-col items-center justify-center gap-1.5 min-h-[96px] p-3.5 rounded-[16px] border border-[var(--green-btn)]/30 bg-[var(--green-soft)]/55 hover:bg-[var(--green-soft)] hover:border-[var(--green-btn)] transition-all cursor-pointer text-center"
              >
                <span className="w-9 h-9 rounded-full bg-[var(--green-btn)] text-white flex items-center justify-center shadow-sm">
                  <ScanFace className="w-4 h-4" aria-hidden="true" />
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
                    onChange={(e) => void handleSimpleFile(e)}
                    className="sr-only"
                  />
                </label>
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

              {pending.warnings.length > 0 && (
                <Notice tone="warn">{pending.warnings.join(' ')}</Notice>
              )}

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

              {pendingEval && pendingEval.outcome === 'no-match' ? (
                (() => {
                  const isLegacyFormat =
                    Boolean(pendingEmbedding) &&
                    gallery.some((g) => g.embedding.length !== pendingEmbedding!.length);
                  return (
                    <div className="rounded-[16px] border border-[#f0c7cd] bg-[#fdf4f5] dark:bg-[#2a1518] dark:border-[#6e2b33] p-4 space-y-3.5">
                      <div className="flex items-start gap-3">
                        <span className="w-9 h-9 rounded-full bg-[#fae2e5] dark:bg-[#4b1d23] text-[#b4233c] dark:text-[#ff9aa8] flex items-center justify-center shrink-0">
                          <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                        </span>
                        <div className="space-y-0.5 min-w-0">
                          <p className="m-0 text-sm font-extrabold text-[var(--ink)]">
                            {isLegacyFormat
                              ? 'Profile photo needs a quick refresh'
                              : 'Doesn’t match profile'}
                          </p>
                          <p className="m-0 text-xs text-[var(--ink-muted)] leading-relaxed">
                            {isLegacyFormat
                              ? 'Your saved profile used an older format. Tap Update profile once to refresh it.'
                              : `${pendingEval.message} This photo cannot be saved.`}
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            clearPending();
                            setCameraOpen(true);
                          }}
                          className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--card-muted)] text-xs font-bold text-[var(--ink)] transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Retake</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            clearPending();
                            setUpdatingProfile(true);
                          }}
                          className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 rounded-xl bg-[var(--green-btn)] hover:bg-[var(--green-btn-hover)] text-xs font-bold text-white transition-colors cursor-pointer shadow-sm"
                        >
                          <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Update profile</span>
                        </button>
                      </div>
                    </div>
                  );
                })()
              ) : !samePersonActive || pendingEval?.outcome === 'match' ? (
                <>
                  <label className="flex flex-col gap-1 text-sm font-bold">
                    <span>How does it look/feel? (1–5)</span>
                    <select
                      value={rating}
                      onChange={(e) => setRating(Number(e.target.value))}
                      className="min-h-[44px] px-3 py-2 rounded-[12px] border border-[var(--border)] bg-[var(--card)]"
                    >
                      <option value={1}>1 — Irritated / worse</option>
                      <option value={2}>2 — Unsure / sensitive</option>
                      <option value={3}>3 — Steady</option>
                      <option value={4}>4 — Looking calmer</option>
                      <option value={5}>5 — Clear improvement</option>
                    </select>
                  </label>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Optional note (e.g. calmer around chin)"
                    aria-label="Optional photo note"
                    maxLength={80}
                    className="w-full min-h-[44px] px-3 py-2 rounded-[12px] border border-[var(--border)] bg-[var(--card)] text-sm"
                  />
                  <Button type="button" onClick={() => void handleSave()}>
                    Save {captureKind === 'snap' ? 'progress photo' : 'weekly check-in'}
                  </Button>
                </>
              ) : null}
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
            <FaceAlignedCompare firstUrl={firstUrl} lastUrl={lastUrl} />
          ) : (
            <Notice>
              Save at least 2 verified photos (weekly or in-between) to unlock the comparison
              slider.
            </Notice>
          )}
        </Card>
      </div>

      {checkups.length > 0 && (
        <Card className="space-y-3">
          <h2 className="text-lg font-extrabold m-0">Photo timeline ({checkups.length})</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {checkups.map((c, idx) => {
              const thumb = c.photoKey ? urls[c.photoKey] : undefined;
              const isSnap = c.kind === 'snap';
              const isUnverified = c.samePersonStatus === 'unverified';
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
                        alt={c.note || (isSnap ? 'In-between snap' : `Check-in ${idx}`)}
                        className="w-full aspect-square object-cover"
                      />
                    ) : (
                      <div className="w-full aspect-square bg-[var(--card-muted)]" />
                    )}
                    <div className="p-2.5 space-y-1 text-xs">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-[var(--ink)]">
                          {idx === 0 ? 'Week 0' : isSnap ? 'In-between' : 'Weekly'}
                        </span>
                        <span className="text-[var(--ink-muted)]">{c.rating}/5</span>
                      </div>
                      {isUnverified && (
                        <Chip tone="berry" className="text-[10px] px-2 py-0.5">
                          Unverified
                        </Chip>
                      )}
                      <div className="text-[11px] text-[var(--ink-muted)] truncate">{c.date}</div>
                    </div>
                  </button>
                  {idx > 0 && c.photoKey && (
                    <button
                      type="button"
                      aria-label={`Delete ${isSnap ? 'in-between' : 'weekly'} photo`}
                      onClick={() => void deleteBwPhoto(c.photoKey!)}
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
        checkups[viewerIndex] &&
        (() => {
          const item = checkups[viewerIndex]!;
          const photoUrl = item.photoKey ? urls[item.photoKey] : undefined;
          const isSnap = item.kind === 'snap';
          const label =
            viewerIndex === 0 ? 'Week 0' : isSnap ? 'In-between snap' : 'Weekly check-in';
          return (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="timeline-photo-title"
              className="fixed inset-0 z-50 flex items-center justify-center p-4"
            >
              <button
                type="button"
                aria-label="Close photo view"
                onClick={() => setViewerIndex(null)}
                className="fixed inset-0 bg-black/70 backdrop-blur-sm cursor-default"
              />
              <Card className="relative z-10 w-full max-w-[520px] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 id="timeline-photo-title" className="text-base font-extrabold m-0">
                      {label} · {item.rating}/5
                    </h2>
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
                        <span className="text-xs font-bold min-w-[32px] text-center tabular-nums">
                          {viewerZoom}x
                        </span>
                        <button
                          type="button"
                          aria-label="Zoom in"
                          disabled={viewerZoom >= 3}
                          onClick={() =>
                            setViewerZoom((z) => Math.min(3, Number((z + 0.5).toFixed(1))))
                          }
                          className="w-8 h-8 rounded-full bg-[var(--card-muted)] hover:bg-[var(--border)] disabled:opacity-40 flex items-center justify-center cursor-pointer"
                        >
                          <ZoomIn className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <a
                          href={photoUrl}
                          download={`bloom-${isSnap ? 'snap' : `week-${viewerIndex}`}-${item.date}.jpg`}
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
                              void deleteBwPhoto(key);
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
                      {checkups.length > 1 && (
                        <>
                          <button
                            type="button"
                            aria-label="Previous photo"
                            onPointerDown={(e) => e.stopPropagation()}
                            onPointerUp={(e) => e.stopPropagation()}
                            onClick={() =>
                              setViewerIndex((viewerIndex - 1 + checkups.length) % checkups.length)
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
                            onClick={() => setViewerIndex((viewerIndex + 1) % checkups.length)}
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
                  idx === 0 ? 'Week 0' : c.kind === 'snap' ? 'Progress photo' : 'Weekly check-in',
                date: c.date,
                rating: c.rating,
                ...(c.note ? { note: c.note } : {})
              }
            ];
          });
          return montageFrames.length >= 2 ? (
            <JourneyMontageModal frames={montageFrames} onClose={() => setMontageOpen(false)} />
          ) : null;
        })()}

      {deleteFaceOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-face-title"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <Card className="w-full max-w-[420px] space-y-4">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-full bg-[#fae2e5] dark:bg-[#4b1d23] text-[#b4233c] dark:text-[#ff9aa8] flex items-center justify-center shrink-0">
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </span>
              <div className="space-y-1">
                <h2 id="delete-face-title" className="text-lg font-extrabold m-0">
                  Delete your face data?
                </h2>
                <p className="text-sm text-[var(--ink-muted)] m-0 leading-relaxed">
                  This will permanently remove your face reference, profile picture, and all saved
                  progress photos on this device.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
              <Button type="button" variant="secondary" onClick={() => setDeleteFaceOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="danger"
                disabled={deleteFaceCountdown > 0}
                onClick={async () => {
                  setDeleteFaceOpen(false);
                  await deleteMyFaceData();
                }}
              >
                {deleteFaceCountdown > 0
                  ? `Confirm delete (${deleteFaceCountdown}s)`
                  : 'Confirm delete'}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
