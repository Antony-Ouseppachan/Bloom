import { useState, type ChangeEvent } from 'react';
import { ImagePlus } from 'lucide-react';
import { FACE_CHECK_CONFIG } from '@/domain/face/config';
import type { FaceReferenceEntry, SamePersonEvaluation } from '@/domain/face/match';
import { evaluateUploadQuality, type UploadQualityReport } from '@/domain/face/quality';
import { Notice } from '@/ui';
import { useFaceLandmarker } from './useFaceLandmarker';

export interface AnalyzedUploadResult {
  blob: Blob;
  previewUrl: string;
  quality: UploadQualityReport;
  evaluation: SamePersonEvaluation | null;
  embedding: number[] | null;
}

interface UploadCheckProps {
  gallery: readonly FaceReferenceEntry[];
  isRetakeAfterUncertain?: boolean;
  onAnalyzed: (result: AnalyzedUploadResult) => void;
  variant?: 'default' | 'tile';
}

async function decodeAndStripExif(
  file: File,
  maxDim: number
): Promise<{ canvas: HTMLCanvasElement; origW: number; origH: number }> {
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(file);
    try {
      const origW = bitmap.width;
      const origH = bitmap.height;
      const scale = Math.min(1, maxDim / Math.max(origW, origH));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(origW * scale));
      canvas.height = Math.max(1, Math.round(origH * scale));
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      return { canvas, origW, origH };
    } finally {
      bitmap.close();
    }
  }

  // Fallback for environments without createImageBitmap
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const origW = img.width;
      const origH = img.height;
      const scale = Math.min(1, maxDim / Math.max(origW, origH));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(origW * scale));
      canvas.height = Math.max(1, Math.round(origH * scale));
      canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve({ canvas, origW, origH });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Invalid image'));
    };
    img.src = url;
  });
}

export function UploadCheck({
  gallery,
  isRetakeAfterUncertain,
  onAnalyzed,
  variant = 'default'
}: UploadCheckProps) {
  const { analyzeFrame } = useFaceLandmarker(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const { canvas, origW, origH } = await decodeAndStripExif(
        file,
        FACE_CHECK_CONFIG.limits.uploadMaxDim
      );
      const analysis = await analyzeFrame(canvas, {
        mode: 'IMAGE',
        gallery: [...gallery],
        isRetakeAfterUncertain
      });
      const quality = evaluateUploadQuality(origW, origH, analysis.pose, analysis.lighting);
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Encode failed'))),
          'image/jpeg',
          0.85
        )
      );
      const previewUrl = URL.createObjectURL(blob);
      onAnalyzed({
        blob,
        previewUrl,
        quality,
        evaluation: analysis.evaluation,
        embedding: analysis.embedding
      });
    } catch {
      setError('Could not process that photo. Try a JPEG or PNG.');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-2">
      {variant === 'tile' ? (
        <label className="flex flex-col items-center justify-center gap-1.5 min-h-[96px] p-3.5 rounded-[16px] border border-[var(--border)] bg-[var(--card-muted)]/60 hover:bg-[var(--card-muted)] hover:border-[var(--green-btn)] transition-all cursor-pointer text-center">
          <span className="w-9 h-9 rounded-full bg-[var(--card)] border border-[var(--border)] flex items-center justify-center text-[var(--ink)]">
            <ImagePlus className="w-4 h-4" aria-hidden="true" />
          </span>
          <span className="text-xs font-extrabold text-[var(--ink)]">
            {busy ? 'Checking...' : 'Upload photo'}
          </span>
          <span className="text-[11px] text-[var(--ink-muted)]">From device</span>
          <input
            type="file"
            accept="image/*"
            aria-label="Upload photo (device check)"
            disabled={busy}
            onChange={handleFile}
            className="sr-only"
          />
        </label>
      ) : (
        <label className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-full font-bold text-[0.95rem] border-[1.5px] border-[var(--border)] bg-[var(--card)] hover:bg-[var(--card-muted)] cursor-pointer w-full">
          <ImagePlus className="w-4 h-4" aria-hidden="true" />
          <span>{busy ? 'Checking photo...' : 'Upload photo (device check)'}</span>
          <input
            type="file"
            accept="image/*"
            aria-label="Upload photo (device check)"
            disabled={busy}
            onChange={handleFile}
            className="sr-only"
          />
        </label>
      )}
      {error && <Notice tone="warn">{error}</Notice>}
    </div>
  );
}
