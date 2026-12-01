import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { getBrandById } from '@/data';
import { summariseProgress } from '@/domain/checkup/progressEngine';
import { computeStreak } from '@/domain/streak/streakEngine';
import { processPhotoOnDevice, type ProcessedPhoto } from '@/lib/image/processPhoto';
import { getPhoto } from '@/lib/storage/photoStore';
import { useActiveJourney, useJourneyStore } from '@/store/useJourneyStore';
import { Button, Card, Notice } from '@/ui';

export function CheckupPage() {
  const active = useActiveJourney();
  const samplePhotos = useJourneyStore((s) => s.samplePhotos);
  const addPhotoCheckup = useJourneyStore((s) => s.addPhotoCheckup);
  const addParentCheckin = useJourneyStore((s) => s.addParentCheckin);
  const deleteAllPhotos = useJourneyStore((s) => s.deleteAllPhotos);
  const showToast = useJourneyStore((s) => s.showToast);

  const brand = getBrandById(active.profile?.brand ?? 'man-matters')!;
  const isParent = brand.checkupType === 'parent-checkin';
  const stats = computeStreak(active.profile?.startDate, active.log);
  const verdict = summariseProgress(active.checkups, stats.doneCount, stats.consistencyPct);

  const [pending, setPending] = useState<ProcessedPhoto | null>(null);
  const [rating, setRating] = useState(3);
  const [sliderPos, setSliderPos] = useState(50);
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});

  // Parent check-in form state
  const [heightCm, setHeightCm] = useState('');
  const [parentRating, setParentRating] = useState(3);
  const [parentNote, setParentNote] = useState('');

  useEffect(() => {
    let activeLoad = true;
    const createdUrls: string[] = [];

    async function loadUrls() {
      const next: Record<string, string> = {};
      for (const c of active.checkups) {
        if (!c.photoKey) continue;
        if (samplePhotos[c.photoKey]) {
          next[c.photoKey] = samplePhotos[c.photoKey]!;
        } else {
          const rec = await getPhoto(c.photoKey);
          if (rec) {
            const url = URL.createObjectURL(rec.blob);
            createdUrls.push(url);
            next[c.photoKey] = url;
          }
        }
      }
      if (activeLoad) setPhotoUrls(next);
    }

    if (!isParent && active.checkups.length > 0) {
      void loadUrls();
    } else {
      setPhotoUrls({});
    }

    return () => {
      activeLoad = false;
      createdUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [active.checkups, isParent, samplePhotos]);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const processed = await processPhotoOnDevice(file);
      setPending(processed);
    } catch {
      showToast('Could not process that image.');
    }
  };

  const handleSavePhoto = async () => {
    if (!pending) return;
    await addPhotoCheckup(pending.blob, rating);
    URL.revokeObjectURL(pending.previewUrl);
    setPending(null);
  };

  const handleParentSubmit = (e: FormEvent) => {
    e.preventDefault();
    const h = Number(heightCm);
    if (!h || h < 50) return;
    addParentCheckin(h, parentRating, parentNote);
    setHeightCm('');
    setParentNote('');
  };

  const firstKey = active.checkups[0]?.photoKey;
  const lastKey = active.checkups[active.checkups.length - 1]?.photoKey;
  const firstPhoto = firstKey ? photoUrls[firstKey] : undefined;
  const lastPhoto = lastKey ? photoUrls[lastKey] : undefined;

  return (
    <div className="space-y-4">
      <Notice tone="sky">
        <strong>
          {isParent
            ? 'Parent check-in only — no child photos.'
            : 'Your photos never leave this device.'}
        </strong>{' '}
        {isParent
          ? 'Track height and weekly signals privately in your browser.'
          : 'Photos are downscaled to ~800px JPEG on-device and stored only in your browser’s IndexedDB.'}
      </Notice>

      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-extrabold m-0">
              {brand.checkupGuide?.title ?? 'Monthly check-up'}
            </h1>
            <p className="text-[var(--ink-muted)] m-0">
              Honest tracking — no AI scoring, no diagnosis.
            </p>
          </div>
          {!isParent && active.checkups.length > 0 && (
            <Button type="button" variant="danger" onClick={() => void deleteAllPhotos()}>
              Delete all photos
            </Button>
          )}
        </div>

        <Notice>
          <strong>Honest verdict:</strong> {verdict.message}
        </Notice>
      </Card>

      {isParent ? (
        <Card className="space-y-4">
          <h2 className="text-xl font-bold m-0">Add monthly parent check-in</h2>
          <form onSubmit={handleParentSubmit} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-bold">Child’s height (cm)</span>
                <input
                  type="number"
                  min={60}
                  max={190}
                  required
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  placeholder="e.g. 112"
                  className="min-h-[46px] px-3 py-2 rounded-[12px] border-2 border-[var(--border)] bg-[var(--card)] text-[var(--ink)]"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-bold">How does this month look overall? (1–5)</span>
                <select
                  value={parentRating}
                  onChange={(e) => setParentRating(Number(e.target.value))}
                  className="min-h-[46px] px-3 py-2 rounded-[12px] border-2 border-[var(--border)] bg-[var(--card)] text-[var(--ink)]"
                >
                  <option value={1}>1 — Still struggling</option>
                  <option value={2}>2 — Slight change</option>
                  <option value={3}>3 — Steady</option>
                  <option value={4}>4 — Better</option>
                  <option value={5}>5 — Great month</option>
                </select>
              </label>
            </div>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-bold">
                Weekly signals (appetite, energy, sick days)
              </span>
              <input
                type="text"
                value={parentNote}
                onChange={(e) => setParentNote(e.target.value)}
                placeholder="e.g. Good appetite, 0 missed school days"
                className="min-h-[46px] px-3 py-2 rounded-[12px] border-2 border-[var(--border)] bg-[var(--card)] text-[var(--ink)]"
              />
            </label>
            <Button type="submit">Save parent check-in</Button>
          </form>

          {active.checkups.length > 0 && (
            <div className="space-y-2 pt-2">
              <h3 className="font-bold">Check-in history</h3>
              {active.checkups.map((c) => (
                <Card key={c.month} muted compact>
                  <strong>Month {c.month}</strong> ({c.date}) · Height: {c.heightCm ?? '—'} cm ·
                  Rating: {c.rating}/5
                  {c.note && <div className="text-sm text-[var(--ink-muted)]">{c.note}</div>}
                </Card>
              ))}
            </div>
          )}
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="space-y-4">
            <h2 className="text-xl font-bold m-0">
              Capture or upload Month {active.checkups.length}
            </h2>
            <div className="border-2 border-dashed border-[var(--green)] rounded-[14px] p-4 bg-[var(--green-soft)] text-center">
              <p className="font-bold mb-1.5">
                {brand.checkupGuide?.frameLabel ?? 'Centre inside frame'}
              </p>
              <ul className="text-sm text-[var(--ink-muted)] text-left list-disc pl-5 m-0">
                {(brand.checkupGuide?.tips ?? []).map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-bold">Choose photo (camera or gallery)</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => void handleFileChange(e)}
                className="min-h-[44px]"
              />
            </label>

            {pending && (
              <div className="space-y-3">
                <img
                  src={pending.previewUrl}
                  alt="Preview of check-up"
                  className="w-full max-h-[240px] object-cover rounded-[14px] border-2 border-[var(--border)]"
                />
                {pending.warnings.length > 0 ? (
                  <Notice tone="warn">
                    <strong>Gentle quality check — retake?</strong>
                    <ul className="list-disc pl-5 mt-1 mb-0">
                      {pending.warnings.map((w) => (
                        <li key={w}>{w}</li>
                      ))}
                    </ul>
                  </Notice>
                ) : (
                  <Notice tone="sky">Lighting and framing look clear!</Notice>
                )}

                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-bold">
                    How does it look to you? (1 = worse, 5 = much better)
                  </span>
                  <select
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="min-h-[46px] px-3 py-2 rounded-[12px] border-2 border-[var(--border)] bg-[var(--card)] text-[var(--ink)]"
                  >
                    <option value={1}>1 — Not great</option>
                    <option value={2}>2 — Early / unsure</option>
                    <option value={3}>3 — Steady</option>
                    <option value={4}>4 — Looking better</option>
                    <option value={5}>5 — Clear improvement</option>
                  </select>
                </label>

                <div className="flex flex-wrap gap-2.5">
                  <Button type="button" onClick={() => void handleSavePhoto()}>
                    Save on-device
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      URL.revokeObjectURL(pending.previewUrl);
                      setPending(null);
                    }}
                  >
                    Retake
                  </Button>
                </div>
              </div>
            )}
          </Card>

          <Card className="space-y-4">
            <h2 className="text-xl font-bold m-0">Compare Month 0 vs. Latest</h2>
            {firstPhoto && lastPhoto && active.checkups.length >= 2 ? (
              <>
                <div className="relative w-full max-w-[480px] aspect-[4/3] rounded-[14px] overflow-hidden border-2 border-[var(--border)] bg-black mx-auto select-none">
                  <img
                    src={firstPhoto}
                    alt="Month 0 baseline"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div
                    className="absolute inset-0 overflow-hidden"
                    style={{ clipPath: `inset(0 0 0 ${sliderPos}%)` }}
                  >
                    <img
                      src={lastPhoto}
                      alt="Latest check-up"
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  </div>
                  <div
                    className="absolute top-0 bottom-0 w-[3px] bg-white shadow pointer-events-none"
                    style={{ left: `${sliderPos}%` }}
                  />
                  <div
                    className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[var(--green-btn)] text-white border-[3px] border-white flex items-center justify-center font-extrabold text-xs pointer-events-none"
                    style={{ left: `${sliderPos}%` }}
                  >
                    ↔
                  </div>
                  <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-black/75 text-white text-xs font-bold pointer-events-none">
                    Month 0
                  </span>
                  <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-black/75 text-white text-xs font-bold pointer-events-none">
                    Month {active.checkups[active.checkups.length - 1]?.month}
                  </span>
                </div>

                <label className="flex flex-col gap-1">
                  <span className="text-sm text-[var(--ink-muted)]">
                    Slide to compare (keyboard: Left/Right arrows)
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={sliderPos}
                    onChange={(e) => {
                      const raw = Number(e.target.value);
                      const snapped =
                        Math.abs(raw - 50) <= 4 ? 50 : raw <= 4 ? 0 : raw >= 96 ? 100 : raw;
                      setSliderPos(snapped);
                    }}
                    aria-label="Before and after comparison slider"
                    className="w-full min-h-[44px]"
                  />
                </label>
              </>
            ) : (
              <Notice>
                Save at least 2 monthly photos (or load the 45-day sample journey) to unlock the
                before/after slider.
              </Notice>
            )}

            {active.checkups.length > 0 && (
              <div>
                <h3 className="font-bold mb-2">Month-by-month filmstrip</h3>
                <div className="flex gap-3 overflow-x-auto pb-2">
                  {active.checkups.map((item) => {
                    const url = item.photoKey ? photoUrls[item.photoKey] : undefined;
                    return (
                      <div
                        key={item.month}
                        className="flex-none w-[130px] bg-[var(--card-muted)] border-2 border-[var(--border)] rounded-[14px] p-2 text-center"
                      >
                        {url ? (
                          <img
                            src={url}
                            alt={`Month ${item.month}`}
                            className="w-full h-24 object-cover rounded-[10px] mb-1.5"
                          />
                        ) : (
                          <div className="h-24 flex items-center justify-center text-xs text-[var(--ink-muted)]">
                            No photo
                          </div>
                        )}
                        <div className="text-xs font-bold">Month {item.month}</div>
                        <div className="text-xs text-[var(--ink-muted)]">
                          Rating: {item.rating}/5
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
