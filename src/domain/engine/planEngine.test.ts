import { describe, it, expect } from 'vitest';
import { getBrandById, RULES_BY_BRAND } from '@/data';
import { applySafetyGate, recommendPlan } from './planEngine';

describe('planEngine', () => {
  it('generates a Starter plan with reasons for early hair-loss + simple preference', () => {
    const mm = getBrandById('man-matters')!;
    const rules = RULES_BY_BRAND['man-matters']!;
    const plan = recommendPlan(mm, rules, 'hair-loss', {
      stage: 'early',
      preference: 'simple',
      safety: 'none'
    });

    expect(plan.blocked).toBe(false);
    if (!plan.blocked) {
      expect(plan.tier).toBe('Starter');
      expect(plan.items.length).toBe(2);
      expect(plan.reasons['mm-serum']).toBeTruthy();
      expect(plan.timeline).toContain('3 months');
    }
  });

  it('generates a Complete plan when preference is complete', () => {
    const mm = getBrandById('man-matters')!;
    const rules = RULES_BY_BRAND['man-matters']!;
    const plan = recommendPlan(mm, rules, 'hair-loss', {
      stage: 'moderate',
      preference: 'complete',
      safety: 'none'
    });

    expect(plan.blocked).toBe(false);
    if (!plan.blocked) {
      expect(plan.tier).toBe('Complete');
      expect(plan.items.length).toBe(4);
    }
  });

  it('blocks the cart when a red flag is selected', () => {
    const mm = getBrandById('man-matters')!;
    const rules = RULES_BY_BRAND['man-matters']!;
    const plan = recommendPlan(mm, rules, 'hair-loss', {
      stage: 'early',
      preference: 'simple',
      safety: 'sudden-patchy'
    });

    expect(plan.blocked).toBe(true);
    if (plan.blocked) {
      expect(plan.reasons[0]).toMatch(/patchy/i);
    }
  });

  it('gates sensitive goals like Be Bodywise cycle-friendly routine', () => {
    const bw = getBrandById('be-bodywise')!;
    const gate = applySafetyGate(bw, 'cycle-routine', {});
    expect(gate.blocked).toBe(true);
    expect(gate.reasons[0]).toMatch(/doctor first/i);
  });

  it('blocks Little Joys when child is under 2', () => {
    const lj = getBrandById('little-joys')!;
    const rules = RULES_BY_BRAND['little-joys']!;
    const plan = recommendPlan(lj, rules, 'fewer-sick-days', {
      ageBand: 'under-2',
      preference: 'simple',
      safety: 'none'
    });
    expect(plan.blocked).toBe(true);
  });
});
