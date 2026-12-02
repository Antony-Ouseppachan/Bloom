import { FACE_CHECK_CONFIG, type FaceCheckConfig } from './config';
import type { LightingMetrics } from './lighting';
import type { PoseMetrics } from './pose';

export type CoachCode =
  | 'ready'
  | 'no-face'
  | 'many-faces'
  | 'too-close'
  | 'too-far'
  | 'off-centre'
  | 'turn-front'
  | 'level-head'
  | 'chin-down'
  | 'too-dark'
  | 'one-sided-light'
  | 'glare'
  | 'blur'
  | 'eyes-closed';

export interface CoachDecision {
  code: CoachCode;
  message: string;
  ready: boolean;
}

export interface EnrolTargetPose {
  targetYaw?: 'front' | 'left' | 'right';
}

export function evaluateCoachMessage(
  pose: PoseMetrics,
  lighting: LightingMetrics,
  config: FaceCheckConfig = FACE_CHECK_CONFIG,
  enrol?: EnrolTargetPose
): CoachDecision {
  if (pose.faceCount === 0) {
    return { code: 'no-face', message: 'I can’t see your face.', ready: false };
  }
  if (pose.faceCount > 1) {
    return { code: 'many-faces', message: 'Just one person, please.', ready: false };
  }

  if (pose.faceSize > config.pose.maxFaceSize) {
    return { code: 'too-close', message: 'Move back a little.', ready: false };
  }
  if (pose.faceSize < config.pose.minFaceSize) {
    return { code: 'too-far', message: 'Move a little closer.', ready: false };
  }
  if (pose.centerOffset > config.pose.maxCenterOffset || !pose.insideOval) {
    return { code: 'off-centre', message: 'Centre your face in the oval.', ready: false };
  }

  const targetYaw = enrol?.targetYaw ?? 'front';
  if (targetYaw === 'front') {
    if (Math.abs(pose.yawDeg) > config.pose.maxYawDeg) {
      return { code: 'turn-front', message: 'Face the camera.', ready: false };
    }
  } else if (targetYaw === 'left') {
    if (pose.yawDeg > -8) {
      return { code: 'turn-front', message: 'Turn slightly left.', ready: false };
    }
    if (pose.yawDeg < -35) {
      return { code: 'turn-front', message: 'Not too far — slight left turn.', ready: false };
    }
  } else if (targetYaw === 'right') {
    if (pose.yawDeg < 8) {
      return { code: 'turn-front', message: 'Turn slightly right.', ready: false };
    }
    if (pose.yawDeg > 35) {
      return { code: 'turn-front', message: 'Not too far — slight right turn.', ready: false };
    }
  }

  if (Math.abs(pose.rollDeg) > config.pose.maxRollDeg) {
    return { code: 'level-head', message: 'Level your head.', ready: false };
  }
  if (pose.pitchDeg > config.pose.maxPitchDeg) {
    return { code: 'chin-down', message: 'Chin up slightly.', ready: false };
  }
  if (pose.pitchDeg < -config.pose.maxPitchDeg) {
    return { code: 'chin-down', message: 'Chin down a little.', ready: false };
  }

  if (lighting.meanLuminance < config.lighting.minLuminance) {
    return {
      code: 'too-dark',
      message: 'Find more light, ideally facing a window.',
      ready: false
    };
  }
  if (lighting.clippingPct > config.lighting.maxClippingPct) {
    return { code: 'glare', message: 'There’s a reflection. Tilt a little.', ready: false };
  }
  if (lighting.leftRightImbalance > config.lighting.maxSideImbalance) {
    return { code: 'one-sided-light', message: 'Turn toward the light.', ready: false };
  }
  if (lighting.laplacianVariance < config.lighting.minLaplacianVar) {
    return { code: 'blur', message: 'Hold still.', ready: false };
  }
  if (pose.eyeOpenness < config.pose.minEyeOpenness) {
    return { code: 'eyes-closed', message: 'Open your eyes.', ready: false };
  }

  return { code: 'ready', message: 'Hold steady — looks great.', ready: true };
}

export class CoachHysteresis {
  private current: CoachDecision | null = null;
  private pendingCode: CoachCode | null = null;
  private pendingSinceMs = 0;

  constructor(private readonly hysteresisMs: number = FACE_CHECK_CONFIG.timing.hysteresisMs) {}

  update(next: CoachDecision, nowMs: number): CoachDecision {
    if (!this.current) {
      this.current = next;
      this.pendingCode = null;
      return next;
    }

    if (next.code === this.current.code) {
      this.pendingCode = null;
      this.current = next;
      return this.current;
    }

    if (this.pendingCode !== next.code) {
      this.pendingCode = next.code;
      this.pendingSinceMs = nowMs;
      return this.current;
    }

    if (nowMs - this.pendingSinceMs >= this.hysteresisMs) {
      this.current = next;
      this.pendingCode = null;
    }

    return this.current;
  }

  reset() {
    this.current = null;
    this.pendingCode = null;
    this.pendingSinceMs = 0;
  }
}
