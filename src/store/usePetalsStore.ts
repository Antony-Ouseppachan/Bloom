import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface StoreRewardItem {
  id: string;
  title: string;
  subtitle: string;
  code: string;
  cost: number;
}

export interface RedeemedReward extends StoreRewardItem {
  redeemedAt: string;
}

export const STORE_REWARDS: StoreRewardItem[] = [
  {
    id: 'voucher-100',
    title: '₹100 Off Voucher',
    subtitle: 'Valid on your next refill or routine order',
    code: 'BLOOM100',
    cost: 10
  },
  {
    id: 'coupon-15',
    title: '15% Off Coupon',
    subtitle: 'Applies across Be Bodywise, Man Matters & Little Joys',
    code: 'BLOOM15',
    cost: 25
  },
  {
    id: 'voucher-250',
    title: '₹250 Routine Voucher',
    subtitle: 'Extra savings on bundles & monthly refills',
    code: 'GLOW250',
    cost: 50
  },
  {
    id: 'free-mini',
    title: 'Free Travel-Size Product',
    subtitle: 'Claim a complimentary mini product on your next order',
    code: 'FREEMINI',
    cost: 100
  }
];

interface PetalsStoreState {
  spentPetals: number;
  redeemed: RedeemedReward[];
  redeemReward: (reward: StoreRewardItem, totalEarned: number) => boolean;
  resetPetalsStore: () => void;
}

export const usePetalsStore = create<PetalsStoreState>()(
  persist(
    (set, get) => ({
      spentPetals: 0,
      redeemed: [],
      redeemReward: (reward, totalEarned) => {
        const available = Math.max(0, totalEarned - get().spentPetals);
        if (available < reward.cost) return false;
        set((state) => ({
          spentPetals: state.spentPetals + reward.cost,
          redeemed: [
            {
              ...reward,
              redeemedAt: new Date().toLocaleDateString()
            },
            ...state.redeemed
          ]
        }));
        return true;
      },
      resetPetalsStore: () => set({ spentPetals: 0, redeemed: [] })
    }),
    { name: 'bloom-petals-store-v1' }
  )
);
