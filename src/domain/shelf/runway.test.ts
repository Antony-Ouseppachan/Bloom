import { describe, it, expect } from 'vitest';
import { canShowWeeklySuggestion, estimateRunway } from './runway';

describe('shelf runway and weekly suggestion cap', () => {
  it('estimates days remaining and flags low items (~10 days or low level)', () => {
    const low = estimateRunway({ usage: 'both', level: 'low', sizeMl: 50 });
    expect(low.isLow).toBe(true);
    expect(low.avgDays).toBeLessThanOrEqual(10);
    expect(low.label).toContain('estimate');

    const full = estimateRunway({ usage: 'am', level: 'full', sizeMl: 100 });
    expect(full.isLow).toBe(false);
    expect(full.avgDays).toBeGreaterThan(50);
  });

  it('enforces max 1 suggestion per week and respects suggestions=off', () => {
    expect(canShowWeeklySuggestion('off', null, '2026-12-01')).toBe(false);
    expect(canShowWeeklySuggestion('on', null, '2026-12-01')).toBe(true);
    expect(canShowWeeklySuggestion('on', '2026-11-28', '2026-12-01')).toBe(false);
    expect(canShowWeeklySuggestion('on', '2026-11-20', '2026-12-01')).toBe(true);
  });
});
