import { describe, it, expect, beforeEach } from 'vitest';
import {
  INITIAL_PERSISTED_STATE,
  LEGACY_STORAGE_KEY,
  migrateLegacyStorageKey,
  migratePersistedState,
  STORE_STORAGE_KEY
} from './persist';
import { useBeBodywiseStore } from './useBeBodywiseStore';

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

  it('migrates Be Bodywise v1 store state to v2 with intent, suggestions, and shelf metadata defaults', () => {
    const migrate = useBeBodywiseStore.persist.getOptions().migrate;
    expect(migrate).toBeTypeOf('function');
    const v1 = {
      profile: {
        track: 'skin',
        concern: 'acne-marks',
        preference: 'minimal',
        safetyMedical: 'none'
      },
      shelf: [{ id: 's1', name: 'Cleanser', step: 'cleanse' }]
    };
    const migrated = migrate!(v1, 1) as {
      profile: { intent: string; suggestions: string };
      shelf: Array<{ usage: string; level: string }>;
      dismissedRunwayIds: string[];
      chat: { nodeId: string; history: unknown[] };
    };
    expect(migrated.profile.intent).toBe('mix');
    expect(migrated.profile.suggestions).toBe('on');
    expect(migrated.shelf[0]!.usage).toBe('both');
    expect(migrated.shelf[0]!.level).toBe('full');
    expect(migrated.dismissedRunwayIds).toEqual([]);
    expect(migrated.chat.nodeId).toBe('ageGate');
  });

  it('migrates Be Bodywise state to v4 with faceCheckConsent and clears everything on deleteMyFaceData', async () => {
    const migrate = useBeBodywiseStore.persist.getOptions().migrate;
    const migrated = migrate!({}, 3) as {
      faceCheckConsent: string;
      hasFaceReference: boolean;
      hasFaceAvatar: boolean;
    };
    expect(migrated.faceCheckConsent).toBe('unset');
    expect(migrated.hasFaceReference).toBe(false);
    expect(migrated.hasFaceAvatar).toBe(false);

    useBeBodywiseStore.setState({
      faceCheckConsent: 'granted',
      hasFaceReference: true,
      hasFaceAvatar: true,
      checkups: [{ month: 0, date: '2026-12-01', rating: 3, samePersonStatus: 'match' }]
    });
    await useBeBodywiseStore.getState().deleteMyFaceData();
    const after = useBeBodywiseStore.getState();
    expect(after.faceCheckConsent).toBe('unset');
    expect(after.hasFaceReference).toBe(false);
    expect(after.hasFaceAvatar).toBe(false);
    expect(after.checkups).toEqual([]);
  });
});
