import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Camera, RotateCcw, Upload } from 'lucide-react';
import { FACE_CHECK_CONFIG } from '@/domain/face/config';
import { checkEnrolmentConsistency, type FaceReferenceEntry } from '@/domain/face/match';
import { Button, Card, Chip, Notice } from '@/ui';
import { CaptureCoach, type CapturedFrameResult } from './CaptureCoach';
import { useFaceLandmarker } from './useFaceLandmarker';

const ENROL_STEPS: Array<{ target: 'front' | 'left' | 'right'; title: string; hint: string }> = [
  { target: 'front', title: 'Step 1 of 3 · Look straight ahead', hint: 'Faces the camera evenly.' },
  {
    target: 'left',
    title: 'Step 2 of 3 · Slight left turn',
    hint: 'Turn your head slightly left.'
  },
  {
    target: 'right',
    title: 'Step 3 of 3 · Slight right turn',
    hint: 'Turn your head slightly right.'
  }
];

interface EnrolFlowProps {
  onComplete: (
    gallery: FaceReferenceEntry[],
    avatarBlob: Blob,
    baselineBlob: Blob
  ) => Promise<void> | void;
  onCancel: () => void;
}

function cropSquareAvatar(
  sourceCanvas: HTMLCanvasElement,
  bounds: { x: number; y: number; width: number; height: number },
  zoom: number,
  offsetY: number
): Promise<Blob> {
  const size = FACE_CHECK_CONFIG.limits.avatarSizePx;
  const out = document.createElement('canvas');
  out.width = size;
  out.height = size;
  const ctx = out.getContext('2d');
  if (!ctx) return Promise.reject(new Error('Canvas unavailable'));

  const sw = sourceCanvas.width;
  const sh = sourceCanvas.height;
  const baseSide =
    bounds.width > 0 && bounds.height > 0
      ? Math.max(bounds.width * sw, bounds.height * sh) * 1.45
      : Math.min(sw, sh) * 0.85;
  const side = Math.max(32, baseSide / zoom);
  const cx = bounds.width > 0 ? (bounds.x + bounds.width / 2) * sw : sw / 2;
  const cy =
    (bounds.height > 0 ? (bounds.y + bounds.height / 2) * sh : sh / 2) + offsetY * sh * 0.2;

  const sx = Math.max(0, Math.min(sw - side, cx - side / 2));
  const sy = Math.max(0, Math.min(sh - side, cy - side / 2));
  ctx.drawImage(sourceCanvas, sx, sy, side, side, 0, 0, size, size);

  return new Promise((resolve, reject) => {
    out.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Could not encode avatar'))),
      'image/jpeg',
      0.88
    );
  });
}

export function EnrolFlow({ onComplete, onCancel }: EnrolFlowProps) {
  const { analyzeFrame } = useFaceLandmarker(true);
  const [stepIndex, setStepIndex] = useState(0);
  const [frames, setFrames] = useState<CapturedFrameResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1.1);
  const [offsetY, setOffsetY] = useState(0);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [avatarBlob, setAvatarBlob] = useState<Blob | null>(null);
  const [saving, setSaving] = useState(false);

  const previewUrlRef = useRef<string | null>(null);
  const isAdjusting = frames.length === 3;
  const frontalFrame = frames[0] ?? null;

  useEffect(() => {
    if (!isAdjusting || !frontalFrame) return;
    let active = true;
    void cropSquareAvatar(
      frontalFrame.canvas,
      frontalFrame.analysis.pose.bounds,
      zoom,
      offsetY
    ).then((blob) => {
      if (!active) return;
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
      const url = URL.createObjectURL(blob);
      previewUrlRef.current = url;
      setAvatarBlob(blob);
      setAvatarPreviewUrl(url);
    });
    return () => {
      active = false;
    };
  }, [frontalFrame, isAdjusting, offsetY, zoom]);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  const handleCapturedFrame = (captured: CapturedFrameResult) => {
    setError(null);
    if (captured.analysis.pose.faceCount === 0) {
      setError('I can’t see your face in that frame. Let’s try again.');
      return;
    }
    if (captured.analysis.pose.faceCount > 1) {
      setError('Just one person, please.');
      return;
    }

    const next = [...frames, captured];
    if (next.length < 3) {
      setFrames(next);
      setStepIndex(next.length);
      return;
    }

    const embeddings = next
      .map((f) => f.analysis.embedding)
      .filter((e): e is number[] => Array.isArray(e));
    if (embeddings.length === 3 && !checkEnrolmentConsistency(embeddings)) {
      setFrames([]);
      setStepIndex(0);
      setError('Those 3 frames looked quite different. Please retry in steadier light.');
      return;
    }

    setFrames(next);
  };

  const handleUploadFallback = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement('canvas');
      const maxDim = FACE_CHECK_CONFIG.limits.uploadMaxDim;
      const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();

      const analysis = await analyzeFrame(canvas, { mode: 'IMAGE' });
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Encode failed'))),
          'image/jpeg',
          0.86
        )
      );
      const result: CapturedFrameResult = {
        blob,
        previewUrl: URL.createObjectURL(blob),
        canvas,
        analysis
      };
      // Populate 3-view gallery from frontal upload if camera unavailable
      setFrames([result, result, result]);
    } catch {
      setError('Could not read that photo. Please try a clear JPEG or PNG.');
    }
  };

  const handleSave = async () => {
    if (!frontalFrame || !avatarBlob) return;
    setSaving(true);
    try {
      const now = new Date().toISOString();
      const gallery: FaceReferenceEntry[] = frames
        .map((f, idx) => ({
          id: `enrol-${idx}-${Date.now()}`,
          embedding: f.analysis.embedding ?? [],
          isOriginalFrontal: idx === 0,
          createdAt: now
        }))
        .filter((g) => g.embedding.length > 0);
      await onComplete(gallery, avatarBlob, frontalFrame.blob);
    } finally {
      setSaving(false);
    }
  };

  if (isAdjusting) {
    return (
      <Card className="space-y-4">
        <Chip tone="green">Profile picture ready</Chip>
        <h2 className="text-xl font-extrabold m-0">Adjust your profile picture</h2>
        <p className="text-sm text-[var(--ink-muted)] m-0">
          This 256 px square picture becomes your Bloom avatar and keeps your weekly check-ins
          grouped to you.
        </p>

        {avatarPreviewUrl && (
          <div className="flex justify-center">
            <img
              src={avatarPreviewUrl}
              alt="Cropped profile preview"
              className="w-40 h-40 rounded-full object-cover border-4 border-[var(--green-btn)] shadow-md"
            />
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-xs font-bold">
            <span>Zoom ({zoom.toFixed(1)}x)</span>
            <input
              type="range"
              min={0.9}
              max={1.8}
              step={0.1}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-bold">
            <span>Vertical position</span>
            <input
              type="range"
              min={-0.6}
              max={0.6}
              step={0.1}
              value={offsetY}
              onChange={(e) => setOffsetY(Number(e.target.value))}
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Button type="button" disabled={saving} onClick={() => void handleSave()}>
            {saving ? 'Saving...' : 'Save profile picture & baseline'}
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setFrames([]);
              setStepIndex(0);
            }}
          >
            <RotateCcw className="w-4 h-4 mr-1.5" aria-hidden="true" />
            Retake 3 frames
          </Button>
        </div>
      </Card>
    );
  }

  const currentStep = ENROL_STEPS[stepIndex]!;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <Chip tone="green">{currentStep.title}</Chip>
        <span className="text-xs text-[var(--ink-muted)]">{currentStep.hint}</span>
      </div>

      {error && <Notice tone="warn">{error}</Notice>}

      <CaptureCoach
        title={currentStep.title}
        enrolTarget={{ targetYaw: currentStep.target }}
        onCapture={handleCapturedFrame}
        onCancel={onCancel}
        showGhostOutline
      />

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[var(--border)] bg-[var(--card)] text-xs font-bold cursor-pointer hover:border-[var(--green-btn)]">
          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Or upload a clear front photo instead</span>
          <input type="file" accept="image/*" onChange={handleUploadFallback} className="sr-only" />
        </label>
        <span className="inline-flex items-center gap-1 text-xs text-[var(--ink-muted)]">
          <Camera className="w-3.5 h-3.5" aria-hidden="true" />
          {frames.length}/3 frames saved
        </span>
      </div>

      {frames.length > 0 && (
        <div className="flex items-center gap-2 pt-1" aria-label="Captured frames">
          {frames.map((frame, idx) => (
            <div
              key={`${idx}-${frame.previewUrl}`}
              className="relative w-14 h-14 rounded-xl overflow-hidden border-2 border-[var(--green-btn)] bg-black/5 shrink-0"
            >
              <img
                src={frame.previewUrl}
                alt={`Captured frame ${idx + 1}`}
                className="w-full h-full object-cover scale-x-[-1]"
              />
              <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-black/70 text-[10px] font-bold text-white">
                {idx + 1}/3
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
