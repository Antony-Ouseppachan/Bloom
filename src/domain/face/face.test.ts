import { describe, it, expect } from 'vitest';
import { CoachHysteresis, evaluateCoachMessage } from './coach';
import { FACE_CHECK_CONFIG, FaceCheckConfigSchema } from './config';
import { computeFaceEmbedding, l2Normalize } from './embedding';
import { computeLightingMetrics, type PixelRegion } from './lighting';
import {
  checkEnrolmentConsistency,
  cosineSimilarity,
  evaluateSamePerson,
  updateReferenceGallery,
  type FaceReferenceEntry
} from './match';
import { computePoseFromLandmarks, type LandmarkPoint } from './pose';
import { evaluateUploadQuality } from './quality';

function makeSyntheticLandmarks(
  overrides: Partial<Record<number, LandmarkPoint>> = {}
): LandmarkPoint[] {
  const pts: LandmarkPoint[] = Array.from({ length: 468 }, () => ({ x: 0.5, y: 0.5, z: 0 }));
  pts[10] = { x: 0.5, y: 0.28, z: 0 };
  pts[152] = { x: 0.5, y: 0.72, z: 0 };
  pts[1] = { x: 0.5, y: 0.52, z: -0.04 };
  pts[234] = { x: 0.34, y: 0.5, z: 0.02 };
  pts[454] = { x: 0.66, y: 0.5, z: 0.02 };
  pts[33] = { x: 0.4, y: 0.43, z: 0 };
  pts[133] = { x: 0.45, y: 0.43, z: 0 };
  pts[159] = { x: 0.425, y: 0.415, z: 0 };
  pts[145] = { x: 0.425, y: 0.445, z: 0 };
  pts[263] = { x: 0.6, y: 0.43, z: 0 };
  pts[362] = { x: 0.55, y: 0.43, z: 0 };
  pts[386] = { x: 0.575, y: 0.415, z: 0 };
  pts[374] = { x: 0.575, y: 0.445, z: 0 };
  for (const [k, v] of Object.entries(overrides)) {
    if (v) pts[Number(k)] = v;
  }
  return pts;
}

function makeRegion(
  w: number,
  h: number,
  fn: (x: number, y: number) => [number, number, number]
): PixelRegion {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [r, g, b] = fn(x, y);
      const i = (y * w + x) * 4;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
  }
  return { data, width: w, height: h };
}

describe('domain/face', () => {
  it('validates FACE_CHECK_CONFIG with Zod', () => {
    expect(FaceCheckConfigSchema.parse(FACE_CHECK_CONFIG).thresholds.maxGallerySize).toBe(8);
  });

  it('computes pose metrics from landmarks (yaw, roll, faceSize, eyeOpenness)', () => {
    const centered = computePoseFromLandmarks([makeSyntheticLandmarks()]);
    expect(centered.faceCount).toBe(1);
    expect(centered.faceSize).toBeCloseTo(0.44, 1);
    expect(Math.abs(centered.yawDeg)).toBeLessThan(5);
    expect(Math.abs(centered.rollDeg)).toBeLessThan(2);
    expect(centered.eyeOpenness).toBeGreaterThan(0.2);

    const turned = computePoseFromLandmarks([
      makeSyntheticLandmarks({ 1: { x: 0.61, y: 0.52, z: -0.04 } })
    ]);
    expect(turned.yawDeg).toBeGreaterThan(20);
  });

  it('computes lighting metrics on synthetic dark, bright, and textured buffers', () => {
    const dark = makeRegion(32, 32, () => [20, 20, 20]);
    const darkMetrics = computeLightingMetrics(dark);
    expect(darkMetrics.meanLuminance).toBeLessThan(25);

    const textured = makeRegion(32, 32, (x, y) => {
      const v = (x + y) % 2 === 0 ? 150 : 100;
      return [v, v, v];
    });
    const texMetrics = computeLightingMetrics(textured);
    expect(texMetrics.meanLuminance).toBeGreaterThan(110);
    expect(texMetrics.laplacianVariance).toBeGreaterThan(100);
    expect(texMetrics.highFrequencyEnergy).toBeGreaterThan(10);
  });

  it('enforces coach priority and 400ms hysteresis', () => {
    const goodPose = computePoseFromLandmarks([makeSyntheticLandmarks()]);
    const goodLight = {
      meanLuminance: 130,
      clippingPct: 0.01,
      leftRightImbalance: 5,
      laplacianVariance: 120,
      highFrequencyEnergy: 12
    };
    expect(evaluateCoachMessage(goodPose, goodLight).ready).toBe(true);

    const noFacePose = computePoseFromLandmarks([]);
    expect(evaluateCoachMessage(noFacePose, goodLight).message).toBe('I can’t see your face.');

    const offCentre = computePoseFromLandmarks([
      makeSyntheticLandmarks({
        1: { x: 0.2, y: 0.52, z: -0.04 },
        234: { x: 0.08, y: 0.5, z: 0.02 },
        454: { x: 0.32, y: 0.5, z: 0.02 },
        10: { x: 0.2, y: 0.28, z: 0 },
        152: { x: 0.2, y: 0.72, z: 0 }
      })
    ]);
    expect(offCentre.insideOval).toBe(false);
    expect(evaluateCoachMessage(offCentre, goodLight).ready).toBe(false);
    expect(evaluateCoachMessage(offCentre, goodLight).code).toBe('off-centre');

    const twoFaces = computePoseFromLandmarks([makeSyntheticLandmarks(), makeSyntheticLandmarks()]);
    expect(evaluateCoachMessage(twoFaces, goodLight).message).toBe('Just one person, please.');

    const darkLight = { ...goodLight, meanLuminance: 20 };
    expect(evaluateCoachMessage(goodPose, darkLight).message).toBe(
      'Find more light, ideally facing a window.'
    );

    const h = new CoachHysteresis(400);
    const d1 = h.update(evaluateCoachMessage(goodPose, goodLight), 0);
    expect(d1.code).toBe('ready');
    // Flicker at +150ms should not switch yet
    const d2 = h.update(evaluateCoachMessage(goodPose, darkLight), 150);
    expect(d2.code).toBe('ready');
    // Sustained at +600ms switches
    const d3 = h.update(evaluateCoachMessage(goodPose, darkLight), 600);
    expect(d3.code).toBe('too-dark');
  });

  it('evaluates upload quality including low-res and smoothed/filtered detection', () => {
    const pose = computePoseFromLandmarks([makeSyntheticLandmarks()]);
    const smoothLight = {
      meanLuminance: 130,
      clippingPct: 0.01,
      leftRightImbalance: 5,
      laplacianVariance: 30,
      highFrequencyEnergy: 2.0
    };
    const report = evaluateUploadQuality(200, 200, pose, smoothLight);
    expect(report.goodForGallery).toBe(false);
    expect(report.warnings.some((w) => /low resolution/i.test(w))).toBe(true);
    expect(report.warnings.some((w) => /filtered or smoothed/i.test(w))).toBe(true);
  });

  it('produces L2-normalised embeddings and handles skin-zone down-weighting + 3-outcome matching', () => {
    const landmarks = makeSyntheticLandmarks();
    const baseImg = makeRegion(48, 48, (x, y) => {
      // Smooth skin in cheek/forehead, structural contrast around eyes/nose
      const inEyes = y >= 16 && y <= 22 && ((x >= 16 && x <= 21) || (x >= 27 && x <= 32));
      const v = inEyes ? 45 : 135;
      return [v, v, v];
    });
    const blemishImg = makeRegion(48, 48, (x, y) => {
      const inEyes = y >= 16 && y <= 22 && ((x >= 16 && x <= 21) || (x >= 27 && x <= 32));
      let v = inEyes ? 45 : 135;
      // Add 1px blemish spot in left cheek zone (nx ~ 0.25, ny ~ 0.58)
      if (x === 12 && y === 28) v = 235;
      return [v, v, v];
    });

    const embBase = computeFaceEmbedding(baseImg, landmarks, { downweightSkin: true });
    const embBlemishMasked = computeFaceEmbedding(blemishImg, landmarks, { downweightSkin: true });
    const embBlemishRaw = computeFaceEmbedding(blemishImg, landmarks, { downweightSkin: false });

    const norm = Math.sqrt(embBase.reduce((s, v) => s + v * v, 0));
    expect(norm).toBeCloseTo(1, 4);
    expect(cosineSimilarity(embBase, embBlemishMasked)).toBeGreaterThanOrEqual(
      cosineSimilarity(embBase, embBlemishRaw)
    );
    expect(checkEnrolmentConsistency([embBase, embBlemishMasked])).toBe(true);

    const gallery: FaceReferenceEntry[] = [
      { id: 'orig', embedding: embBase, isOriginalFrontal: true, createdAt: '2026-12-01' }
    ];
    expect(evaluateSamePerson(embBlemishMasked, gallery).outcome).toBe('match');

    // A clearly different face pattern must be rejected as no-match
    const otherPersonImg = makeRegion(48, 48, (_x, y) => {
      const inDarkCoat = y >= 32;
      const inBrightBg = y < 14;
      const v = inDarkCoat ? 25 : inBrightBg ? 235 : 185;
      return [v, v, v];
    });
    const embOther = computeFaceEmbedding(otherPersonImg, landmarks, { downweightSkin: true });
    expect(evaluateSamePerson(embOther, gallery).outcome).toBe('no-match');

    const vecA = l2Normalize([1, 0, 0, 0]);
    const vecUncertain = l2Normalize([0.65, 0.76, 0, 0]);
    const vecDiff = l2Normalize([0, 1, 0, 0]);
    const gA: FaceReferenceEntry[] = [
      { id: 'orig', embedding: vecA, isOriginalFrontal: true, createdAt: '2026-12-01' }
    ];
    expect(evaluateSamePerson(vecUncertain, gA).outcome).toBe('uncertain');
    expect(
      evaluateSamePerson(vecUncertain, gA, { isRetakeAfterUncertain: true }).lowConfidence
    ).toBe(true);
    expect(evaluateSamePerson(vecDiff, gA).outcome).toBe('no-match');
  });

  it('caps rolling gallery at 8, never adds low-quality/low-score, and preserves original frame', () => {
    const emb = l2Normalize([1, 0, 0, 0]);
    let gallery: FaceReferenceEntry[] = [
      { id: 'orig-0', embedding: emb, isOriginalFrontal: true, createdAt: '2026-12-01' }
    ];

    // Low quality or below T_high is rejected
    gallery = updateReferenceGallery(gallery, {
      id: 'bad-q',
      embedding: emb,
      score: 0.9,
      goodQuality: false,
      createdAt: '2026-12-02'
    });
    expect(gallery).toHaveLength(1);

    gallery = updateReferenceGallery(gallery, {
      id: 'low-s',
      embedding: emb,
      score: 0.65,
      goodQuality: true,
      createdAt: '2026-12-02'
    });
    expect(gallery).toHaveLength(1);

    for (let i = 1; i <= 10; i++) {
      gallery = updateReferenceGallery(gallery, {
        id: `m-${i}`,
        embedding: emb,
        score: 0.85,
        goodQuality: true,
        createdAt: `2026-12-0${i}`
      });
    }
    expect(gallery).toHaveLength(8);
    expect(gallery[0]!.id).toBe('orig-0');
    expect(gallery[0]!.isOriginalFrontal).toBe(true);
    expect(gallery[gallery.length - 1]!.id).toBe('m-10');
  });
});
