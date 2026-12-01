import { describe, it, expect } from 'vitest';
import { BW_CATALOG, BW_RULES, getQuizForTrack } from '@/data/beBodywise';
import { adaptBwPlan, buildBwProfile, recommendBwPlan } from './specialistEngine';

describe('Be Bodywise specialistEngine', () => {
  it('builds a validated skin profile and recommends a Minimal acne plan', () => {
    const questions = getQuizForTrack('skin');
    const profile = buildBwProfile('skin', questions, {
      concern: 'acne-marks',
      preference: 'minimal',
      sensitivity: 'moderate',
      safetyMedical: 'none'
    });

    const plan = recommendBwPlan(profile, BW_CATALOG, BW_RULES, []);
    expect(plan.safetyGate.blocked).toBe(false);
    expect(plan.tier).toBe('Minimal');
    expect(plan.items).toHaveLength(3);
    expect(plan.cartTotal).toBeGreaterThan(0);
  });

  it('deducts items already owned on the user shelf from cartTotal', () => {
    const questions = getQuizForTrack('skin');
    const profile = buildBwProfile('skin', questions, {
      concern: 'acne-marks',
      preference: 'minimal',
      safetyMedical: 'none'
    });

    const full = recommendBwPlan(profile, BW_CATALOG, BW_RULES, []);
    const withShelf = recommendBwPlan(profile, BW_CATALOG, BW_RULES, [
      { id: 's1', name: 'My existing cleanser', step: 'cleanse' }
    ]);

    expect(withShelf.items.find((i) => i.product.step === 'cleanse')?.ownedOnShelf).toBe(true);
    expect(withShelf.cartTotal).toBe(full.cartTotal - 329);
  });

  it('triggers safetyGate when pregnancy or PCOS/medical red flag is selected', () => {
    const questions = getQuizForTrack('skin');
    const profile = buildBwProfile('skin', questions, {
      concern: 'pcos-medical',
      safetyMedical: 'pregnant'
    });

    const plan = recommendBwPlan(profile, BW_CATALOG, BW_RULES, []);
    expect(plan.safetyGate.blocked).toBe(true);
    expect(plan.safetyGate.reasons.length).toBeGreaterThan(0);
    expect(plan.items).toHaveLength(0);
  });

  it('adapts guidance based on weekly rating and consistency', () => {
    expect(adaptBwPlan(null, 0)).toMatch(/first weekly photo/i);
    expect(adaptBwPlan(3, 45)).toMatch(/under 60%/i);
    expect(adaptBwPlan(2, 85)).toMatch(/pause any active serum/i);
    expect(adaptBwPlan(4, 85)).toMatch(/Steady progress/i);
  });
});
