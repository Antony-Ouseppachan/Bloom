import type { BrandConfig, Product } from '@/data/schemas';
import type {
  CheckupRecord,
  LogEntry,
  PlanResult,
  QuizAnswers,
  RedeemedReward
} from '@/domain/types';

export const STORE_VERSION = 2;
export const STORE_STORAGE_KEY = 'mosaic-journeys-store';

export interface PersistedState {
  profile: {
    brand: BrandConfig['id'];
    goal: string;
    quiz: QuizAnswers;
    startDate: string;
  } | null;
  plan: PlanResult | null;
  log: LogEntry[];
  seeds: {
    balance: number;
    redeemed: RedeemedReward[];
  };
  checkups: CheckupRecord[];
  cart: Product[];
  theme: 'light' | 'dark';
}

export const INITIAL_PERSISTED_STATE: PersistedState = {
  profile: null,
  plan: null,
  log: [],
  seeds: { balance: 0, redeemed: [] },
  checkups: [],
  cart: [],
  theme: 'light'
};

export function migratePersistedState(persisted: unknown, version: number): PersistedState {
  if (!persisted || typeof persisted !== 'object') {
    return { ...INITIAL_PERSISTED_STATE };
  }

  const state = { ...(persisted as Record<string, unknown>) };

  // v0/v1 -> v2: ensure cart array and seeds structure exist
  if (version < 2) {
    if (!Array.isArray(state.cart)) state.cart = [];
    if (!state.seeds || typeof state.seeds !== 'object') {
      state.seeds = { balance: 0, redeemed: [] };
    }
    if (!Array.isArray(state.log)) state.log = [];
    if (!Array.isArray(state.checkups)) state.checkups = [];
    if (state.theme !== 'light' && state.theme !== 'dark') state.theme = 'light';
  }

  return {
    ...INITIAL_PERSISTED_STATE,
    ...(state as Partial<PersistedState>)
  };
}
