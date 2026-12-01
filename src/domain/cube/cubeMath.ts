import type { CubeFaceId } from '@/data/cube';

export interface CubeOrientation {
  yaw: number;
  pitch: number;
}

export function clampPitch(pitch: number): number {
  return Math.max(-90, Math.min(90, pitch));
}

export function shortestAngleDelta(fromDeg: number, toDeg: number): number {
  const diff = ((toDeg - fromDeg + 540) % 360) - 180;
  return diff;
}

const DEG_TO_RAD = Math.PI / 180;

const FACE_NORMALS: readonly { id: CubeFaceId; x: number; y: number; z: number }[] = [
  { id: 'man-matters', x: 0, y: 0, z: 1 }, // front (rotateY 0)
  { id: 'be-bodywise', x: 1, y: 0, z: 0 }, // right (rotateY 90)
  { id: 'little-joys', x: 0, y: 0, z: -1 }, // back (rotateY 180)
  { id: 'root-labs', x: -1, y: 0, z: 0 }, // left (rotateY 270)
  { id: 'bloom', x: 0, y: -1, z: 0 }, // top (rotateX 90)
  { id: 'how', x: 0, y: 1, z: 0 } // bottom (rotateX -90)
];

export function faceVisibilityZ(faceId: CubeFaceId, yawDeg: number, pitchDeg: number): number {
  const n = FACE_NORMALS.find((f) => f.id === faceId);
  if (!n) return 0;
  const yaw = yawDeg * DEG_TO_RAD;
  const pitch = clampPitch(pitchDeg) * DEG_TO_RAD;
  const z1 = -n.x * Math.sin(yaw) + n.z * Math.cos(yaw);
  return n.y * Math.sin(pitch) + z1 * Math.cos(pitch);
}

/**
 * Given cube CSS transform `rotateX(pitch) rotateY(yaw)`,
 * returns the face whose transformed normal points closest to the camera (+Z).
 */
export function nearestFace(yawDeg: number, pitchDeg: number): CubeFaceId {
  const yaw = yawDeg * DEG_TO_RAD;
  const pitch = clampPitch(pitchDeg) * DEG_TO_RAD;
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const cosX = Math.cos(pitch);
  const sinX = Math.sin(pitch);

  let bestId: CubeFaceId = 'man-matters';
  let bestZ = -Infinity;

  for (const n of FACE_NORMALS) {
    // 1. Rotate around Y by yaw
    const y1 = n.y;
    const z1 = -n.x * sinY + n.z * cosY;
    // 2. Rotate around X by pitch -> camera-facing Z component
    const z2 = y1 * sinX + z1 * cosX;
    if (z2 > bestZ) {
      bestZ = z2;
      bestId = n.id;
    }
  }

  return bestId;
}
