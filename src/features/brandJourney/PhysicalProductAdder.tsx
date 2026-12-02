import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, Check, ScanBarcode, X } from 'lucide-react';
import { resolveProductMedia } from '@/data/productMedia';
import { Button, Notice, ProductThumb } from '@/ui';

export interface PhysicalCatalogProduct {
  id: string;
  name: string;
  step: 'cleanse' | 'treat' | 'protect' | 'nourish';
  imageUrl?: string;
}

interface PhysicalProductAdderProps {
  brandName: string;
  serialPrefix: string;
  catalog: readonly PhysicalCatalogProduct[];
  ownedCatalogIds: Set<string>;
  onAddCatalogProduct: (productId: string) => void;
  onAddUnmatchedBarcode: (label: string, step: PhysicalCatalogProduct['step']) => void;
}

interface BarcodeDetectorLike {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
}

function getBarcodeDetectorCtor():
  (new (opts: { formats: string[] }) => BarcodeDetectorLike) | null {
  const w = window as unknown as {
    BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike;
  };
  return typeof w.BarcodeDetector === 'function' ? w.BarcodeDetector : null;
}

export function PhysicalProductAdder({
  brandName,
  serialPrefix,
  catalog,
  ownedCatalogIds,
  onAddCatalogProduct,
  onAddUnmatchedBarcode
}: PhysicalProductAdderProps) {
  const [codeInput, setCodeInput] = useState('');
  const [scannerOpen, setScannerOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [status, setStatus] = useState<{
    tone: 'sky' | 'warn';
    message: string;
    productId?: string;
  } | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    if (!scannerOpen) {
      stopCamera();
      return;
    }

    let cancelled = false;
    let rafId = 0;

    async function startCamera() {
      setCameraError(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(
          'Live camera is not available in this browser. Upload a barcode photo or pick a sample scan below.'
        );
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' }
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }

        const Detector = getBarcodeDetectorCtor();
        if (Detector && videoRef.current) {
          const detector = new Detector({
            formats: ['ean_13', 'ean_8', 'upc_a', 'code_128', 'qr_code']
          });
          const scanLoop = async () => {
            if (cancelled || !videoRef.current) return;
            try {
              const found = await detector.detect(videoRef.current);
              const value = found[0]?.rawValue?.trim();
              if (value) {
                handleResolveCode(value);
                setScannerOpen(false);
                return;
              }
            } catch {
              // ignore transient frame read errors
            }
            rafId = window.requestAnimationFrame(scanLoop);
          };
          rafId = window.requestAnimationFrame(scanLoop);
        }
      } catch {
        if (!cancelled) {
          setCameraError(
            'Camera permission was declined or unavailable. Upload a barcode photo or test a sample scan below.'
          );
        }
      }
    }

    void startCamera();

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scannerOpen]);

  const handleResolveCode = (raw: string) => {
    const cleaned = raw.trim().toUpperCase();
    if (cleaned.length < 3) {
      setStatus({
        tone: 'warn',
        message: `Enter a valid serial number (e.g. ${serialPrefix}-101) or barcode.`
      });
      return;
    }

    // Match serials like BW-101..BW-108 or barcodes ending in 101..108
    const suffixMatch = cleaned.match(/10(\d)$/);
    const idx = suffixMatch ? Number(suffixMatch[1]) - 1 : -1;
    const matched =
      (idx >= 0 && idx < catalog.length ? catalog[idx] : undefined) ??
      catalog.find((p) => p.id.toUpperCase() === cleaned);

    if (matched) {
      const media = resolveProductMedia(matched.id, matched.name, matched.imageUrl);
      if (ownedCatalogIds.has(matched.id)) {
        setStatus({
          tone: 'sky',
          message: `${media.name} (${cleaned}) is already on your shelf.`,
          productId: matched.id
        });
      } else {
        onAddCatalogProduct(matched.id);
        setStatus({
          tone: 'sky',
          message: `Verified ${media.name} (${cleaned}) and added it to your shelf.`,
          productId: matched.id
        });
      }
      setCodeInput('');
      return;
    }

    onAddUnmatchedBarcode(`${brandName} item (${cleaned})`, 'cleanse');
    setStatus({
      tone: 'sky',
      message: `Added physical product (${cleaned}) to your shelf.`
    });
    setCodeInput('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    handleResolveCode(codeInput);
  };

  const handleBarcodePhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const Detector = getBarcodeDetectorCtor();
    if (Detector) {
      try {
        const bitmap = await createImageBitmap(file);
        const detector = new Detector({
          formats: ['ean_13', 'ean_8', 'upc_a', 'code_128', 'qr_code']
        });
        const found = await detector.detect(bitmap);
        const value = found[0]?.rawValue?.trim();
        if (value) {
          handleResolveCode(value);
          setScannerOpen(false);
          return;
        }
      } catch {
        // fall through to user guidance
      }
    }
    setCameraError(
      `Could not auto-read a barcode from that photo — type the serial (e.g. ${serialPrefix}-101) or tap a product barcode below.`
    );
  };

  const statusMedia = status?.productId ? resolveProductMedia(status.productId) : null;

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <h2 className="text-lg font-extrabold m-0">Add physical product in hand</h2>
        <p className="text-xs text-[var(--ink-muted)] m-0">
          Enter the product’s serial number (e.g. <code>{serialPrefix}-101</code>) or scan its
          barcode to add it to your shelf.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-wrap gap-2.5 items-end">
        <label className="flex-1 min-w-[200px] flex flex-col gap-1">
          <span className="text-xs font-bold">Serial number or barcode</span>
          <input
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            placeholder={`e.g. ${serialPrefix}-101 or 89060000101`}
            aria-label="Serial number or barcode"
            className="min-h-[44px] px-3.5 py-2 rounded-[12px] border border-[var(--border)] bg-[var(--card)] text-sm"
          />
        </label>
        <Button type="submit">
          <Check className="w-4 h-4 mr-1.5" aria-hidden="true" />
          Verify &amp; add
        </Button>
        <Button type="button" variant="secondary" onClick={() => setScannerOpen((v) => !v)}>
          <ScanBarcode className="w-4 h-4 mr-1.5" aria-hidden="true" />
          {scannerOpen ? 'Close scanner' : 'Scan barcode'}
        </Button>
      </form>

      {scannerOpen && (
        <div className="rounded-[18px] border border-[var(--border)] bg-[var(--card-muted)]/70 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
              Barcode scanner
            </span>
            <button
              type="button"
              aria-label="Close barcode scanner"
              onClick={() => setScannerOpen(false)}
              className="p-1 rounded-full hover:bg-[var(--card)] cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {!cameraError ? (
            <video
              ref={videoRef}
              playsInline
              muted
              className="w-full max-h-[200px] rounded-[12px] bg-black object-cover"
            />
          ) : (
            <Notice tone="warn">{cameraError}</Notice>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[var(--border)] bg-[var(--card)] text-xs font-bold cursor-pointer hover:border-[var(--green-btn)]">
              <Camera className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Snap / upload barcode</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleBarcodePhoto}
                className="sr-only"
              />
            </label>
          </div>

          {catalog.length > 0 && (
            <div className="space-y-1.5">
              <span className="block text-[11px] font-bold text-[var(--ink-muted)]">
                Quick-scan a {brandName} pack barcode:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {catalog.slice(0, 4).map((prod, idx) => {
                  const media = resolveProductMedia(prod.id, prod.name, prod.imageUrl);
                  const serial = `${serialPrefix}-10${idx + 1}`;
                  return (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() => {
                        handleResolveCode(serial);
                        setScannerOpen(false);
                      }}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--card)] hover:border-[var(--green-btn)] text-xs font-semibold cursor-pointer"
                    >
                      <ProductThumb name={media.name} imageUrl={media.imageUrl} size="xs" />
                      <span>
                        {serial} · {media.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {status && (
        <Notice tone={status.tone}>
          <div className="flex items-center gap-2.5">
            {statusMedia && (
              <ProductThumb name={statusMedia.name} imageUrl={statusMedia.imageUrl} size="xs" />
            )}
            <span>{status.message}</span>
          </div>
        </Notice>
      )}
    </div>
  );
}
