import { z } from 'zod';

export const GoalSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  desc: z.string().min(1),
  sensitive: z.boolean().default(false)
});

export const QuizOptionSchema = z.object({
  value: z.string().min(1),
  label: z.string().min(1),
  isRedFlag: z.boolean().optional()
});

export const QuizQuestionSchema = z.object({
  id: z.string().min(1),
  prompt: z.string().min(1),
  type: z.enum(['choice', 'safety']).default('choice'),
  options: z.array(QuizOptionSchema).min(1)
});

export const ProductSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  price: z.number().nonnegative(),
  priceLabel: z.string().min(1),
  imageUrl: z.string().optional()
});

export const CheckupGuideSchema = z.object({
  title: z.string().min(1),
  tips: z.array(z.string().min(1)).min(1),
  frameLabel: z.string().optional()
});

export const BrandConfigSchema = z.object({
  id: z.enum(['man-matters', 'be-bodywise', 'little-joys', 'root-labs']),
  name: z.string().min(1),
  tone: z.string().min(1),
  accent: z.string().min(1),
  tagline: z.string().min(1),
  leadGoal: z.string().min(1),
  comingSoon: z.boolean().default(false),
  checkupType: z.enum(['photo', 'parent-checkin', 'none']),
  checkupGuide: CheckupGuideSchema.optional(),
  goals: z.array(GoalSchema),
  quizQuestions: z.array(QuizQuestionSchema),
  products: z.record(z.string(), ProductSchema),
  timeline: z.string().min(1).default('Most people judge results at about 3 months.')
});

export const PlanRuleSchema = z.object({
  if: z.record(z.string(), z.string()),
  then: z.object({
    tier: z.enum(['Starter', 'Core', 'Complete']),
    add: z.array(z.string().min(1)).min(1),
    schedule: z.record(z.string(), z.string()),
    reasons: z.record(z.string(), z.string()),
    whyRule: z.string().min(1)
  })
});

export const BrandRulesFileSchema = z.object({
  brandId: z.enum(['man-matters', 'be-bodywise', 'little-joys', 'root-labs']),
  rules: z.array(PlanRuleSchema)
});

export const RewardItemSchema = z.object({
  id: z.string().min(1),
  days: z.number().int().positive(),
  cost: z.number().int().positive(),
  title: z.string().min(1),
  codePrefix: z.string().min(1),
  desc: z.string().min(1)
});

export const RewardsCatalogSchema = z.array(RewardItemSchema).min(1);

export type Goal = z.infer<typeof GoalSchema>;
export type QuizOption = z.infer<typeof QuizOptionSchema>;
export type QuizQuestion = z.infer<typeof QuizQuestionSchema>;
export type Product = z.infer<typeof ProductSchema>;
export type BrandConfig = z.infer<typeof BrandConfigSchema>;
export type PlanRule = z.infer<typeof PlanRuleSchema>;
export type BrandRulesFile = z.infer<typeof BrandRulesFileSchema>;
export type RewardItem = z.infer<typeof RewardItemSchema>;
