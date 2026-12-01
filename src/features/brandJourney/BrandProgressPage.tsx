import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Camera, Check, Upload, X } from 'lucide-react';
import { type JourneyBrandId } from '@/data/brands/brandConfigs';
import { adaptBwPlan } from '@/domain/beBodywise/specialistEngine';
import { summariseProgress } from '@/domain/checkup/progressEngine';
import { computeStreak } from '@/domain/streak/streakEngine';
import { processPhotoOnDevice, type ProcessedPhoto } from '@/lib/image/processPhoto';
import { getPhoto } from '@/lib/storage/photoStore';
import { useBrandStore } from '@/store/useBrandStore';
import { Button, Card, Chip, Notice } from '@/ui';

export function BrandProgressPage({ brandId }: { brandId: JourneyBrandId }) {
  const slice = useBrandStore((s) => s.brands[brandId]);
  const addWeeklyPhoto = useBrandStore((s) => s.addWeeklyPhoto);
  const deleteAllPhotos = useBrandStore((s) => s.deleteAllPhotos);

  const stats = computeStreak(slice.startDate, slice.log);
  const verdict = summariseProgress(slice.checkups, stats.doneCount, stats.consistencyPct);
  const latestRating = slice.checkups[slice.checkups.length - 1]?.rating ?? null;
  const coachNote = adaptBwPlan(latestRating, stats.consistencyPct);

  const currentWeek = Math.floor(stats.totalDaysSinceStart / 7);
  const weeklyCount = slice.checkups.filter((c) => c.kind !== 'snap').length;
  const weeklyDue = weeklyCount <= currentWeek;

  const [captureKind, setCaptureKind] = useState<'weekly' | 'snap'>(() =>
    weeklyDue ? 'weekly' : 'snap'
  );
  const [pending, setPending] = useState<ProcessedPhoto | null>(null);
  const [rating, setRating] = useState(3);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [sliderPos, setSliderPos] = useState(50);
  const [urls, setUrls] = useState<Record<string, string>>({});

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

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

  const handleSave = async () => {
    if (!pending) return;
    await addWeeklyPhoto(
      brandId,
      pending.blob,
      rating,
      note.trim() || (captureKind === 'snap' ? 'In-between snap' : `Week ${currentWeek} check-in`),
      undefined,
      captureKind
    );
    URL.revokeObjectURL(pending.previewUrl);
    setPending(null);
    setNote('');
    setCaptureKind('snap');
  };

  const firstUrl = slice.checkups[0]?.photoKey ? urls[slice.checkups[0].photoKey] : undefined;
  const lastUrl = slice.checkups[slice.checkups.length - 1]?.photoKey
    ? urls[slice.checkups[slice.checkups.length - 1]!.photoKey!]
    : undefined;

  return (
    <div className="space-y-5 max-w-[780px] mx-auto">
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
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
            <h2 className="text-lg font-extrabold m-0">Add a photo</h2>
            <div
              role="tablist"
              aria-label="Photo check-in type"
              className="inline-flex p-1 rounded-full border border-[var(--border)] bg-[var(--card-muted)]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={captureKind === 'weekly'}
                onClick={() => setCaptureKind('weekly')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  captureKind === 'weekly'
                    ? 'bg-[var(--green-btn)] text-white'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                Weekly {weeklyDue ? '(Required)' : ''}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={captureKind === 'snap'}
                onClick={() => setCaptureKind('snap')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  captureKind === 'snap'
                    ? 'bg-[var(--green-btn)] text-white'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                In-between snap (Anytime)
              </button>
            </div>
          </div>

          {cameraOpen ? (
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
          ) : (
            <div className="flex flex-wrap gap-2.5">
              <Button type="button" variant="secondary" onClick={() => void handleOpenCamera()}>
                <Camera className="w-4 h-4 mr-1.5" aria-hidden="true" />
                Use camera
              </Button>
              <label className="inline-flex items-center justify-center rounded-full px-4 min-h-[44px] text-sm font-bold border border-[var(--border)] bg-[var(--card-muted)] text-[var(--ink)] hover:border-[var(--green-btn)] transition-colors cursor-pointer">
                <Upload className="w-4 h-4 mr-1.5" aria-hidden="true" />
                <span>Upload</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="user"
                  aria-label="Upload progress photo"
                  onChange={(e) => void handleFile(e)}
                  className="sr-only"
                />
              </label>
            </div>
          )}

          {error && <Notice tone="berry">{error}</Notice>}

          {pending && (
            <div className="space-y-3">
              <img
                src={pending.previewUrl}
                alt="Progress check-in preview"
                className="w-full max-h-[220px] object-cover rounded-[14px]"
              />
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
                placeholder="Optional note"
                aria-label="Optional photo note"
                maxLength={80}
                className="w-full min-h-[44px] px-3 py-2 rounded-[12px] border border-[var(--border)] bg-[var(--card)] text-sm"
              />
              <Button type="button" onClick={() => void handleSave()}>
                Save {captureKind === 'snap' ? 'in-between snap' : 'weekly check-in'}
              </Button>
            </div>
          )}
        </Card>

        <Card className="space-y-3">
          <h2 className="text-lg font-extrabold m-0">Compare Week 0 vs. Latest</h2>
          {firstUrl && lastUrl && slice.checkups.length >= 2 ? (
            <>
              <div className="relative w-full aspect-[4/3] rounded-[14px] overflow-hidden border border-[var(--border)] bg-black">
                <img
                  src={firstUrl}
                  alt="Week 0"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{ clipPath: `inset(0 0 0 ${sliderPos}%)` }}
                >
                  <img
                    src={lastUrl}
                    alt="Latest"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={sliderPos}
                onChange={(e) => setSliderPos(Number(e.target.value))}
                aria-label="Weekly before and after slider"
                className="w-full min-h-[44px]"
              />
            </>
          ) : (
            <Notice>
              Save at least 2 photos (weekly or in-between) to unlock the comparison slider.
            </Notice>
          )}
        </Card>
      </div>

      {slice.checkups.length > 0 && (
        <Card className="space-y-3">
          <h2 className="text-lg font-extrabold m-0">Photo timeline ({slice.checkups.length})</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {slice.checkups.map((c, idx) => {
              const thumb = c.photoKey ? urls[c.photoKey] : undefined;
              const isSnap = c.kind === 'snap';
              return (
                <div
                  key={c.photoKey ?? idx}
                  className="rounded-[16px] border border-[var(--border)] bg-[var(--card-muted)]/60 overflow-hidden"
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
                  <div className="p-2.5 space-y-0.5 text-xs">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-bold text-[var(--ink)]">
                        {idx === 0 ? 'Week 0' : isSnap ? 'In-between' : 'Weekly'}
                      </span>
                      <span className="text-[var(--ink-muted)]">{c.rating}/5</span>
                    </div>
                    <div className="text-[11px] text-[var(--ink-muted)] truncate">{c.date}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
