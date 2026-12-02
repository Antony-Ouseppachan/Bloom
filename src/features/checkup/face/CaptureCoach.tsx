import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { CoachHysteresis, type EnrolTargetPose } from '@/domain/face/coach';
import { FACE_CHECK_CONFIG } from '@/domain/face/config';
import type { LandmarkPoint } from '@/domain/face/pose';
import { Button, Notice } from '@/ui';
import { useFaceLandmarker, type FrameAnalysisResult } from './useFaceLandmarker';

export interface CapturedFrameResult {
  blob: Blob;
  previewUrl: string;
  canvas: HTMLCanvasElement;
  analysis: FrameAnalysisResult;
}

interface CaptureCoachProps {
  title: string;
  enrolTarget?: EnrolTargetPose;
  onCapture: (result: CapturedFrameResult) => void;
  onCancel: () => void;
  showGhostOutline?: boolean;
}

const FACE_OVAL_LOOP = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148,
  176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109
];

function drawOverlay(
  canvas: HTMLCanvasElement,
  landmarks: LandmarkPoint[][],
  ready: boolean,
  showGhostOutline: boolean,
  frame?: HTMLCanvasElement
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  if (frame) {
    ctx.drawImage(frame, 0, 0, canvas.width, canvas.height);
  } else {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  // Subtle dark vignette outside the target oval so the framing zone is unmistakable
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  const rx = canvas.width * 0.25;
  const ry = canvas.height * 0.35;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, canvas.width, canvas.height);
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2, true);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.fill();
  ctx.restore();

  // Target oval border
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.lineWidth = ready ? 4 : 2.5;
  ctx.strokeStyle = ready ? '#1f7a44' : 'rgba(255,255,255,0.88)';
  if (showGhostOutline && !ready) {
    ctx.setLineDash([7, 6]);
  }
  ctx.stroke();
  ctx.restore();

  // Detected face contour overlay (shows exactly where the model sees the face)
  const face = landmarks[0];
  if (face && face.length >= 468) {
    ctx.save();
    ctx.beginPath();
    FACE_OVAL_LOOP.forEach((idx, i) => {
      const pt = face[idx]!;
      const x = pt.x * canvas.width;
      const y = pt.y * canvas.height;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.lineWidth = 2;
    ctx.strokeStyle = ready ? 'rgba(31, 122, 68, 0.9)' : 'rgba(255, 255, 255, 0.7)';
    ctx.stroke();
    ctx.restore();
  }
}

export function CaptureCoach({
  title,
  enrolTarget,
  onCapture,
  onCancel,
  showGhostOutline = true
}: CaptureCoachProps) {
  const reduced = useReducedMotion();
  const { ready: modelReady, analyzeFrame } = useFaceLandmarker(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const frameCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const hysteresisRef = useRef(new CoachHysteresis(FACE_CHECK_CONFIG.timing.hysteresisMs));
  const readySinceRef = useRef<number | null>(null);
  const lastAnalysisRef = useRef<FrameAnalysisResult | null>(null);

  const [coachMessage, setCoachMessage] = useState('Starting camera...');
  const [isReady, setIsReady] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [camAttempt, setCamAttempt] = useState(0);
  const [videoAspect, setVideoAspect] = useState<number | null>(null);
  const [justCaptured, setJustCaptured] = useState(false);
  const targetYaw = enrolTarget?.targetYaw;

  const stopTracks = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  const performCapture = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const maxDim = FACE_CHECK_CONFIG.limits.uploadMaxDim;
    const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
    const w = Math.max(1, Math.round(video.videoWidth * scale));
    const h = Math.max(1, Math.round(video.videoHeight * scale));

    const cap = document.createElement('canvas');
    cap.width = w;
    cap.height = h;
    const ctx = cap.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, w, h);
    ctx.restore();

    const analysis =
      lastAnalysisRef.current ?? (await analyzeFrame(cap, { mode: 'IMAGE', enrol: enrolTarget }));

    readySinceRef.current = null;
    setCountdown(null);
    setIsReady(false);
    setJustCaptured(true);
    window.setTimeout(() => setJustCaptured(false), 450);

    cap.toBlob(
      (blob) => {
        if (!blob) return;
        const previewUrl = URL.createObjectURL(blob);
        onCapture({ blob, previewUrl, canvas: cap, analysis });
      },
      'image/jpeg',
      0.86
    );
  }, [analyzeFrame, enrolTarget, onCapture]);

  useEffect(() => {
    let cancelled = false;
    async function openCam() {
      setCameraError(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Camera is not supported in this browser. Please use the upload option.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }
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
      } catch {
        if (!cancelled) {
          setCameraError('Could not access camera. Check permissions or use the upload option.');
        }
      }
    }
    void openCam();

    const onVis = () => {
      if (document.hidden) {
        stopTracks();
      }
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVis);
      stopTracks();
    };
  }, [camAttempt, stopTracks]);

  // Reset readiness when moving to a new enrolment step
  useEffect(() => {
    hysteresisRef.current = new CoachHysteresis(FACE_CHECK_CONFIG.timing.hysteresisMs);
    readySinceRef.current = null;
    setCountdown(null);
    setIsReady(false);
  }, [targetYaw]);

  // ~15 fps live coaching loop
  useEffect(() => {
    if (!modelReady || cameraError) return;
    let active = true;
    const intervalMs = Math.round(1000 / FACE_CHECK_CONFIG.timing.targetFps);
    let timer = 0;

    const tick = async () => {
      if (!active) return;
      const video = videoRef.current;
      if (video && video.readyState >= 2 && video.videoWidth > 0) {
        setVideoAspect((prev) => {
          const next = video.videoWidth / video.videoHeight;
          return prev && Math.abs(prev - next) < 0.01 ? prev : next;
        });
        try {
          if (!frameCanvasRef.current) {
            frameCanvasRef.current = document.createElement('canvas');
          }
          const frameCanvas = frameCanvasRef.current;
          frameCanvas.width = video.videoWidth;
          frameCanvas.height = video.videoHeight;
          const fctx = frameCanvas.getContext('2d');
          if (!fctx) return;
          fctx.save();
          fctx.translate(frameCanvas.width, 0);
          fctx.scale(-1, 1);
          fctx.drawImage(video, 0, 0, frameCanvas.width, frameCanvas.height);
          fctx.restore();

          const result = await analyzeFrame(frameCanvas, {
            mode: 'VIDEO',
            enrol: targetYaw ? { targetYaw } : undefined
          });
          if (!active) return;
          lastAnalysisRef.current = result;
          if (result.modelFallback) {
            setCoachMessage(
              'Live face detection is unavailable on this device. Please upload a photo instead.'
            );
            setIsReady(false);
            readySinceRef.current = null;
            setCountdown(null);
            if (overlayRef.current) {
              overlayRef.current.width = frameCanvas.width;
              overlayRef.current.height = frameCanvas.height;
              drawOverlay(overlayRef.current, [], false, showGhostOutline, frameCanvas);
            }
          } else {
            const stabilized = hysteresisRef.current.update(result.coach, performance.now());
            setCoachMessage(stabilized.message);
            setIsReady(stabilized.ready);

            if (overlayRef.current) {
              overlayRef.current.width = frameCanvas.width;
              overlayRef.current.height = frameCanvas.height;
              drawOverlay(
                overlayRef.current,
                result.landmarks,
                stabilized.ready,
                showGhostOutline,
                frameCanvas
              );
            }

            if (stabilized.ready && result.coach.ready) {
              const now = performance.now();
              if (readySinceRef.current === null) {
                readySinceRef.current = now;
              }
              const elapsed = now - readySinceRef.current;
              if (elapsed >= FACE_CHECK_CONFIG.timing.holdReadyMs) {
                if (reduced) {
                  readySinceRef.current = null;
                  await performCapture();
                  return;
                }
                const secElapsed = Math.floor(
                  (elapsed - FACE_CHECK_CONFIG.timing.holdReadyMs) / 1000
                );
                const left = FACE_CHECK_CONFIG.timing.countdownSec - secElapsed;
                if (left <= 0) {
                  setCountdown(null);
                  readySinceRef.current = null;
                  await performCapture();
                  return;
                }
                setCountdown(left);
              }
            } else {
              readySinceRef.current = null;
              setCountdown(null);
            }
          }
        } catch {
          // ignore transient frame error
        }
      }
      if (active) {
        timer = window.setTimeout(tick, intervalMs);
      }
    };

    timer = window.setTimeout(tick, intervalMs);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [analyzeFrame, cameraError, modelReady, performCapture, reduced, showGhostOutline, targetYaw]);

  return (
    <div className="space-y-3 rounded-[20px] border-2 border-[var(--green)] bg-[var(--card)] p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-extrabold">{title}</span>
        <button
          type="button"
          aria-label="Close camera"
          onClick={() => {
            stopTracks();
            onCancel();
          }}
          className="p-1.5 rounded-full hover:bg-[var(--card-muted)] cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {cameraError ? (
        <div className="space-y-3">
          <Notice tone="warn">{cameraError}</Notice>
          <Button
            type="button"
            variant="secondary"
            fullWidth
            onClick={() => {
              setCameraError(null);
              setCamAttempt((n) => n + 1);
            }}
          >
            <RotateCcw className="w-4 h-4 mr-1.5" aria-hidden="true" />
            Retry camera access
          </Button>
        </div>
      ) : (
        <>
          <div
            className="relative rounded-[16px] overflow-hidden bg-black max-w-[360px] mx-auto"
            style={{ aspectRatio: videoAspect ? String(videoAspect) : '4 / 3' }}
          >
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="absolute w-px h-px opacity-0 pointer-events-none"
            />
            <canvas ref={overlayRef} className="w-full h-full block" />
            {justCaptured && (
              <div className="absolute inset-0 bg-white/75 flex items-center justify-center pointer-events-none">
                <span className="px-3.5 py-1.5 rounded-full bg-[var(--green-btn)] text-white text-xs font-extrabold shadow">
                  Captured!
                </span>
              </div>
            )}
            {countdown !== null && !justCaptured && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <span className="w-16 h-16 rounded-full bg-black/65 text-white text-3xl font-extrabold flex items-center justify-center">
                  {countdown}
                </span>
              </div>
            )}
          </div>

          <div
            aria-live="polite"
            className={`text-center text-sm font-bold py-2 px-3 rounded-full ${
              isReady
                ? 'bg-[var(--green-soft)] text-[var(--green-btn)]'
                : 'bg-[var(--card-muted)] text-[var(--ink)]'
            }`}
          >
            {coachMessage}
          </div>

          <p className="text-center text-xs text-[var(--ink-soft)]">
            Auto-captures automatically once your face is aligned.
          </p>
        </>
      )}
    </div>
  );
}
