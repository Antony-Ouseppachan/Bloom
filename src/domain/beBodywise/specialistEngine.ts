import {
  BwProfileSchema,
  type BwProduct,
  type BwProfile,
  type BwQuizQuestion,
  type BwRule,
  type IntentMode,
  type ShelfLevel,
  type ShelfUsage,
  type SuggestionsPref,
  type Track
} from '@/data/beBodywise/schemas';

export interface ShelfItem {
  id: string;
  name: string;
  step: BwProduct['step'];
  catalogId?: string;
  usage?: ShelfUsage;
  level?: ShelfLevel;
  sizeMl?: number;
  openedOn?: string;
}

export interface BwPlanItem {
  product: BwProduct;
  reason: string;
  schedule: string;
  ownedOnShelf: boolean;
  optional?: boolean;
}

export interface BwPlanResult {
  safetyGate: {
    blocked: boolean;
    reasons: string[];
  };
  intent: IntentMode;
  tier: 'Minimal' | 'Balanced' | 'Complete';
  items: BwPlanItem[];
  ownedItems: BwPlanItem[];
  suggestedItems: BwPlanItem[];
  noNewProductsNeeded: boolean;
  cartTotal: number;
  warnings: string[];
  whyRule: string;
  timeline: string;
}

export interface BwPlanDiff {
  addedNames: string[];
  removedNames: string[];
  cartDelta: number;
}

function usageToWhen(usage?: ShelfUsage): BwProduct['when'] {
  if (usage === 'am') return 'AM';
  if (usage === 'pm') return 'PM';
  if (usage === 'sometimes') return 'Wash day';
  return 'AM & PM';
}

function usageToSchedule(usage?: ShelfUsage): string {
  if (usage === 'am') return 'AM daily';
  if (usage === 'pm') return 'PM daily';
  if (usage === 'sometimes') return '2–3x weekly';
  return 'AM + PM daily';
}

function shelfItemToPlanItem(shelfItem: ShelfItem, track: Track): BwPlanItem {
  const when = usageToWhen(shelfItem.usage);
  return {
    product: {
      id: shelfItem.catalogId ?? shelfItem.id,
      track,
      step: shelfItem.step,
      name: shelfItem.name,
      price: 0,
      priceLabel: 'Owned',
      scheduleDefault: usageToSchedule(shelfItem.usage),
      when
    },
    reason: 'You have this — built right into your routine.',
    schedule: usageToSchedule(shelfItem.usage),
    ownedOnShelf: true
  };
}

function detectShelfWarnings(shelf: readonly ShelfItem[], track: Track): string[] {
  const warnings: string[] = [];
  const steps = shelf.map((s) => s.step);
  const stepCounts = steps.reduce<Record<string, number>>((acc, s) => {
    acc[s] = (acc[s] ?? 0) + 1;
    return acc;
  }, {});

  for (const [step, count] of Object.entries(stepCounts)) {
    if (count >= 2) {
      warnings.push(
        `You have ${count} "${step}" products — alternate or pick one so you don’t over-stack.`
      );
    }
  }

  if (track === 'skin' && steps.includes('treat') && !steps.includes('protect')) {
    warnings.push(
      'You listed a treatment/active step without a sunscreen — add daily SPF protection in the morning.'
    );
  }

  return warnings;
}

export function buildBwProfile(
  track: Track,
  questions: readonly BwQuizQuestion[],
  answers: Record<string, string>,
  intent: IntentMode = (answers.intent as IntentMode | undefined) ?? 'mix',
  suggestions: SuggestionsPref = 'on'
): BwProfile {
  const flags: string[] = [];
  for (const q of questions) {
    const val = answers[q.id];
    if (!val) continue;
    const opt = q.options.find((o) => o.value === val);
    if (opt?.isRedFlag) {
      flags.push(opt.flagLabel ?? opt.label);
    }
  }

  const validIntent: IntentMode =
    intent === 'plan' || intent === 'have' || intent === 'track' || intent === 'mix'
      ? intent
      : 'mix';

  return BwProfileSchema.parse({
    track,
    intent: validIntent,
    suggestions,
    concerns: answers.concern ? [answers.concern] : [],
    skinOrScalpType: answers.skinType ?? answers.scalpFeel ?? 'balanced',
    sensitivity: answers.sensitivity ?? 'moderate',
    constraints: {
      budget: answers.budget ?? 'balanced',
      timeAvailable: answers.timeAvailable ?? '5m'
    },
    preferences: {
      routineSize: answers.routineSize ?? '2-3',
      preference: answers.preference ?? 'minimal'
    },
    flags,
    answers
  });
}

export function recommendBwPlan(
  profile: BwProfile,
  catalog: readonly BwProduct[],
  rules: readonly BwRule[],
  shelf: readonly ShelfItem[] = [],
  intentOverride?: IntentMode
): BwPlanResult {
  const intent: IntentMode = intentOverride ?? profile.intent ?? 'mix';

  if (profile.flags.length > 0) {
    return {
      safetyGate: { blocked: true, reasons: profile.flags },
      intent,
      tier: 'Minimal',
      items: [],
      ownedItems: [],
      suggestedItems: [],
      noNewProductsNeeded: true,
      cartTotal: 0,
      warnings: [],
      whyRule: 'Safety check flagged — clinician review comes first.',
      timeline: 'Most people judge results at about 12 weeks (3 months).'
    };
  }

  const shelfWarnings = detectShelfWarnings(shelf, profile.track);

  // Intent "track": user's own items arranged by time-of-day, or generic steps if shelf is empty. Zero cart, zero suggestions.
  if (intent === 'track') {
    const ownedItems: BwPlanItem[] =
      shelf.length > 0
        ? shelf.map((s) => shelfItemToPlanItem(s, profile.track))
        : (profile.track === 'skin'
            ? [
                {
                  id: 'generic-cleanse',
                  name: 'Gentle Cleanser (your choice)',
                  step: 'cleanse' as const,
                  usage: 'both' as const
                },
                {
                  id: 'generic-moisturise',
                  name: 'Daily Moisturiser (your choice)',
                  step: 'nourish' as const,
                  usage: 'both' as const
                },
                {
                  id: 'generic-spf',
                  name: 'Morning Sunscreen (your choice)',
                  step: 'protect' as const,
                  usage: 'am' as const
                }
              ]
            : [
                {
                  id: 'generic-wash',
                  name: 'Scalp Wash (your choice)',
                  step: 'cleanse' as const,
                  usage: 'sometimes' as const
                },
                {
                  id: 'generic-serum',
                  name: 'Evening Scalp Step (your choice)',
                  step: 'treat' as const,
                  usage: 'pm' as const
                }
              ]
          ).map((g) => shelfItemToPlanItem(g, profile.track));

    return {
      safetyGate: { blocked: false, reasons: [] },
      intent: 'track',
      tier: 'Minimal',
      items: ownedItems,
      ownedItems,
      suggestedItems: [],
      noNewProductsNeeded: true,
      cartTotal: 0,
      warnings: shelfWarnings,
      whyRule: 'Tracking-only mode — no product pitches, just your routine and consistency streak.',
      timeline: 'Most people judge results at about 12 weeks (3 months).'
    };
  }

  const trackRules = rules.filter((r) => r.track === profile.track);
  const context: Record<string, string> = { ...profile.answers };
  const matched =
    trackRules.find((r) => Object.entries(r.if).every(([k, v]) => context[k] === v))?.then ??
    trackRules[trackRules.length - 1]?.then;

  if (!matched) {
    return {
      safetyGate: { blocked: true, reasons: ['No rules configured for this track.'] },
      intent,
      tier: 'Minimal',
      items: [],
      ownedItems: [],
      suggestedItems: [],
      noNewProductsNeeded: true,
      cartTotal: 0,
      warnings: [],
      whyRule: 'No matching rule found.',
      timeline: 'Most people judge results at about 12 weeks (3 months).'
    };
  }

  const ownedCatalogIds = new Set(shelf.map((s) => s.catalogId).filter(Boolean));
  const ownedSteps = new Set(shelf.map((s) => s.step));

  const ruleProducts = matched.add
    .map((pid) => catalog.find((c) => c.id === pid))
    .filter((p): p is BwProduct => Boolean(p));

  // Build owned items first from shelf, plus matched rule products marked ownedOnShelf
  const matchedItems: BwPlanItem[] = ruleProducts.map((product) => {
    const ownedOnShelf = ownedCatalogIds.has(product.id) || ownedSteps.has(product.step);
    return {
      product,
      reason: ownedOnShelf
        ? 'You have this — already covered on your shelf.'
        : (matched.reasons[product.id] ?? 'Supports your daily routine.'),
      schedule: product.scheduleDefault,
      ownedOnShelf,
      optional: !ownedOnShelf && (intent === 'have' || intent === 'mix')
    };
  });

  // Include any custom shelf items whose step isn't already represented
  const coveredIds = new Set(matchedItems.map((i) => i.product.id));
  const extraOwned: BwPlanItem[] = shelf
    .filter((s) => !s.catalogId || !coveredIds.has(s.catalogId))
    .filter((s) => !matchedItems.some((m) => m.ownedOnShelf && m.product.step === s.step))
    .map((s) => shelfItemToPlanItem(s, profile.track));

  const allItems = [...extraOwned, ...matchedItems];
  const ownedItems = allItems.filter((i) => i.ownedOnShelf);
  let suggestedItems = allItems.filter((i) => !i.ownedOnShelf);

  // In "mix" mode, cap at 1 optional suggestion per gap category
  if (intent === 'mix') {
    const seenSteps = new Set<string>();
    suggestedItems = suggestedItems.filter((i) => {
      if (seenSteps.has(i.product.step)) return false;
      seenSteps.add(i.product.step);
      return true;
    });
  }

  // Respect minimal preference cap (max 3 steps) when adding suggestions
  if (profile.preferences.preference === 'minimal' && ownedItems.length >= 3) {
    suggestedItems = [];
  }

  const finalItems = [...ownedItems, ...suggestedItems];
  const noNewProductsNeeded = suggestedItems.length === 0;

  const warnings = Array.from(new Set([...matched.warnings, ...shelfWarnings]));
  if (profile.sensitivity === 'high' && warnings.length === 0) {
    warnings.push('Patch-test any new step behind the ear for 24 hours.');
  }

  const cartTotal = suggestedItems.reduce((sum, i) => sum + i.product.price, 0);

  return {
    safetyGate: { blocked: false, reasons: [] },
    intent,
    tier: matched.tier,
    items: finalItems,
    ownedItems,
    suggestedItems,
    noNewProductsNeeded,
    cartTotal,
    warnings,
    whyRule: noNewProductsNeeded
      ? 'That’s a great base. You may not need anything new.'
      : matched.whyRule,
    timeline: 'Most people judge results at about 12 weeks (3 months).'
  };
}

export function computePlanDiff(prev: BwPlanResult | null, next: BwPlanResult): BwPlanDiff {
  if (!prev) {
    return {
      addedNames: next.items.map((i) => i.product.name),
      removedNames: [],
      cartDelta: next.cartTotal
    };
  }
  const prevNames = new Set(prev.items.map((i) => i.product.name));
  const nextNames = new Set(next.items.map((i) => i.product.name));
  return {
    addedNames: next.items.filter((i) => !prevNames.has(i.product.name)).map((i) => i.product.name),
    removedNames: prev.items
      .filter((i) => !nextNames.has(i.product.name))
      .map((i) => i.product.name),
    cartDelta: next.cartTotal - prev.cartTotal
  };
}

export function adaptBwPlan(
  latestRating: number | null,
  consistencyPct: number,
  intent: IntentMode = 'mix'
): string {
  if (latestRating === null) {
    return 'Log your first weekly photo and check-in to unlock adaptive guidance.';
  }
  if (consistencyPct < 60) {
    return 'Consistency is under 60% — simplify to 2 core steps until the daily habit feels automatic.';
  }
  if (latestRating <= 2) {
    return 'Comfort looks low this week — pause any active serum for 5 days and keep only cleanse + barrier/calming care.';
  }
  if (intent === 'track' || intent === 'have') {
    return 'Great consistency with what you already own — stay steady with daily SPF and gentle pacing.';
  }
  if (latestRating >= 4) {
    return 'Steady progress! Keep your current cadence through the full 12-week window.';
  }
  return 'Holding steady — stay consistent and re-check next week in the same light.';
}
