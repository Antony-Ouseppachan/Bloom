import { z } from 'zod';

export const TrackSchema = z.enum(['skin', 'hair']);
export type Track = z.infer<typeof TrackSchema>;

export const BwQuizOptionSchema = z.object({
  value: z.string().min(1),
  label: z.string().min(1),
  isRedFlag: z.boolean().optional(),
  flagLabel: z.string().optional()
});

export const BwQuizQuestionSchema = z.object({
  id: z.string().min(1),
  track: z.enum(['skin', 'hair', 'both']),
  prompt: z.string().min(1),
  helper: z.string().optional(),
  placeholder: z.string().optional(),
  type: z.enum(['choice', 'safety', 'text']).default('choice'),
  options: z.array(BwQuizOptionSchema).default([])
});

export const BwQuizFileSchema = z.array(BwQuizQuestionSchema).min(1);

export const BwProductSchema = z.object({
  id: z.string().min(1),
  track: TrackSchema,
  step: z.enum(['cleanse', 'treat', 'protect', 'nourish']),
  name: z.string().min(1),
  price: z.number().nonnegative(),
  priceLabel: z.string().min(1),
  scheduleDefault: z.string().min(1),
  when: z.enum(['AM', 'PM', 'AM & PM', 'Wash day']),
  imageUrl: z.string().optional()
});

export const BwCatalogFileSchema = z.array(BwProductSchema).min(1);

export const BwRuleSchema = z.object({
  id: z.string().min(1),
  track: TrackSchema,
  if: z.record(z.string(), z.string()),
  then: z.object({
    tier: z.enum(['Minimal', 'Balanced', 'Complete']),
    add: z.array(z.string().min(1)).min(1),
    reasons: z.record(z.string(), z.string()),
    warnings: z.array(z.string()).default([]),
    whyRule: z.string().min(1)
  })
});

export const BwRulesFileSchema = z.array(BwRuleSchema).min(1);

export const BwMythSchema = z.object({
  id: z.string().min(1),
  track: TrackSchema,
  statement: z.string().min(1),
  isFact: z.boolean(),
  explanation: z.string().min(1)
});

export const BwMythsFileSchema = z.array(BwMythSchema).min(1);

export const IntentModeSchema = z.enum(['plan', 'have', 'track', 'mix']);
export type IntentMode = z.infer<typeof IntentModeSchema>;

export const SuggestionsPrefSchema = z.enum(['on', 'off']);
export type SuggestionsPref = z.infer<typeof SuggestionsPrefSchema>;

export const ShelfUsageSchema = z.enum(['am', 'pm', 'both', 'sometimes']);
export type ShelfUsage = z.infer<typeof ShelfUsageSchema>;

export const ShelfLevelSchema = z.enum(['full', 'half', 'low']);
export type ShelfLevel = z.infer<typeof ShelfLevelSchema>;

export const DialogueExpectsSchema = z.enum([
  'chips',
  'text',
  'number',
  'multiselect',
  'shelf-add'
]);
export type DialogueExpects = z.infer<typeof DialogueExpectsSchema>;

export const DialogueChipSchema = z.object({
  value: z.string().min(1),
  label: z.string().min(1),
  isRedFlag: z.boolean().optional(),
  flagLabel: z.string().optional()
});

export const DialogueNodeSchema = z.object({
  id: z.string().min(1),
  say: z.array(z.string().min(1)).min(1),
  expects: DialogueExpectsSchema,
  writes: z.string().optional(),
  options: z.array(DialogueChipSchema).default([]),
  next: z.union([z.string().min(1), z.record(z.string(), z.string().min(1)), z.null()])
});

export const DialogueGraphSchema = z.object({
  startNodeId: z.string().min(1),
  nodes: z.record(z.string(), DialogueNodeSchema)
});

export type DialogueNode = z.infer<typeof DialogueNodeSchema>;
export type DialogueGraph = z.infer<typeof DialogueGraphSchema>;

export const BwProfileSchema = z.object({
  track: TrackSchema,
  intent: IntentModeSchema.default('mix'),
  suggestions: SuggestionsPrefSchema.default('on'),
  concerns: z.array(z.string()),
  skinOrScalpType: z.string(),
  sensitivity: z.string(),
  constraints: z.object({
    budget: z.string(),
    timeAvailable: z.string()
  }),
  preferences: z.object({
    routineSize: z.string(),
    preference: z.string()
  }),
  flags: z.array(z.string()),
  answers: z.record(z.string(), z.string())
});

export type BwQuizQuestion = z.infer<typeof BwQuizQuestionSchema>;
export type BwProduct = z.infer<typeof BwProductSchema>;
export type BwRule = z.infer<typeof BwRuleSchema>;
export type BwMyth = z.infer<typeof BwMythSchema>;
export type BwProfile = z.infer<typeof BwProfileSchema>;
