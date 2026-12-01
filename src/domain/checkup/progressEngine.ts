import type { CheckupRecord } from '@/domain/types';

export interface ProgressVerdict {
  hasEnoughEvidence: boolean;
  message: string;
}

export function summariseProgress(
  checkups: readonly CheckupRecord[],
  doneCount: number,
  consistencyPct: number
): ProgressVerdict {
  if (checkups.length < 2 || doneCount < 14) {
    return {
      hasEnoughEvidence: false,
      message:
        'Can’t tell yet — log at least 2 monthly check-ups and 14+ days of your routine to spot a trend.'
    };
  }

  const first = checkups[0]!;
  const latest = checkups[checkups.length - 1]!;
  return {
    hasEnoughEvidence: true,
    message: `You logged ${consistencyPct}% of days. Your self-rating moved from ${first.rating} to ${latest.rating} out of 5.`
  };
}
