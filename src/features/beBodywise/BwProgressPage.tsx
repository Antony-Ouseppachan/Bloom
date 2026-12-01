import { useEffect, useState, type ChangeEvent } from 'react';
import { adaptBwPlan } from '@/domain/beBodywise/specialistEngine';
import { summariseProgress } from '@/domain/checkup/progressEngine';
import { computeStreak } from '@/domain/streak/streakEngine';
import { processPhotoOnDevice, type ProcessedPhoto } from '@/lib/image/processPhoto';
import { getPhoto } from '@/lib/storage/photoStore';
import { useBeBodywiseStore } from '@/store/useBeBodywiseStore';
import { Button, Card, Notice } from '@/ui';

export function BwProgressPage() {
  const checkups = useBeBodywiseStore((s) => s.checkups);
  const startDate = useBeBodywiseStore((s) => s.startDate);
  const log = useBeBodywiseStore((s) => s.log);
  const addWeeklyPhoto = useBeBodywiseStore((s) => s.addWeeklyPhoto);
  const deleteAllBwPhotos = useBeBodywiseStore((s) => s.deleteAllBwPhotos);

  const stats = computeStreak(startDate, log);
  const verdict = summariseProgress(checkups, stats.doneCount, stats.consistencyPct);
  const latestRating = checkups[checkups.length - 1]?.rating ?? null;
  const coachNote = adaptBwPlan(latestRating, stats.consistencyPct);

  const [pending, setPending] = useState<ProcessedPhoto | null>(null);
  const [rating, setRating] = useState(3);
  const [sliderPos, setSliderPos] = useState(50);
  const [urls, setUrls] = useState<Record<string, string>>({});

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

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const processed = await processPhotoOnDevice(file);
    setPending(processed);
  };

  const firstUrl = checkups[0]?.photoKey ? urls[checkups[0].photoKey] : undefined;
  const lastUrl = checkups[checkups.length - 1]?.photoKey
    ? urls[checkups[checkups.length - 1]!.photoKey!]
    : undefined;

  return (
    <div className="space-y-4">
      <Notice tone="sky">
        <strong>Your photos never leave this device.</strong> Stored only in your browser’s
        IndexedDB.
      </Notice>

      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-extrabold m-0">Weekly progress &amp; adaptive notes</h1>
          {checkups.length > 0 && (
            <Button type="button" variant="danger" onClick={() => void deleteAllBwPhotos()}>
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
        <Card className="space-y-3">
          <h2 className="text-lg font-extrabold m-0">Log Week {checkups.length} photo</h2>
          <input type="file" accept="image/*" capture="user" onChange={(e) => void handleFile(e)} />
          {pending && (
            <div className="space-y-3">
              <img
                src={pending.previewUrl}
                alt="Weekly check-in preview"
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
              <Button
                type="button"
                onClick={async () => {
                  await addWeeklyPhoto(pending.blob, rating);
                  URL.revokeObjectURL(pending.previewUrl);
                  setPending(null);
                }}
              >
                Save on-device
              </Button>
            </div>
          )}
        </Card>

        <Card className="space-y-3">
          <h2 className="text-lg font-extrabold m-0">Compare Week 0 vs. Latest</h2>
          {firstUrl && lastUrl && checkups.length >= 2 ? (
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
            <Notice>Save at least 2 weekly photos to unlock the comparison slider.</Notice>
          )}
        </Card>
      </div>
    </div>
  );
}
