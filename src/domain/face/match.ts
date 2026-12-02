import { FACE_CHECK_CONFIG, type FaceCheckConfig } from './config';

export interface FaceReferenceEntry {
  id: string;
  embedding: number[];
  isOriginalFrontal: boolean;
  createdAt: string;
}

export type SamePersonOutcome = 'match' | 'uncertain' | 'no-match';

export interface SamePersonEvaluation {
  outcome: SamePersonOutcome;
  score: number;
  lowConfidence: boolean;
  message: string;
}

export function cosineSimilarity(a: readonly number[], b: readonly number[]): number {
  if (a.length === 0 || a.length !== b.length) return 0;
  const len = a.length;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    const va = a[i] ?? 0;
    const vb = b[i] ?? 0;
    dot += va * vb;
    normA += va * va;
    normB += vb * vb;
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom < 1e-8 ? 0 : dot / denom;
}

export function maxGallerySimilarity(
  probe: readonly number[],
  gallery: readonly FaceReferenceEntry[]
): number {
  if (gallery.length === 0) return 0;
  let best = -1;
  for (const entry of gallery) {
    const sim = cosineSimilarity(probe, entry.embedding);
    if (sim > best) best = sim;
  }
  return best;
}

export function evaluateSamePerson(
  probe: readonly number[],
  gallery: readonly FaceReferenceEntry[],
  opts: { isRetakeAfterUncertain?: boolean } = {},
  config: FaceCheckConfig = FACE_CHECK_CONFIG
): SamePersonEvaluation {
  const score = maxGallerySimilarity(probe, gallery);

  if (score >= config.thresholds.tHigh) {
    return {
      outcome: 'match',
      score,
      lowConfidence: false,
      message: config.copy.outcomes.match
    };
  }

  if (score >= config.thresholds.tLow) {
    if (opts.isRetakeAfterUncertain) {
      return {
        outcome: 'match',
        score,
        lowConfidence: true,
        message: config.copy.outcomes.matchLowConfidence
      };
    }
    return {
      outcome: 'uncertain',
      score,
      lowConfidence: false,
      message: config.copy.outcomes.uncertain
    };
  }

  return {
    outcome: 'no-match',
    score,
    lowConfidence: false,
    message: config.copy.outcomes.noMatch
  };
}

export function checkEnrolmentConsistency(
  embeddings: readonly (readonly number[])[],
  config: FaceCheckConfig = FACE_CHECK_CONFIG
): boolean {
  if (embeddings.length < 2) return true;
  for (let i = 0; i < embeddings.length; i++) {
    for (let j = i + 1; j < embeddings.length; j++) {
      if (cosineSimilarity(embeddings[i]!, embeddings[j]!) < config.thresholds.enrolMinPairwise) {
        return false;
      }
    }
  }
  return true;
}

export function updateReferenceGallery(
  gallery: readonly FaceReferenceEntry[],
  candidate: {
    id: string;
    embedding: number[];
    score: number;
    goodQuality: boolean;
    createdAt: string;
  },
  config: FaceCheckConfig = FACE_CHECK_CONFIG
): FaceReferenceEntry[] {
  if (!candidate.goodQuality || candidate.score < config.thresholds.tHigh) {
    return [...gallery];
  }

  const next: FaceReferenceEntry[] = [
    ...gallery,
    {
      id: candidate.id,
      embedding: candidate.embedding,
      isOriginalFrontal: false,
      createdAt: candidate.createdAt
    }
  ];

  const max = config.thresholds.maxGallerySize;
  while (next.length > max) {
    const dropIdx = next.findIndex((e) => !e.isOriginalFrontal);
    if (dropIdx === -1) break;
    next.splice(dropIdx, 1);
  }

  return next;
}
