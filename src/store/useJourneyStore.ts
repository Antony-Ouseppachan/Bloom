import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { useShallow } from 'zustand/react/shallow';
import { getBrandById, REWARDS_CATALOG, RULES_BY_BRAND } from '@/data';
import type { BrandConfig, Product } from '@/data/schemas';
import { recommendPlan } from '@/domain/engine/planEngine';
import { earnSeeds, redeemReward } from '@/domain/rewards/rewardsEngine';
import { restDayRule } from '@/domain/streak/streakEngine';
import type { CheckupRecord, LogEntry, PlanResult, QuizAnswers } from '@/domain/types';
import { addDaysLocalISO, systemClock, todayLocalISO, type Clock } from '@/lib/date';
import { safeLocalStorage } from '@/lib/storage/localStorageAdapter';
import { clearAllPhotos, savePhoto } from '@/lib/storage/photoStore';
import {
  INITIAL_PERSISTED_STATE,
  migratePersistedState,
  STORE_STORAGE_KEY,
  STORE_VERSION,
  type PersistedState
} from './persist';

export interface JourneyStoreState extends PersistedState {
  // Non-persisted ephemeral UI / sample state
  sampleData: Omit<PersistedState, 'theme'> | null;
  samplePhotos: Record<string, string>;
  toastMessage: string | null;

  // Actions
  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
  showToast: (msg: string) => void;
  clearToast: () => void;

  completeQuiz: (
    brandId: BrandConfig['id'],
    goalId: string,
    answers: QuizAnswers,
    clock?: Clock
  ) => PlanResult;

  addPlanToCart: () => void;
  removeFromCart: (index: number) => void;
  clearCart: () => void;

  logDoneToday: (clock?: Clock) => void;
  logRestDay: (clock?: Clock) => void;
  redeem: (rewardId: string) => void;

  addPhotoCheckup: (blob: Blob, rating: number, clock?: Clock) => Promise<void>;
  addParentCheckin: (heightCm: number, rating: number, note: string, clock?: Clock) => void;
  deleteAllPhotos: () => Promise<void>;

  loadSampleJourney: (clock?: Clock) => void;
  exitSampleJourney: () => void;
  resetEverything: () => Promise<void>;
}

function createSampleSvgDataUrl(label: string, bg: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">
    <rect width="400" height="300" fill="${bg}"/>
    <circle cx="200" cy="130" r="80" fill="rgba(255,255,255,0.14)"/>
    <text x="200" y="145" font-family="sans-serif" font-size="20" font-weight="bold" fill="#fff" text-anchor="middle">${label}</text>
    <text x="200" y="175" font-family="sans-serif" font-size="13" fill="#e6f6ea" text-anchor="middle">On-device sample check-up</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const useJourneyStore = create<JourneyStoreState>()(
  persist(
    (set, get) => ({
      ...INITIAL_PERSISTED_STATE,
      sampleData: null,
      samplePhotos: {},
      toastMessage: null,

      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      showToast: (msg) => set({ toastMessage: msg }),
      clearToast: () => set({ toastMessage: null }),

      completeQuiz: (brandId, goalId, answers, clock = systemClock) => {
        const brand = getBrandById(brandId);
        if (!brand) {
          return { blocked: true, reasons: ['Brand not found.'] };
        }
        const rules = RULES_BY_BRAND[brandId] ?? [];
        const plan = recommendPlan(brand, rules, goalId, answers);
        const profile = {
          brand: brandId,
          goal: goalId,
          quiz: answers,
          startDate: todayLocalISO(clock)
        };

        set({
          sampleData: null,
          samplePhotos: {},
          profile,
          plan
        });
        return plan;
      },

      addPlanToCart: () => {
        const state = get();
        const active = state.sampleData ?? state;
        if (!active.plan || active.plan.blocked) return;
        const items: Product[] = [...active.plan.items];
        if (state.sampleData) {
          set({
            sampleData: { ...state.sampleData, cart: items },
            toastMessage: 'Plan added to demo cart!'
          });
        } else {
          set({ cart: items, toastMessage: 'Plan added to demo cart!' });
        }
      },

      removeFromCart: (index) => {
        const state = get();
        if (state.sampleData) {
          const next = [...state.sampleData.cart];
          next.splice(index, 1);
          set({ sampleData: { ...state.sampleData, cart: next } });
        } else {
          const next = [...state.cart];
          next.splice(index, 1);
          set({ cart: next });
        }
      },

      clearCart: () => {
        const state = get();
        if (state.sampleData) {
          set({
            sampleData: { ...state.sampleData, cart: [] },
            toastMessage: 'Demo order complete! No payment was processed.'
          });
        } else {
          set({ cart: [], toastMessage: 'Demo order complete! No payment was processed.' });
        }
      },

      logDoneToday: (clock = systemClock) => {
        const state = get();
        const today = todayLocalISO(clock);
        const active = state.sampleData ?? state;
        if (active.log.some((e) => e.date === today)) return;

        const nextLog: LogEntry[] = [...active.log, { date: today, done: true, rest: false }];
        const doneCount = nextLog.filter((e) => e.done).length;
        const { balance, earned, milestoneBonus } = earnSeeds(active.seeds.balance, doneCount);
        const nextSeeds = { ...active.seeds, balance };
        const msg =
          milestoneBonus > 0
            ? `+${earned} Petals (includes +${milestoneBonus} milestone bonus)!`
            : `+${earned} Petals! Your bloom grew a little today.`;

        if (state.sampleData) {
          set({
            sampleData: { ...state.sampleData, log: nextLog, seeds: nextSeeds },
            toastMessage: msg
          });
        } else {
          set({ log: nextLog, seeds: nextSeeds, toastMessage: msg });
        }
      },

      logRestDay: (clock = systemClock) => {
        const state = get();
        const today = todayLocalISO(clock);
        const active = state.sampleData ?? state;
        if (active.log.some((e) => e.date === today) || restDayRule(active.log, clock)) return;

        const nextLog: LogEntry[] = [...active.log, { date: today, done: false, rest: true }];
        const msg = 'Rest day logged. Your bloom is safe and waiting.';
        if (state.sampleData) {
          set({ sampleData: { ...state.sampleData, log: nextLog }, toastMessage: msg });
        } else {
          set({ log: nextLog, toastMessage: msg });
        }
      },

      redeem: (rewardId) => {
        const state = get();
        const reward = REWARDS_CATALOG.find((r) => r.id === rewardId);
        if (!reward) return;
        const active = state.sampleData ?? state;
        const result = redeemReward(active.seeds.balance, active.seeds.redeemed, reward);
        if (!result.ok) {
          set({ toastMessage: result.reason });
          return;
        }
        const nextSeeds = { balance: result.balance, redeemed: result.redeemed };
        const msg = `Redeemed! Code: ${result.record.code}`;
        if (state.sampleData) {
          set({ sampleData: { ...state.sampleData, seeds: nextSeeds }, toastMessage: msg });
        } else {
          set({ seeds: nextSeeds, toastMessage: msg });
        }
      },

      addPhotoCheckup: async (blob, rating, clock = systemClock) => {
        const state = get();
        const active = state.sampleData ?? state;
        const month = active.checkups.length;
        const key = `photo-m${month}-${Date.now()}`;
        await savePhoto(key, blob, month);
        const record: CheckupRecord = {
          month,
          date: todayLocalISO(clock),
          photoKey: key,
          rating
        };
        const nextCheckups = [...active.checkups, record];
        if (state.sampleData) {
          set({
            sampleData: { ...state.sampleData, checkups: nextCheckups },
            toastMessage: 'Saved privately on this device.'
          });
        } else {
          set({ checkups: nextCheckups, toastMessage: 'Saved privately on this device.' });
        }
      },

      addParentCheckin: (heightCm, rating, note, clock = systemClock) => {
        const state = get();
        const active = state.sampleData ?? state;
        const record: CheckupRecord = {
          month: active.checkups.length,
          date: todayLocalISO(clock),
          heightCm,
          rating,
          note: note.trim()
        };
        const nextCheckups = [...active.checkups, record];
        if (state.sampleData) {
          set({
            sampleData: { ...state.sampleData, checkups: nextCheckups },
            toastMessage: 'Parent check-in saved.'
          });
        } else {
          set({ checkups: nextCheckups, toastMessage: 'Parent check-in saved.' });
        }
      },

      deleteAllPhotos: async () => {
        await clearAllPhotos();
        const state = get();
        if (state.sampleData) {
          set({
            sampleData: { ...state.sampleData, checkups: [] },
            samplePhotos: {},
            toastMessage: 'All on-device photos deleted.'
          });
        } else {
          set({ checkups: [], toastMessage: 'All on-device photos deleted.' });
        }
      },

      loadSampleJourney: (clock = systemClock) => {
        const today = todayLocalISO(clock);
        const startDate = addDaysLocalISO(today, -44);
        const answers: QuizAnswers = {
          stage: 'early',
          duration: '3-12m',
          preference: 'simple',
          budget: 'starter',
          safety: 'none'
        };
        const mm = getBrandById('man-matters')!;
        const plan = recommendPlan(mm, RULES_BY_BRAND['man-matters'] ?? [], 'hair-loss', answers);

        const logs: LogEntry[] = [];
        for (let i = 0; i < 44; i++) {
          const d = addDaysLocalISO(startDate, i);
          if (i % 13 === 5) {
            logs.push({ date: d, done: false, rest: true });
          } else if (i % 7 !== 6) {
            logs.push({ date: d, done: true, rest: false });
          }
        }

        const samplePhotos: Record<string, string> = {
          'sample-m0': createSampleSvgDataUrl('Month 0 Baseline', '#2e4a38'),
          'sample-m1': createSampleSvgDataUrl('Month 1 Check-up', '#24663b')
        };

        set({
          sampleData: {
            profile: {
              brand: 'man-matters',
              goal: 'hair-loss',
              quiz: answers,
              startDate
            },
            plan,
            log: logs,
            seeds: { balance: 390, redeemed: [] },
            checkups: [
              {
                month: 0,
                date: startDate,
                photoKey: 'sample-m0',
                rating: 2,
                note: 'Baseline hairline & crown'
              },
              {
                month: 1,
                date: addDaysLocalISO(startDate, 30),
                photoKey: 'sample-m1',
                rating: 3,
                note: 'Less shedding on pillow'
              }
            ],
            cart: []
          },
          samplePhotos,
          toastMessage: '45-day sample journey loaded in memory (your saved data is untouched).'
        });
      },

      exitSampleJourney: () => {
        set({
          sampleData: null,
          samplePhotos: {},
          toastMessage: 'Exited sample journey.'
        });
      },

      resetEverything: async () => {
        await clearAllPhotos();
        set((s) => ({
          ...INITIAL_PERSISTED_STATE,
          theme: s.theme,
          sampleData: null,
          samplePhotos: {},
          toastMessage: 'All local data cleared.'
        }));
      }
    }),
    {
      name: STORE_STORAGE_KEY,
      version: STORE_VERSION,
      storage: createJSONStorage(() => safeLocalStorage),
      migrate: migratePersistedState,
      partialize: (state): PersistedState => ({
        profile: state.profile,
        plan: state.plan,
        log: state.log,
        seeds: state.seeds,
        checkups: state.checkups,
        cart: state.cart,
        theme: state.theme
      })
    }
  )
);

export function selectActiveJourney(state: JourneyStoreState): Omit<PersistedState, 'theme'> {
  return (
    state.sampleData ?? {
      profile: state.profile,
      plan: state.plan,
      log: state.log,
      seeds: state.seeds,
      checkups: state.checkups,
      cart: state.cart
    }
  );
}

export function useActiveJourney() {
  return useJourneyStore(useShallow(selectActiveJourney));
}
