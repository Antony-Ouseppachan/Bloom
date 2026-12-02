import { evaluateCoachMessage } from './coach';
import { FACE_CHECK_CONFIG, type FaceCheckConfig } from './config';
import type { LightingMetrics } from './lighting';
import type { PoseMetrics } from './pose';

export interface UploadQualityReport {
  acceptable: boolean;
  goodForGallery: boolean;
  warnings: string[];
}

export function evaluateUploadQuality(
  imageWidth: number,
  imageHeight: number,
  pose: PoseMetrics,
  lighting: LightingMetrics,
  config: FaceCheckConfig = FACE_CHECK_CONFIG
): UploadQualityReport {
  const warnings: string[] = [];

  if (imageWidth < config.limits.minUploadWidth || imageHeight < config.limits.minUploadWidth) {
    warnings.push('Low resolution photo — use a clearer image if you can.');
  }

  const coach = evaluateCoachMessage(pose, lighting, config);
  if (!coach.ready) {
    warnings.push(coach.message);
  }

  if (
    pose.faceCount === 1 &&
    (pose.bounds.x < 0.02 ||
      pose.bounds.y < 0.02 ||
      pose.bounds.x + pose.bounds.width > 0.98 ||
      pose.bounds.y + pose.bounds.height > 0.98)
  ) {
    warnings.push('Face looks heavily cropped — include your full face.');
  }

  if (
    pose.faceCount === 1 &&
    lighting.highFrequencyEnergy < config.lighting.minHighFreqEnergy &&
    lighting.laplacianVariance >= config.lighting.minLaplacianVar * 0.5
  ) {
    warnings.push('This photo may be filtered or smoothed.');
  }

  const acceptable = pose.faceCount <= 1;
  const goodForGallery = coach.ready && warnings.length === 0;

  return { acceptable, goodForGallery, warnings };
}
