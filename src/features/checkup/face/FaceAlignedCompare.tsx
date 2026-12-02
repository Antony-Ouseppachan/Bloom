import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { MoveHorizontal, ScanFace } from 'lucide-react';
import { useFaceLandmarker } from './useFaceLandmarker';

interface FaceAlignedCompareProps {
  firstUrl: string;
  lastUrl: string;
}

async function loadUrlToCanvas(url: string): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth || img.width;
      c.height = img.naturalHeight || img.height;
      c.getContext('2d')?.drawImage(img, 0, 0);
      resolve(c);
    };
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = url;
  });
}

async function cutFaceSquare(
  sourceCanvas: HTMLCanvasElement,
  bounds: { x: number; y: number; width: number; height: number }
): Promise<string> {
  const outSize = 360;
  const out = document.createElement('canvas');
  out.width = outSize;
  out.height = outSize;
  const ctx = out.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  const sw = sourceCanvas.width;
  const sh = sourceCanvas.height;
  const side = Math.min(Math.min(sw, sh), Math.max(bounds.width * sw, bounds.height * sh) * 1.45);
  const cx = (bounds.x + bounds.width / 2) * sw;
  const cy = (bounds.y + bounds.height / 2) * sh;
  const sx = Math.max(0, Math.min(sw - side, cx - side / 2));
  const sy = Math.max(0, Math.min(sh - side, cy - side / 2));

  ctx.drawImage(sourceCanvas, sx, sy, side, side, 0, 0, outSize, outSize);

  return new Promise((resolve, reject) => {
    out.toBlob(
      (blob) => {
        if (!blob) reject(new Error('Encode failed'));
        else resolve(URL.createObjectURL(blob));
      },
      'image/jpeg',
      0.9
    );
  });
}

export function FaceAlignedCompare({ firstUrl, lastUrl }: FaceAlignedCompareProps) {
  const { ready, analyzeFrame } = useFaceLandmarker(true);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [sliderPos, setSliderPos] = useState(50);
  const [dragging, setDragging] = useState(false);
  const [alignedFirst, setAlignedFirst] = useState<string>(firstUrl);
  const [alignedLast, setAlignedLast] = useState<string>(lastUrl);
  const [facesAligned, setFacesAligned] = useState(false);

  const updatePosFromClientX = (clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    setSliderPos(Math.round(pct));
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    updatePosFromClientX(e.clientX);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    updatePosFromClientX(e.clientX);
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragging) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      setDragging(false);
    }
  };

  useEffect(() => {
    setAlignedFirst(firstUrl);
    setAlignedLast(lastUrl);
    setFacesAligned(false);

    if (!ready) return;
    let active = true;
    const created: string[] = [];

    async function alignBoth() {
      try {
        const [c1, c2] = await Promise.all([loadUrlToCanvas(firstUrl), loadUrlToCanvas(lastUrl)]);
        const [a1, a2] = await Promise.all([
          analyzeFrame(c1, { mode: 'IMAGE' }),
          analyzeFrame(c2, { mode: 'IMAGE' })
        ]);
        if (!active) return;

        let u1 = firstUrl;
        let u2 = lastUrl;
        let ok1 = false;
        let ok2 = false;

        if (a1.pose.faceCount >= 1 && a1.pose.bounds.width > 0) {
          u1 = await cutFaceSquare(c1, a1.pose.bounds);
          created.push(u1);
          ok1 = true;
        }
        if (a2.pose.faceCount >= 1 && a2.pose.bounds.width > 0) {
          u2 = await cutFaceSquare(c2, a2.pose.bounds);
          created.push(u2);
          ok2 = true;
        }

        if (!active) {
          created.forEach((u) => URL.revokeObjectURL(u));
          return;
        }
        setAlignedFirst(u1);
        setAlignedLast(u2);
        setFacesAligned(ok1 && ok2);
      } catch {
        // Fallback to original URLs
      }
    }

    void alignBoth();

    return () => {
      active = false;
      created.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [analyzeFrame, firstUrl, lastUrl, ready]);

  return (
    <div className="space-y-2">
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative w-full aspect-square max-w-[360px] mx-auto rounded-[16px] overflow-hidden border border-[var(--border)] bg-black touch-none select-none cursor-ew-resize"
      >
        <img
          src={alignedFirst}
          alt="Week 0 face cutout"
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />
        <div
          className="absolute inset-0 overflow-hidden pointer-events-none"
          style={{ clipPath: `inset(0 0 0 ${sliderPos}%)` }}
        >
          <img
            src={alignedLast}
            alt="Latest face cutout"
            draggable={false}
            className="absolute inset-0 w-full h-full object-cover"
          />
        </div>

        {/* Vertical divider + draggable handle on image */}
        <div
          aria-hidden="true"
          className="absolute top-0 bottom-0 -translate-x-1/2 flex items-center justify-center pointer-events-none"
          style={{ left: `${sliderPos}%` }}
        >
          <div className="w-0.5 h-full bg-white/95 shadow" />
          <span className="absolute w-9 h-9 rounded-full bg-white text-[#12261a] shadow-lg border border-black/10 flex items-center justify-center">
            <MoveHorizontal className="w-4 h-4" aria-hidden="true" />
          </span>
        </div>

        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-black/65 text-white text-[11px] font-bold pointer-events-none">
          Week 0
        </span>
        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-black/65 text-white text-[11px] font-bold pointer-events-none">
          Latest
        </span>

        {facesAligned && (
          <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--green-btn)]/90 text-white text-[11px] font-bold pointer-events-none">
            <ScanFace className="w-3 h-3" aria-hidden="true" />
            Face-aligned
          </span>
        )}
      </div>

      {/* Keyboard & screen-reader accessible slider control */}
      <input
        type="range"
        min={0}
        max={100}
        value={sliderPos}
        onChange={(e) => setSliderPos(Number(e.target.value))}
        aria-label="Weekly before and after slider"
        className="sr-only"
      />
    </div>
  );
}
