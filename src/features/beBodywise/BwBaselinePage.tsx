import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { Camera, Upload, X } from 'lucide-react';
import { processPhotoOnDevice, type ProcessedPhoto } from '@/lib/image/processPhoto';
import { ConsentScreen } from '@/features/checkup/face/ConsentScreen';
import { EnrolFlow } from '@/features/checkup/face/EnrolFlow';
import { useBeBodywiseStore } from '@/store/useBeBodywiseStore';
import { Button, Card, Chip, Notice } from '@/ui';

function PhotoPoseAnimation({ track }: { track: 'skin' | 'hair' }) {
  const reduced = useReducedMotion();

  return (
    <div
      className="rounded-[18px] border border-[var(--border)] bg-[var(--card-muted)]/70 p-4 flex items-center justify-center gap-5 overflow-hidden"
      aria-label={
        track === 'skin'
          ? 'Visual guide: face soft window light inside the frame and tap capture'
          : 'Visual guide: center your hair parting under soft light and tap capture'
      }
    >
      <svg
        width="136"
        height="88"
        viewBox="0 0 136 88"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Soft window light rays from left */}
        <motion.g
          animate={reduced ? undefined : { opacity: [0.35, 0.85, 0.35] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
        >
          <rect x="6" y="16" width="12" height="56" rx="4" fill="var(--green-soft)" />
          <path
            d="M22 24 L42 30 M22 44 L42 44 M22 64 L42 58"
            stroke="var(--green-btn)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="3 3"
          />
        </motion.g>

        {/* Phone viewfinder frame */}
        <rect
          x="48"
          y="8"
          width="52"
          height="72"
          rx="12"
          fill="var(--card)"
          stroke="var(--border)"
          strokeWidth="2"
        />
        {/* Alignment brackets */}
        <path
          d="M57 24 V19 H62 M86 19 H91 V24 M57 54 V59 H62 M86 59 H91 V54"
          stroke="var(--green-btn)"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Centered head / parting guide */}
        <motion.g
          animate={reduced ? undefined : { y: [1.5, -1.5, 1.5] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
        >
          <circle
            cx="74"
            cy="39"
            r="11"
            fill="var(--green-soft)"
            stroke="var(--green-btn)"
            strokeWidth="1.8"
          />
          {track === 'hair' && (
            <path
              d="M74 28 V36"
              stroke="var(--green-btn)"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          )}
        </motion.g>

        {/* Animated shutter button pulse */}
        <motion.circle
          cx="74"
          cy="69"
          r="5"
          fill="var(--green-btn)"
          animate={reduced ? undefined : { scale: [1, 0.78, 1] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '74px 69px' }}
        />
        <motion.circle
          cx="74"
          cy="69"
          r="8"
          stroke="var(--green-btn)"
          strokeWidth="1.5"
          animate={reduced ? undefined : { scale: [0.85, 1.35], opacity: [0.7, 0] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeOut' }}
          style={{ transformOrigin: '74px 69px' }}
        />

        {/* Subtle flash/click sparkle */}
        <motion.path
          d="M114 26 L116 32 L122 34 L116 36 L114 42 L112 36 L106 34 L112 32 Z"
          fill="var(--green-btn)"
          animate={reduced ? undefined : { scale: [0.6, 1.1, 0.6], opacity: [0.3, 1, 0.3] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '114px 34px' }}
        />
      </svg>

      <div className="flex flex-col gap-1.5 text-xs text-[var(--ink-muted)]">
        <span className="font-semibold text-[var(--ink)]">Soft light · Eye level</span>
        <span>Center inside frame &amp; snap</span>
      </div>
    </div>
  );
}

export function BwBaselinePage() {
  const navigate = useNavigate();
  const track = useBeBodywiseStore((s) => s.track) ?? 'skin';
  const addWeeklyPhoto = useBeBodywiseStore((s) => s.addWeeklyPhoto);
  const faceCheckConsent = useBeBodywiseStore((s) => s.faceCheckConsent);
  const hasFaceReference = useBeBodywiseStore((s) => s.hasFaceReference);
  const setFaceConsent = useBeBodywiseStore((s) => s.setFaceConsent);
  const saveFaceEnrolment = useBeBodywiseStore((s) => s.saveFaceEnrolment);

  const [pending, setPending] = useState<ProcessedPhoto | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);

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
      const file = new File([blob], 'week0-camera.jpg', { type: 'image/jpeg' });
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
    await addWeeklyPhoto(pending.blob, 3, 'Week 0 baseline');
    URL.revokeObjectURL(pending.previewUrl);
    setPending(null);
    setSaved(true);
  };

  return (
    <div className="max-w-[600px] mx-auto space-y-4">
      <Chip tone="green">Required · Step 1 of tracking</Chip>
      <Card className="space-y-5">
        <h1 className="text-2xl font-extrabold m-0">
          Take a Week 0 {track === 'skin' ? 'skin' : 'parting'} photo
        </h1>

        {faceCheckConsent === 'unset' && !saved ? (
          <ConsentScreen
            onConsent={() => setFaceConsent('granted')}
            onSkip={() => setFaceConsent('skipped')}
          />
        ) : faceCheckConsent === 'granted' && !hasFaceReference && !saved ? (
          <EnrolFlow
            onComplete={async (gallery, avatarBlob, baselineBlob) => {
              await saveFaceEnrolment(gallery, avatarBlob);
              await addWeeklyPhoto(
                baselineBlob,
                3,
                'Week 0 baseline',
                undefined,
                'weekly',
                'match',
                false
              );
              setSaved(true);
            }}
            onCancel={() => setFaceConsent('skipped')}
          />
        ) : (
          <>
            <PhotoPoseAnimation track={track} />

            {cameraOpen ? (
              <div className="space-y-3">
                <div className="relative rounded-[18px] overflow-hidden border border-[var(--border)] bg-black">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full max-h-[280px] object-cover scale-x-[-1]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-6 rounded-[14px] border-2 border-dashed border-white/55"
                  />
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <Button type="button" onClick={() => void handleCapture()}>
                    <Camera className="w-4 h-4 mr-1.5" aria-hidden="true" />
                    Capture photo
                  </Button>
                  <Button type="button" variant="secondary" onClick={stopCamera}>
                    <X className="w-4 h-4 mr-1" aria-hidden="true" />
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-3">
                <Button type="button" variant="secondary" onClick={() => void handleOpenCamera()}>
                  <Camera className="w-4 h-4 mr-1.5" aria-hidden="true" />
                  Use inbuilt camera
                </Button>

                <label className="inline-flex items-center justify-center rounded-full px-5 min-h-[44px] text-sm font-bold border border-[var(--border)] bg-[var(--card-muted)] text-[var(--ink)] hover:border-[var(--green-btn)] transition-colors cursor-pointer">
                  <Upload className="w-4 h-4 mr-1.5" aria-hidden="true" />
                  <span>Upload photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="user"
                    aria-label="Take or upload Week 0 photo"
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
                  alt="Week 0 baseline preview"
                  className="w-full max-h-[240px] object-cover rounded-[14px] border border-[var(--border)]"
                />
                {pending.warnings.length > 0 && (
                  <Notice tone="warn">
                    <strong>Gentle check:</strong> {pending.warnings.join(' ')}
                  </Notice>
                )}
              </div>
            )}

            {saved ? (
              <div className="space-y-4 pt-2">
                <Notice>
                  <strong>Week 0 photo saved.</strong> Proceed to chat with a Be Bodywise specialist
                  to review your routine and verify any products you already own.
                </Notice>
                <Button type="button" onClick={() => navigate('/be-bodywise/specialist')}>
                  Proceed to chat with specialist →
                </Button>
              </div>
            ) : (
              <div className="pt-1">
                <Button type="button" disabled={!pending} onClick={() => void handleSave()}>
                  Save Week 0 photo
                </Button>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
}
