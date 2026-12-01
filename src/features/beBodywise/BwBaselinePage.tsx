import { useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { processPhotoOnDevice, type ProcessedPhoto } from '@/lib/image/processPhoto';
import { useBeBodywiseStore } from '@/store/useBeBodywiseStore';
import { Button, Card, Chip, Notice } from '@/ui';

export function BwBaselinePage() {
  const navigate = useNavigate();
  const track = useBeBodywiseStore((s) => s.track) ?? 'skin';
  const addWeeklyPhoto = useBeBodywiseStore((s) => s.addWeeklyPhoto);

  const [pending, setPending] = useState<ProcessedPhoto | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setError(null);
      const processed = await processPhotoOnDevice(file);
      setPending(processed);
    } catch {
      setError('Could not process that image.');
    }
  };

  const handleSave = async () => {
    if (!pending) return;
    await addWeeklyPhoto(pending.blob, 3, 'Week 0 baseline');
    URL.revokeObjectURL(pending.previewUrl);
    navigate('/be-bodywise/plan');
  };

  return (
    <div className="max-w-[640px] mx-auto space-y-4">
      <Chip tone="green">Optional · Step 1 of tracking</Chip>
      <Card className="space-y-4">
        <h1 className="text-2xl font-extrabold m-0">
          Take a private Week 0 {track === 'skin' ? 'skin' : 'parting'} photo
        </h1>
        <Notice tone="sky">
          <strong>Your photos never leave this device.</strong> Processed locally via Canvas and
          stored only in your browser’s IndexedDB.
        </Notice>

        <div className="border-2 border-dashed border-[var(--green)] rounded-[14px] p-4 bg-[var(--green-soft)] text-sm">
          <strong>Quick guide:</strong> Face soft window light, skip flash, and use the same angle
          every week.
        </div>

        <input type="file" accept="image/*" capture="user" onChange={(e) => void handleFile(e)} />

        {error && <Notice tone="berry">{error}</Notice>}

        {pending && (
          <div className="space-y-3">
            <img
              src={pending.previewUrl}
              alt="Week 0 baseline preview"
              className="w-full max-h-[240px] object-cover rounded-[14px] border border-[var(--border)]"
            />
            {pending.warnings.length > 0 && (
              <Notice tone="warn">
                <strong>Gentle check:</strong> {pending.warnings.join(' ')}
              </Notice>
            )}
            <Button type="button" onClick={() => void handleSave()}>
              Save Week 0 &amp; see my plan
            </Button>
          </div>
        )}

        <div className="pt-2 border-t border-[var(--border)]">
          <Button type="button" variant="secondary" onClick={() => navigate('/be-bodywise/plan')}>
            Skip for now — go to my plan
          </Button>
        </div>
      </Card>
    </div>
  );
}
