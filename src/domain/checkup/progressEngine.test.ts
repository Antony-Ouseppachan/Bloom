import { describe, it, expect } from 'vitest';
import { summariseProgress } from './progressEngine';

describe('progressEngine', () => {
  it('returns "can’t tell yet" when evidence is thin', () => {
    const res = summariseProgress([{ month: 0, date: '2026-11-01', rating: 2 }], 10, 80);
    expect(res.hasEnoughEvidence).toBe(false);
    expect(res.message).toMatch(/can’t tell yet/i);
  });

  it('summarises consistency and rating shift when 2+ checkups and 14+ days exist', () => {
    const res = summariseProgress(
      [
        { month: 0, date: '2026-11-01', rating: 2 },
        { month: 1, date: '2026-12-01', rating: 3 }
      ],
      30,
      84
    );
    expect(res.hasEnoughEvidence).toBe(true);
    expect(res.message).toBe(
      'You logged 84% of days. Your self-rating moved from 2 to 3 out of 5.'
    );
  });
});
