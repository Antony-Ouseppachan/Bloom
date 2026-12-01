import type { RewardItem } from '@/data/schemas';
import type { RedeemedReward } from '@/domain/types';

export const SEEDS_PER_CHECKIN = 10;
export const MILESTONE_BONUSES: Record<number, number> = {
  7: 25,
  14: 35,
  30: 50,
  60: 75,
  90: 100
};

export function earnSeeds(
  currentBalance: number,
  newDoneCount: number
): { balance: number; earned: number; milestoneBonus: number } {
  const milestoneBonus = MILESTONE_BONUSES[newDoneCount] ?? 0;
  const earned = SEEDS_PER_CHECKIN + milestoneBonus;
  return {
    balance: currentBalance + earned,
    earned,
    milestoneBonus
  };
}

export function redeemReward(
  balance: number,
  redeemed: readonly RedeemedReward[],
  reward: RewardItem,
  randomSuffix = Math.random().toString(36).slice(2, 6).toUpperCase()
):
  | { ok: true; balance: number; redeemed: RedeemedReward[]; record: RedeemedReward }
  | { ok: false; reason: string } {
  if (redeemed.some((r) => r.id === reward.id)) {
    return { ok: false, reason: 'Reward already redeemed (single-use).' };
  }
  if (balance < reward.cost) {
    return { ok: false, reason: `Need ${reward.cost - balance} more Petals.` };
  }

  const record: RedeemedReward = {
    id: reward.id,
    code: `${reward.codePrefix}-${randomSuffix}`
  };

  return {
    ok: true,
    balance: balance - reward.cost,
    redeemed: [...redeemed, record],
    record
  };
}
