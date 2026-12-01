import { describe, it, expect } from 'vitest';
import { computeStreak, plantStage, restDayRule } from './streakEngine';

describe('streakEngine', () => {
  it('maps doneCount to 5 bloom stages at 7/14/30/60/90 days', () => {
    expect(plantStage(0)).toEqual({ stage: 'seed', stageLabel: 'Seed', nextMilestone: 7 });
    expect(plantStage(7)).toEqual({ stage: 'sprout', stageLabel: 'Sprout', nextMilestone: 14 });
    expect(plantStage(14)).toEqual({ stage: 'bud', stageLabel: 'Bud', nextMilestone: 30 });
    expect(plantStage(30)).toEqual({ stage: 'opening', stageLabel: 'Opening', nextMilestone: 60 });
    expect(plantStage(60)).toEqual({
      stage: 'full-bloom',
      stageLabel: 'Full bloom',
      nextMilestone: 90
    });
  });

  it('enforces 1 free rest day per 7-day window', () => {
    const clock = () => new Date(2026, 11, 1, 23, 55, 0); // 2026-12-01 23:55 local
    expect(restDayRule([{ date: '2026-11-28', done: false, rest: true }], clock)).toBe(true);
    expect(restDayRule([{ date: '2026-11-20', done: false, rest: true }], clock)).toBe(false);
  });

  it('pauses on missed day without resetting total doneCount', () => {
    const clock = () => new Date(2026, 11, 10, 0, 5, 0); // 2026-12-10 00:05 local (midnight edge)
    const summary = computeStreak(
      '2026-12-01',
      [
        { date: '2026-12-01', done: true, rest: false },
        { date: '2026-12-02', done: true, rest: false }
      ],
      clock
    );

    expect(summary.paused).toBe(true);
    expect(summary.doneCount).toBe(2);
    expect(summary.streak).toBe(0);
    expect(summary.doneToday).toBe(false);
  });

  it('counts active streak across consecutive done and rest days', () => {
    const clock = () => new Date(2026, 11, 4, 9, 0, 0);
    const summary = computeStreak(
      '2026-12-01',
      [
        { date: '2026-12-01', done: true, rest: false },
        { date: '2026-12-02', done: false, rest: true },
        { date: '2026-12-03', done: true, rest: false },
        { date: '2026-12-04', done: true, rest: false }
      ],
      clock
    );

    expect(summary.paused).toBe(false);
    expect(summary.streak).toBe(4);
    expect(summary.doneCount).toBe(3);
    expect(summary.doneToday).toBe(true);
  });
});
