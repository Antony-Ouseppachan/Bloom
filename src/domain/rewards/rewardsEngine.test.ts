import { describe, it, expect } from 'vitest';
import { REWARDS_CATALOG } from '@/data';
import { earnSeeds, redeemReward } from './rewardsEngine';

describe('rewardsEngine', () => {
  it('awards 10 seeds per check-in plus milestone bonus at day 7', () => {
    expect(earnSeeds(50, 6)).toEqual({ balance: 60, earned: 10, milestoneBonus: 0 });
    expect(earnSeeds(60, 7)).toEqual({ balance: 95, earned: 35, milestoneBonus: 25 });
  });

  it('redeems a reward once and deducts seeds', () => {
    const reward = REWARDS_CATALOG[0]!; // 140 seeds
    const res = redeemReward(200, [], reward, 'ABCD');
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.balance).toBe(60);
      expect(res.record.code).toBe('PETAL5-ABCD');
      const second = redeemReward(res.balance, res.redeemed, reward, 'EFGH');
      expect(second.ok).toBe(false);
    }
  });

  it('rejects redemption when balance is insufficient', () => {
    const reward = REWARDS_CATALOG[0]!;
    const res = redeemReward(50, [], reward, 'ABCD');
    expect(res.ok).toBe(false);
  });
});
