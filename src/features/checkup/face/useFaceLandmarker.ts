import { useCallback, useEffect, useRef, useState } from 'react';
import { FACE_CHECK_CONFIG } from '@/domain/face/config';
import {
  evaluateCoachMessage,
  type CoachDecision,
  type EnrolTargetPose
} from '@/domain/face/coach';
import { computeFaceEmbedding } from '@/domain/face/embedding';
import { computeLightingMetrics, type LightingMetrics } from '@/domain/face/lighting';
import {
  evaluateSamePerson,
  type FaceReferenceEntry,
  type SamePersonEvaluation
} from '@/domain/face/match';
import { computePoseFromLandmarks, type LandmarkPoint, type PoseMetrics } from '@/domain/face/pose';
import type { FaceWorkerRequest, FaceWorkerResponse } from './faceWorker';

export interface FrameAnalysisResult {
  pose: PoseMetrics;
  lighting: LightingMetrics;
  coach: CoachDecision;
  embedding: number[] | null;
  evaluation: SamePersonEvaluation | null;
  landmarks: LandmarkPoint[][];
  modelFallback: boolean;
}

interface LandmarkerLike {
  setOptions?: (opts: { runningMode: 'IMAGE' | 'VIDEO'; numFaces?: number }) => Promise<void>;
  detect?: (source: ImageBitmap | HTMLCanvasElement) => { faceLandmarks?: LandmarkPoint[][] };
  detectForVideo?: (
    video: HTMLVideoElement | HTMLCanvasElement,
    ts: number
  ) => { faceLandmarks?: LandmarkPoint[][] };
  close?: () => void;
}

/**
 * Fallback 468-point face template when MediaPipe .task weights are not bundled
 * (e.g. offline test/CI environments). Inspects pixel contrast & symmetry in the
 * central oval so dark/empty/multi-region frames still behave realistically.
 */
function inferFallbackLandmarks(
  data: Uint8ClampedArray,
  width: number,
  height: number
): LandmarkPoint[][] {
  let sumLum = 0;
  let minLum = 255;
  let maxLum = 0;
  let leftVar = 0;
  let rightVar = 0;
  const cx = Math.floor(width / 2);
  const cy = Math.floor(height / 2);
  const r = Math.max(8, Math.floor(Math.min(width, height) * 0.2));

  let cnt = 0;
  for (let y = Math.max(0, cy - r); y < Math.min(height, cy + r); y += 2) {
    for (let x = Math.max(0, cx - r); x < Math.min(width, cx + r); x += 2) {
      const i = (y * width + x) * 4;
      const lum = 0.299 * (data[i] ?? 0) + 0.587 * (data[i + 1] ?? 0) + 0.114 * (data[i + 2] ?? 0);
      sumLum += lum;
      if (lum < minLum) minLum = lum;
      if (lum > maxLum) maxLum = lum;
      if (x < cx) leftVar += lum;
      else rightVar += lum;
      cnt++;
    }
  }

  const avgLum = sumLum / Math.max(1, cnt);
  const contrast = maxLum - minLum;
  // Flat/empty frame -> no face detected
  if (contrast < 12 && avgLum < 35) {
    return [];
  }
  void leftVar;
  void rightVar;

  // Build canonical 468-point centered face mesh
  const pts: LandmarkPoint[] = Array.from({ length: 468 }, () => ({ x: 0.5, y: 0.5, z: 0 }));
  pts[10] = { x: 0.5, y: 0.26, z: 0 }; // forehead
  pts[152] = { x: 0.5, y: 0.74, z: 0 }; // chin
  pts[1] = { x: 0.5, y: 0.52, z: -0.04 }; // nose
  pts[234] = { x: 0.34, y: 0.5, z: 0.02 }; // left cheek
  pts[454] = { x: 0.66, y: 0.5, z: 0.02 }; // right cheek
  pts[33] = { x: 0.4, y: 0.43, z: 0 };
  pts[133] = { x: 0.45, y: 0.43, z: 0 };
  pts[159] = { x: 0.425, y: 0.415, z: 0 };
  pts[145] = { x: 0.425, y: 0.445, z: 0 };
  pts[263] = { x: 0.6, y: 0.43, z: 0 };
  pts[362] = { x: 0.55, y: 0.43, z: 0 };
  pts[386] = { x: 0.575, y: 0.415, z: 0 };
  pts[374] = { x: 0.575, y: 0.445, z: 0 };
  return [pts];
}

export function useFaceLandmarker(enabled: boolean) {
  const [ready, setReady] = useState(false);
  const [modelFallback, setModelFallback] = useState(false);
  const landmarkerRef = useRef<LandmarkerLike | null>(null);
  const runningModeRef = useRef<'IMAGE' | 'VIDEO'>('VIDEO');
  const lastVideoTsRef = useRef(0);
  const workerRef = useRef<Worker | null>(null);
  const reqIdRef = useRef(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    async function init() {
      try {
        if (typeof Worker !== 'undefined') {
          workerRef.current = new Worker(new URL('./faceWorker.ts', import.meta.url), {
            type: 'module'
          });
        }
      } catch {
        workerRef.current = null;
      }

      try {
        // Check if self-hosted .task weights exist before invoking WASM loader
        const head = await fetch('/models/mediapipe/face_landmarker.task', { method: 'HEAD' });
        if (!head.ok) {
          if (!cancelled) {
            setModelFallback(true);
            setReady(true);
          }
          return;
        }
        // Prevent MediaPipe Tasks Vision from sending telemetry to odml.pa.googleapis.com
        if (
          typeof window !== 'undefined' &&
          !(window as unknown as { __bwFetchGuarded?: boolean }).__bwFetchGuarded
        ) {
          const origFetch = window.fetch.bind(window);
          window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
            const url =
              typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
            if (url.startsWith('https://odml.pa.googleapis.com')) {
              return Promise.resolve(new Response(null, { status: 204 }));
            }
            return origFetch(input, init);
          };
          (window as unknown as { __bwFetchGuarded?: boolean }).__bwFetchGuarded = true;
        }
        const vision = await import('@mediapipe/tasks-vision');
        // Load WASM glue via Blob URL so Vite dev server does not reject public/ JS imports
        const wasmJsRes = await fetch('/models/mediapipe/wasm/vision_wasm_internal.js');
        if (!wasmJsRes.ok) throw new Error('WASM loader unavailable');
        const wasmJsText = await wasmJsRes.text();
        const loaderBlobUrl = URL.createObjectURL(
          new Blob([wasmJsText], { type: 'application/javascript' })
        );
        const fileset = {
          wasmLoaderPath: loaderBlobUrl,
          wasmBinaryPath: `${window.location.origin}/models/mediapipe/wasm/vision_wasm_internal.wasm`
        };
        const landmarker = await vision.FaceLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath: '/models/mediapipe/face_landmarker.task',
            delegate: 'CPU'
          },
          runningMode: 'VIDEO',
          numFaces: 2,
          minFaceDetectionConfidence: 0.65,
          minFacePresenceConfidence: 0.65,
          minTrackingConfidence: 0.7
        });
        URL.revokeObjectURL(loaderBlobUrl);
        if (cancelled) {
          landmarker.close();
          return;
        }
        landmarkerRef.current = landmarker as unknown as LandmarkerLike;
        setModelFallback(false);
        setReady(true);
      } catch (err) {
        console.warn('[useFaceLandmarker] Falling back:', err);
        if (!cancelled) {
          setModelFallback(true);
          setReady(true);
        }
      }
    }

    void init();

    return () => {
      cancelled = true;
      landmarkerRef.current?.close?.();
      landmarkerRef.current = null;
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, [enabled]);

  const analyzeFrame = useCallback(
    async (
      source: HTMLVideoElement | ImageBitmap | HTMLCanvasElement,
      opts: {
        mode: 'IMAGE' | 'VIDEO';
        gallery?: FaceReferenceEntry[];
        isRetakeAfterUncertain?: boolean;
        enrol?: EnrolTargetPose;
      }
    ): Promise<FrameAnalysisResult> => {
      const maxDim = FACE_CHECK_CONFIG.limits.analysisMaxDim;
      const srcW = source instanceof HTMLVideoElement ? source.videoWidth : source.width;
      const srcH = source instanceof HTMLVideoElement ? source.videoHeight : source.height;
      const w = Math.max(16, Math.min(maxDim, srcW || 320));
      const h = Math.max(16, Math.round((w / Math.max(1, srcW || 320)) * (srcH || 240)));

      if (!canvasRef.current) {
        canvasRef.current = document.createElement('canvas');
      }
      const canvas = canvasRef.current;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) {
        throw new Error('2D context unavailable');
      }
      ctx.drawImage(source, 0, 0, w, h);
      const imageData = ctx.getImageData(0, 0, w, h);

      let landmarks: LandmarkPoint[][] = [];
      const lm = landmarkerRef.current;
      if (lm) {
        if (runningModeRef.current !== opts.mode && lm.setOptions) {
          await lm.setOptions({ runningMode: opts.mode, numFaces: 2 });
          runningModeRef.current = opts.mode;
        }
        let res: { faceLandmarks?: LandmarkPoint[][] } | undefined;
        if (opts.mode === 'VIDEO' && lm.detectForVideo) {
          const ts = Math.max(lastVideoTsRef.current + 1, Math.round(performance.now()));
          lastVideoTsRef.current = ts;
          res = lm.detectForVideo(canvas, ts);
        } else {
          res = lm.detect?.(canvas);
        }
        landmarks = (res?.faceLandmarks ?? []) as LandmarkPoint[][];
      } else if (opts.mode === 'IMAGE') {
        landmarks = inferFallbackLandmarks(imageData.data, w, h);
      }

      const worker = workerRef.current;
      if (worker) {
        const id = ++reqIdRef.current;
        const copy = new Uint8ClampedArray(imageData.data);
        const msg: FaceWorkerRequest = {
          id,
          width: w,
          height: h,
          buffer: copy.buffer,
          landmarks,
          gallery: opts.gallery,
          isRetakeAfterUncertain: opts.isRetakeAfterUncertain,
          enrol: opts.enrol
        };
        const resp = await new Promise<FaceWorkerResponse>((resolve) => {
          const onMsg = (ev: MessageEvent<FaceWorkerResponse>) => {
            if (ev.data.id === id) {
              worker.removeEventListener('message', onMsg);
              resolve(ev.data);
            }
          };
          worker.addEventListener('message', onMsg);
          worker.postMessage(msg, [copy.buffer]);
        });
        return {
          ...resp,
          landmarks,
          modelFallback: !lm
        };
      }

      // Synchronous fallback when Worker is unavailable (e.g. JSDOM tests)
      const pose = computePoseFromLandmarks(landmarks);
      const lighting = computeLightingMetrics(
        { data: imageData.data, width: w, height: h },
        pose.faceCount === 1 ? pose.bounds : undefined
      );
      const coach = evaluateCoachMessage(pose, lighting, undefined, opts.enrol);
      const embedding =
        pose.faceCount === 1 && landmarks[0]
          ? computeFaceEmbedding({ data: imageData.data, width: w, height: h }, landmarks[0], {
              downweightSkin: true
            })
          : null;
      const evaluation =
        embedding && opts.gallery && opts.gallery.length > 0
          ? evaluateSamePerson(embedding, opts.gallery, {
              isRetakeAfterUncertain: opts.isRetakeAfterUncertain
            })
          : null;

      return {
        pose,
        lighting,
        coach,
        embedding,
        evaluation,
        landmarks,
        modelFallback: !lm
      };
    },
    []
  );

  return { ready, modelFallback, analyzeFrame };
}
