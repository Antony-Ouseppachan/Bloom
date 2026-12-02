import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, X } from 'lucide-react';
import { useFaceLandmarker } from '@/features/checkup/face/useFaceLandmarker';
import { Card } from '@/ui';

export interface MontageFrame {
  url: string;
  label: string;
  date: string;
  rating: number;
  note?: string;
}

interface JourneyMontageModalProps {
  frames: MontageFrame[];
  onClose: () => void;
  skipFaceCrop?: boolean;
}

async function cutFaceFromUrl(
  url: string,
  analyze: (
    src: HTMLCanvasElement,
    opts: { mode: 'IMAGE' }
  ) => Promise<{
    pose: { faceCount: number; bounds: { x: number; y: number; width: number; height: number } };
  }>
): Promise<string | null> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Load failed'));
    el.src = url;
  });

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = img.naturalWidth || img.width;
  srcCanvas.height = img.naturalHeight || img.height;
  srcCanvas.getContext('2d')?.drawImage(img, 0, 0);

  const analysis = await analyze(srcCanvas, { mode: 'IMAGE' });
  if (analysis.pose.faceCount < 1 || analysis.pose.bounds.width <= 0) return null;

  const { bounds } = analysis.pose;
  const out = document.createElement('canvas');
  out.width = 400;
  out.height = 400;
  const sw = srcCanvas.width;
  const sh = srcCanvas.height;
  const side = Math.min(Math.min(sw, sh), Math.max(bounds.width * sw, bounds.height * sh) * 1.45);
  const cx = (bounds.x + bounds.width / 2) * sw;
  const cy = (bounds.y + bounds.height / 2) * sh;
  const sx = Math.max(0, Math.min(sw - side, cx - side / 2));
  const sy = Math.max(0, Math.min(sh - side, cy - side / 2));
  out.getContext('2d')?.drawImage(srcCanvas, sx, sy, side, side, 0, 0, 400, 400);

  return new Promise((resolve) => {
    out.toBlob((blob) => resolve(blob ? URL.createObjectURL(blob) : null), 'image/jpeg', 0.9);
  });
}

export function JourneyMontageModal({
  frames,
  onClose,
  skipFaceCrop = false
}: JourneyMontageModalProps) {
  const reduced = useReducedMotion();
  const { ready, analyzeFrame } = useFaceLandmarker(!skipFaceCrop);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [alignedUrls, setAlignedUrls] = useState<Record<number, string>>({});

  useEffect(() => {
    if (skipFaceCrop || !ready || frames.length === 0) return;
    let active = true;
    const created: string[] = [];

    async function alignAll() {
      for (let i = 0; i < frames.length; i++) {
        if (!active) break;
        try {
          const cutUrl = await cutFaceFromUrl(frames[i]!.url, (c, o) => analyzeFrame(c, o));
          if (!active) {
            if (cutUrl) URL.revokeObjectURL(cutUrl);
            break;
          }
          if (cutUrl) {
            created.push(cutUrl);
            setAlignedUrls((prev) => ({ ...prev, [i]: cutUrl }));
          }
        } catch {
          // Keep original URL
        }
      }
    }

    void alignAll();
    return () => {
      active = false;
      created.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [analyzeFrame, frames, ready, skipFaceCrop]);

  useEffect(() => {
    if (!playing || frames.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => {
        if (prev >= frames.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1700);
    return () => window.clearInterval(timer);
  }, [frames.length, playing]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') {
        setPlaying(false);
        setIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'ArrowRight') {
        setPlaying(false);
        setIndex((i) => Math.min(frames.length - 1, i + 1));
      } else if (e.key === ' ') {
        e.preventDefault();
        setPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [frames.length, onClose]);

  const current = frames[index];
  if (!current) return null;
  const displayUrl = alignedUrls[index] ?? current.url;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="journey-montage-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <button
        type="button"
        aria-label="Close journey montage"
        onClick={onClose}
        className="fixed inset-0 bg-black/75 backdrop-blur-sm cursor-default"
      />
      <Card className="relative z-10 w-full max-w-[440px] space-y-3.5">
        {/* Story-style progress segments */}
        <div className="flex items-center gap-1.5" aria-hidden="true">
          {frames.map((_, i) => (
            <div key={i} className="flex-1 h-1 rounded-full bg-[var(--card-muted)] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  i <= index ? 'bg-[var(--green-btn)] w-full' : 'w-0'
                }`}
              />
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 id="journey-montage-title" className="text-base font-extrabold m-0">
              Your journey montage
            </h2>
            <p className="text-xs text-[var(--ink-muted)] m-0">
              {current.label} · {current.date} · {current.rating}/5
            </p>
          </div>
          <button
            type="button"
            aria-label="Close journey montage"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[var(--card-muted)] hover:bg-[var(--border)] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="relative aspect-square w-full rounded-[16px] overflow-hidden bg-black border border-[var(--border)]">
          <AnimatePresence mode="wait">
            <motion.img
              key={`${index}-${displayUrl}`}
              src={displayUrl}
              alt={`${current.label} — ${current.date}`}
              initial={reduced ? undefined : { opacity: 0.35, scale: 1.03 }}
              animate={reduced ? undefined : { opacity: 1, scale: 1 }}
              exit={reduced ? undefined : { opacity: 0.35 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className="w-full h-full object-cover"
            />
          </AnimatePresence>

          <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/75 via-black/35 to-transparent text-white">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold">{current.label}</span>
              <span className="text-[11px] text-white/85">
                {index + 1} / {frames.length}
              </span>
            </div>
            {current.note && <p className="m-0 text-xs text-white/90 truncate">{current.note}</p>}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Previous frame"
              disabled={index === 0}
              onClick={() => {
                setPlaying(false);
                setIndex((i) => Math.max(0, i - 1));
              }}
              className="w-9 h-9 rounded-full border border-[var(--border)] bg-[var(--card-muted)] hover:border-[var(--green-btn)] disabled:opacity-40 flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Next frame"
              disabled={index === frames.length - 1}
              onClick={() => {
                setPlaying(false);
                setIndex((i) => Math.min(frames.length - 1, i + 1));
              }}
              className="w-9 h-9 rounded-full border border-[var(--border)] bg-[var(--card-muted)] hover:border-[var(--green-btn)] disabled:opacity-40 flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setIndex(0);
                setPlaying(true);
              }}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-[var(--border)] bg-[var(--card-muted)] hover:border-[var(--green-btn)] text-xs font-bold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Replay</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (!playing && index === frames.length - 1) {
                  setIndex(0);
                  setPlaying(true);
                } else {
                  setPlaying((p) => !p);
                }
              }}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[var(--green-btn)] hover:bg-[var(--green-btn-hover)] text-white text-xs font-bold cursor-pointer"
            >
              {playing ? (
                <>
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Play</span>
                </>
              )}
            </button>
          </div>
        </div>
      </Card>
    </div>
  );
}
