import {
  BwProfileSchema,
  type BwProduct,
  type BwProfile,
  type BwQuizQuestion,
  type BwRule,
  type Track
} from '@/data/beBodywise/schemas';

export interface ShelfItem {
  id: string;
  name: string;
  step: BwProduct['step'];
  catalogId?: string;
}

export interface BwPlanItem {
  product: BwProduct;
  reason: string;
  schedule: string;
  ownedOnShelf: boolean;
}

export interface BwPlanResult {
  safetyGate: {
    blocked: boolean;
    reasons: string[];
  };
  tier: 'Minimal' | 'Balanced' | 'Complete';
  items: BwPlanItem[];
  cartTotal: number;
  warnings: string[];
  whyRule: string;
  timeline: string;
}

export function buildBwProfile(
  track: Track,
  questions: readonly BwQuizQuestion[],
  answers: Record<string, string>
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

  return BwProfileSchema.parse({
    track,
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
  shelf: readonly ShelfItem[] = []
): BwPlanResult {
  if (profile.flags.length > 0) {
    return {
      safetyGate: { blocked: true, reasons: profile.flags },
      tier: 'Minimal',
      items: [],
      cartTotal: 0,
      warnings: [],
      whyRule: 'Safety check flagged — clinician review comes first.',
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
      tier: 'Minimal',
      items: [],
      cartTotal: 0,
      warnings: [],
      whyRule: 'No matching rule found.',
      timeline: 'Most people judge results at about 12 weeks (3 months).'
    };
  }

  const ownedCatalogIds = new Set(shelf.map((s) => s.catalogId).filter(Boolean));
  const ownedSteps = new Set(shelf.map((s) => s.step));

  const items: BwPlanItem[] = matched.add
    .map((pid) => catalog.find((c) => c.id === pid))
    .filter((p): p is BwProduct => Boolean(p))
    .map((product) => {
      const ownedOnShelf = ownedCatalogIds.has(product.id) || ownedSteps.has(product.step);
      return {
        product,
        reason: matched.reasons[product.id] ?? 'Supports your daily routine.',
        schedule: product.scheduleDefault,
        ownedOnShelf
      };
    });

  const warnings = [...matched.warnings];
  if (profile.sensitivity === 'high' && !warnings.length) {
    warnings.push('Patch-test any new step behind the ear for 24 hours.');
  }

  const cartTotal = items
    .filter((i) => !i.ownedOnShelf)
    .reduce((sum, i) => sum + i.product.price, 0);

  return {
    safetyGate: { blocked: false, reasons: [] },
    tier: matched.tier,
    items,
    cartTotal,
    warnings,
    whyRule: matched.whyRule,
    timeline: 'Most people judge results at about 12 weeks (3 months).'
  };
}

export function adaptBwPlan(latestRating: number | null, consistencyPct: number): string {
  if (latestRating === null) {
    return 'Log your first weekly photo and check-in to unlock adaptive guidance.';
  }
  if (consistencyPct < 60) {
    return 'Consistency is under 60% — simplify to 2 core steps until the daily habit feels automatic.';
  }
  if (latestRating <= 2) {
    return 'Comfort looks low this week — pause any active serum for 5 days and keep only cleanse + barrier/calming care.';
  }
  if (latestRating >= 4) {
    return 'Steady progress! Keep your current cadence through the full 12-week window.';
  }
  return 'Holding steady — stay consistent and re-check next week in the same light.';
}
