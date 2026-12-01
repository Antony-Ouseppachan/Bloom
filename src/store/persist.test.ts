import { describe, it, expect } from 'vitest';
import { INITIAL_PERSISTED_STATE, migratePersistedState } from './persist';

describe('persist migration', () => {
  it('returns initial state when persisted data is null or invalid', () => {
    expect(migratePersistedState(null, 0)).toEqual(INITIAL_PERSISTED_STATE);
    expect(migratePersistedState('bad', 1)).toEqual(INITIAL_PERSISTED_STATE);
  });

  it('migrates v1 state missing cart and theme to v2', () => {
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
});
