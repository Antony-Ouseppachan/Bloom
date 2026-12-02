import type { CheckupRecord } from '@/domain/types';

export interface ProgressVerdict {
  hasEnoughEvidence: boolean;
  message: string;
}

export function getVerifiedCheckups(checkups: readonly CheckupRecord[]): CheckupRecord[] {
  return checkups.filter((c) => c.samePersonStatus !== 'unverified');
}

export function summariseProgress(
  checkups: readonly CheckupRecord[],
  doneCount: number,
  consistencyPct: number
): ProgressVerdict {
  const verified = getVerifiedCheckups(checkups);
  if (verified.length < 2 || doneCount < 14) {
    return {
      hasEnoughEvidence: false,
      message:
        'Can’t tell yet — log at least 2 monthly check-ups and 14+ days of your routine to spot a trend.'
    };
  }

  const first = verified[0]!;
  const latest = verified[verified.length - 1]!;
  return {
    hasEnoughEvidence: true,
    message: `You logged ${consistencyPct}% of days. Your self-rating moved from ${first.rating} to ${latest.rating} out of 5.`
  };
}
