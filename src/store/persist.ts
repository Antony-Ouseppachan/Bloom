import { BRAND } from '@/brand/constants';
import type { BrandConfig, Product } from '@/data/schemas';
import type {
  CheckupRecord,
  LogEntry,
  PlanResult,
  QuizAnswers,
  RedeemedReward
} from '@/domain/types';

export const STORE_VERSION = 3;
export const STORE_STORAGE_KEY = BRAND.storageKey;
export const LEGACY_STORAGE_KEY = BRAND.legacyStorageKey;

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

  if (version < 3) {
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

/**
 * Migrates data from the legacy `mosaic-journeys-store` localStorage key
 * to `bloom-v1` and removes the legacy key.
 */
export function migrateLegacyStorageKey(storage: Storage): boolean {
  try {
    const current = storage.getItem(STORE_STORAGE_KEY);
    if (current) return false;
    const legacy = storage.getItem(LEGACY_STORAGE_KEY);
    if (!legacy) return false;

    const parsed = JSON.parse(legacy) as { state?: unknown; version?: number };
    const migrated = migratePersistedState(parsed.state ?? parsed, parsed.version ?? 2);
    storage.setItem(STORE_STORAGE_KEY, JSON.stringify({ state: migrated, version: STORE_VERSION }));
    storage.removeItem(LEGACY_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
