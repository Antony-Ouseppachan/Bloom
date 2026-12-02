export interface LandmarkPoint {
  x: number;
  y: number;
  z?: number;
}

export interface PoseMetrics {
  faceCount: number;
  faceSize: number;
  centerX: number;
  centerY: number;
  centerOffset: number;
  yawDeg: number;
  pitchDeg: number;
  rollDeg: number;
  eyeOpenness: number;
  insideOval: boolean;
  bounds: { x: number; y: number; width: number; height: number };
}

const IDX = {
  noseTip: 1,
  chin: 152,
  forehead: 10,
  leftEyeOuter: 33,
  leftEyeInner: 133,
  leftEyeTop: 159,
  leftEyeBottom: 145,
  rightEyeOuter: 263,
  rightEyeInner: 362,
  rightEyeTop: 386,
  rightEyeBottom: 374,
  leftCheek: 234,
  rightCheek: 454
} as const;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function dist2D(a: LandmarkPoint, b: LandmarkPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function computePoseFromLandmarks(
  faces: readonly (readonly LandmarkPoint[])[]
): PoseMetrics {
  if (faces.length === 0 || !faces[0] || faces[0].length < 400) {
    return {
      faceCount: faces.length,
      faceSize: 0,
      centerX: 0.5,
      centerY: 0.5,
      centerOffset: 0,
      yawDeg: 0,
      pitchDeg: 0,
      rollDeg: 0,
      eyeOpenness: 1,
      insideOval: false,
      bounds: { x: 0, y: 0, width: 0, height: 0 }
    };
  }

  const pts = faces[0];
  let minX = 1;
  let maxX = 0;
  let minY = 1;
  let maxY = 0;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }

  const width = Math.max(0.01, maxX - minX);
  const height = Math.max(0.01, maxY - minY);
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  const centerOffset = Math.max(Math.abs(centerX - 0.5), Math.abs(centerY - 0.5));

  const nose = pts[IDX.noseTip]!;
  const leftCheek = pts[IDX.leftCheek]!;
  const rightCheek = pts[IDX.rightCheek]!;
  const forehead = pts[IDX.forehead]!;
  const chin = pts[IDX.chin]!;
  const leftOuter = pts[IDX.leftEyeOuter]!;
  const rightOuter = pts[IDX.rightEyeOuter]!;

  const dLeft = Math.max(0.001, nose.x - leftCheek.x);
  const dRight = Math.max(0.001, rightCheek.x - nose.x);
  const yawRatio = (dLeft - dRight) / (dLeft + dRight);
  const yawDeg = clamp(yawRatio * 55, -60, 60);

  const faceMidY = (forehead.y + chin.y) / 2;
  const pitchRatio = (nose.y - faceMidY) / height;
  const pitchDeg = clamp((pitchRatio - 0.04) * 90, -45, 45);

  const rollRad = Math.atan2(rightOuter.y - leftOuter.y, rightOuter.x - leftOuter.x);
  const rollDeg = (rollRad * 180) / Math.PI;

  const lVert = dist2D(pts[IDX.leftEyeTop]!, pts[IDX.leftEyeBottom]!);
  const lHoriz = Math.max(0.001, dist2D(pts[IDX.leftEyeOuter]!, pts[IDX.leftEyeInner]!));
  const rVert = dist2D(pts[IDX.rightEyeTop]!, pts[IDX.rightEyeBottom]!);
  const rHoriz = Math.max(0.001, dist2D(pts[IDX.rightEyeOuter]!, pts[IDX.rightEyeInner]!));
  const eyeOpenness = (lVert / lHoriz + rVert / rHoriz) / 2;

  const keyPoints = [nose, leftCheek, rightCheek, forehead, chin];
  const insideOval = keyPoints.every((pt) => {
    const dx = (pt.x - 0.5) / 0.28;
    const dy = (pt.y - 0.5) / 0.38;
    return dx * dx + dy * dy <= 1;
  });

  return {
    faceCount: faces.length,
    faceSize: height,
    centerX,
    centerY,
    centerOffset,
    yawDeg,
    pitchDeg,
    rollDeg,
    eyeOpenness,
    insideOval,
    bounds: { x: minX, y: minY, width, height }
  };
}
