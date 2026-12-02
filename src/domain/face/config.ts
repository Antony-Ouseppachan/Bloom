import { z } from 'zod';

export const FaceCheckConfigSchema = z.object({
  thresholds: z.object({
    tHigh: z.number().min(0.4).max(0.99),
    tLow: z.number().min(0.2).max(0.9),
    enrolMinPairwise: z.number().min(0.2).max(0.95),
    maxGallerySize: z.number().int().min(3).max(12)
  }),
  timing: z.object({
    hysteresisMs: z.number().int().min(100).max(2000),
    holdReadyMs: z.number().int().min(400).max(3000),
    countdownSec: z.number().int().min(1).max(5),
    targetFps: z.number().int().min(5).max(30)
  }),
  limits: z.object({
    analysisMaxDim: z.number().int().min(240).max(1080),
    uploadMaxDim: z.number().int().min(400).max(1600),
    avatarSizePx: z.number().int().min(128).max(512),
    minUploadWidth: z.number().int().min(160).max(640)
  }),
  pose: z.object({
    minFaceSize: z.number().min(0.08).max(0.4),
    maxFaceSize: z.number().min(0.35).max(0.9),
    maxCenterOffset: z.number().min(0.05).max(0.4),
    maxYawDeg: z.number().min(5).max(40),
    maxPitchDeg: z.number().min(5).max(40),
    maxRollDeg: z.number().min(5).max(35),
    minEyeOpenness: z.number().min(0.05).max(0.5)
  }),
  lighting: z.object({
    minLuminance: z.number().min(10).max(120),
    maxClippingPct: z.number().min(0.05).max(0.6),
    maxSideImbalance: z.number().min(10).max(90),
    minLaplacianVar: z.number().min(5).max(300),
    minHighFreqEnergy: z.number().min(1).max(40)
  }),
  copy: z.object({
    selfDescription: z.string().min(1),
    disclaimer: z.string().min(1),
    outcomes: z.object({
      match: z.string().min(1),
      matchLowConfidence: z.string().min(1),
      uncertain: z.string().min(1),
      noMatch: z.string().min(1)
    })
  })
});

export type FaceCheckConfig = z.infer<typeof FaceCheckConfigSchema>;

export const FACE_CHECK_CONFIG: FaceCheckConfig = FaceCheckConfigSchema.parse({
  thresholds: {
    tHigh: 0.76,
    tLow: 0.58,
    enrolMinPairwise: 0.35,
    maxGallerySize: 8
  },
  timing: {
    hysteresisMs: 400,
    holdReadyMs: 1000,
    countdownSec: 3,
    targetFps: 15
  },
  limits: {
    analysisMaxDim: 720,
    uploadMaxDim: 800,
    avatarSizePx: 256,
    minUploadWidth: 280
  },
  pose: {
    minFaceSize: 0.18,
    maxFaceSize: 0.62,
    maxCenterOffset: 0.11,
    maxYawDeg: 18,
    maxPitchDeg: 18,
    maxRollDeg: 15,
    minEyeOpenness: 0.16
  },
  lighting: {
    minLuminance: 52,
    maxClippingPct: 0.22,
    maxSideImbalance: 44,
    minLaplacianVar: 28,
    minHighFreqEnergy: 5.5
  },
  copy: {
    selfDescription:
      'On-device face detection coaches you to take consistent photos. A light same-person check keeps your progress photos to one person, even as your skin changes. It runs on your device and isn’t a security feature.',
    disclaimer: 'This check isn’t perfect. It just helps keep your progress photos to one person.',
    outcomes: {
      match: 'Looks like you.',
      matchLowConfidence: 'Looks like you (low confidence — noted).',
      uncertain: 'Not sure that’s you. Try a straight-on photo in good light.',
      noMatch: 'This doesn’t look like the person on this profile.'
    }
  }
});
