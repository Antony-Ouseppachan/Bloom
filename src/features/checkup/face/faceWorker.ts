import { evaluateCoachMessage, type EnrolTargetPose } from '@/domain/face/coach';
import { computeFaceEmbedding } from '@/domain/face/embedding';
import { computeLightingMetrics, type LightingMetrics } from '@/domain/face/lighting';
import {
  evaluateSamePerson,
  type FaceReferenceEntry,
  type SamePersonEvaluation
} from '@/domain/face/match';
import { computePoseFromLandmarks, type LandmarkPoint, type PoseMetrics } from '@/domain/face/pose';

export interface FaceWorkerRequest {
  id: number;
  width: number;
  height: number;
  buffer: ArrayBuffer;
  landmarks: LandmarkPoint[][];
  gallery?: FaceReferenceEntry[];
  isRetakeAfterUncertain?: boolean;
  enrol?: EnrolTargetPose;
}

export interface FaceWorkerResponse {
  id: number;
  pose: PoseMetrics;
  lighting: LightingMetrics;
  coach: ReturnType<typeof evaluateCoachMessage>;
  embedding: number[] | null;
  evaluation: SamePersonEvaluation | null;
}

self.onmessage = (e: MessageEvent<FaceWorkerRequest>) => {
  const { id, width, height, buffer, landmarks, gallery, isRetakeAfterUncertain, enrol } = e.data;
  const data = new Uint8ClampedArray(buffer);

  const pose = computePoseFromLandmarks(landmarks);
  const lighting = computeLightingMetrics(
    { data, width, height },
    pose.faceCount === 1 ? pose.bounds : undefined
  );
  const coach = evaluateCoachMessage(pose, lighting, undefined, enrol);

  let embedding: number[] | null = null;
  let evaluation: SamePersonEvaluation | null = null;

  if (pose.faceCount === 1 && landmarks[0]) {
    embedding = computeFaceEmbedding({ data, width, height }, landmarks[0], {
      downweightSkin: true
    });
    if (gallery && gallery.length > 0) {
      evaluation = evaluateSamePerson(embedding, gallery, { isRetakeAfterUncertain });
    }
  }

  const response: FaceWorkerResponse = {
    id,
    pose,
    lighting,
    coach,
    embedding,
    evaluation
  };
  self.postMessage(response);
};
