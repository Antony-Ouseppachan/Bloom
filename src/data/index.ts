import { z } from 'zod';
import {
  BrandConfigSchema,
  BrandRulesFileSchema,
  RewardsCatalogSchema,
  type BrandConfig,
  type PlanRule,
  type RewardItem
} from './schemas';

import manMattersRaw from './brands/man-matters.json';
import beBodywiseRaw from './brands/be-bodywise.json';
import littleJoysRaw from './brands/little-joys.json';
import rootLabsRaw from './brands/root-labs.json';

import manMattersRulesRaw from './rules/man-matters.json';
import beBodywiseRulesRaw from './rules/be-bodywise.json';
import littleJoysRulesRaw from './rules/little-joys.json';
import rootLabsRulesRaw from './rules/root-labs.json';

import rewardsRaw from './rewards.json';

export function validateWithContext<T>(
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  raw: unknown,
  fileName: string
): T {
  const result = schema.safeParse(raw);
  if (!result.success) {
    const issue = result.error.issues[0];
    const path = issue?.path?.join('.') || '(root)';
    throw new Error(
      `Invalid config in ${fileName} at "${path}": ${issue?.message ?? 'unknown error'}`
    );
  }
  return result.data;
}

export const BRANDS: readonly BrandConfig[] = [
  validateWithContext(BrandConfigSchema, manMattersRaw, 'brands/man-matters.json'),
  validateWithContext(BrandConfigSchema, beBodywiseRaw, 'brands/be-bodywise.json'),
  validateWithContext(BrandConfigSchema, littleJoysRaw, 'brands/little-joys.json'),
  validateWithContext(BrandConfigSchema, rootLabsRaw, 'brands/root-labs.json')
];

const RULES_FILES = [
  validateWithContext(BrandRulesFileSchema, manMattersRulesRaw, 'rules/man-matters.json'),
  validateWithContext(BrandRulesFileSchema, beBodywiseRulesRaw, 'rules/be-bodywise.json'),
  validateWithContext(BrandRulesFileSchema, littleJoysRulesRaw, 'rules/little-joys.json'),
  validateWithContext(BrandRulesFileSchema, rootLabsRulesRaw, 'rules/root-labs.json')
];

export const RULES_BY_BRAND: Record<string, readonly PlanRule[]> = Object.fromEntries(
  RULES_FILES.map((rf) => [rf.brandId, rf.rules])
);

export const REWARDS_CATALOG: readonly RewardItem[] = validateWithContext(
  RewardsCatalogSchema,
  rewardsRaw,
  'rewards.json'
);

export function getBrandById(brandId: string): BrandConfig | undefined {
  return BRANDS.find((b) => b.id === brandId);
}
