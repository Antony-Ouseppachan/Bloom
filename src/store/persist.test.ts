import { describe, it, expect, beforeEach } from 'vitest';
import {
  INITIAL_PERSISTED_STATE,
  LEGACY_STORAGE_KEY,
  migrateLegacyStorageKey,
  migratePersistedState,
  STORE_STORAGE_KEY
} from './persist';

describe('persist migration', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('returns initial state when persisted data is null or invalid', () => {
    expect(migratePersistedState(null, 0)).toEqual(INITIAL_PERSISTED_STATE);
    expect(migratePersistedState('bad', 1)).toEqual(INITIAL_PERSISTED_STATE);
  });

  it('migrates v1 state missing cart and theme to v3', () => {
    const v1 = {
      profile: { brand: 'man-matters', goal: 'hair-loss', quiz: {}, startDate: '2026-11-01' },
      log: [{ date: '2026-11-01', done: true, rest: false }]
    };
    const migrated = migratePersistedState(v1, 1);
    expect(migrated.cart).toEqual([]);
    expect(migrated.seeds).toEqual({ balance: 0, redeemed: [] });
    expect(migrated.theme).toBe('light');
    expect(migrated.log).toHaveLength(1);
  });

  it('migrates legacy mosaic-journeys-store key to bloom-v1 and removes old key', () => {
    window.localStorage.setItem(
      LEGACY_STORAGE_KEY,
      JSON.stringify({
        state: {
          profile: { brand: 'man-matters', goal: 'hair-loss', quiz: {}, startDate: '2026-11-01' },
          seeds: { balance: 120, redeemed: [] }
        },
        version: 2
      })
    );

    const didMigrate = migrateLegacyStorageKey(window.localStorage);
    expect(didMigrate).toBe(true);
    expect(window.localStorage.getItem(LEGACY_STORAGE_KEY)).toBeNull();

    const rawNew = window.localStorage.getItem(STORE_STORAGE_KEY);
    expect(rawNew).toContain('"balance":120');
  });
});
