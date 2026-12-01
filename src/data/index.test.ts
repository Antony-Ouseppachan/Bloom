import { describe, it, expect } from 'vitest';
import { BRANDS, REWARDS_CATALOG, RULES_BY_BRAND, validateWithContext } from './index';
import { BrandConfigSchema } from './schemas';

describe('data config & Zod validation', () => {
  it('loads and validates all 4 brands, rules, and rewards', () => {
    expect(BRANDS.map((b) => b.id)).toEqual([
      'man-matters',
      'be-bodywise',
      'little-joys',
      'root-labs'
    ]);
    expect(RULES_BY_BRAND['man-matters']?.length).toBeGreaterThan(0);
    expect(REWARDS_CATALOG.length).toBe(4);
  });

  it('throws a clear error naming the file and field when validation fails', () => {
    expect(() =>
      validateWithContext(BrandConfigSchema, { id: 'unknown-brand' }, 'brands/broken.json')
    ).toThrow(/brands\/broken\.json.*id/);
  });
});
