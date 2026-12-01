import { describe, it, expect, beforeEach } from 'vitest';
import { STORE_STORAGE_KEY } from './persist';
import { selectActiveJourney, useJourneyStore } from './useJourneyStore';

describe('useJourneyStore', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await useJourneyStore.getState().resetEverything();
  });

  it('completes quiz, logs daily check-in, and redeems a reward', () => {
    const clock = () => new Date(2026, 11, 1, 10, 0, 0);
    const plan = useJourneyStore
      .getState()
      .completeQuiz(
        'man-matters',
        'hair-loss',
        { stage: 'early', preference: 'simple', safety: 'none' },
        clock
      );

    expect(plan.blocked).toBe(false);
    useJourneyStore.getState().logDoneToday(clock);
    const active = selectActiveJourney(useJourneyStore.getState());
    expect(active.log).toHaveLength(1);
    expect(active.seeds.balance).toBe(10);
  });

  it('loads 45-day sample journey in memory without overwriting persisted real data', () => {
    const clock = () => new Date(2026, 11, 1, 10, 0, 0);
    useJourneyStore
      .getState()
      .completeQuiz('be-bodywise', 'clear-skin', { preference: 'simple', safety: 'none' }, clock);

    const beforeRaw = window.localStorage.getItem(STORE_STORAGE_KEY);
    expect(beforeRaw).toContain('be-bodywise');

    useJourneyStore.getState().loadSampleJourney(clock);
    expect(useJourneyStore.getState().sampleData?.profile?.brand).toBe('man-matters');

    // Persisted localStorage still has the user's real Be Bodywise data
    const afterRaw = window.localStorage.getItem(STORE_STORAGE_KEY);
    expect(afterRaw).toContain('be-bodywise');
    expect(afterRaw).not.toContain('sample-m0');

    useJourneyStore.getState().exitSampleJourney();
    expect(selectActiveJourney(useJourneyStore.getState()).profile?.brand).toBe('be-bodywise');
  });
});
