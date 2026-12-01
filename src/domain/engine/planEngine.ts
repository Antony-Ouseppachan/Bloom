import type { BrandConfig, PlanRule } from '@/data/schemas';
import type { PlanResult, QuizAnswers } from '@/domain/types';

export interface SafetyGateResult {
  blocked: boolean;
  reasons: string[];
}

export function applySafetyGate(
  brand: BrandConfig,
  goalId: string,
  answers: QuizAnswers
): SafetyGateResult {
  const goal = brand.goals.find((g) => g.id === goalId);
  if (goal?.sensitive) {
    return {
      blocked: true,
      reasons: [
        `“${goal.title}” is a sensitive routine and should be reviewed with a doctor first.`
      ]
    };
  }

  const hitFlags: string[] = [];
  for (const q of brand.quizQuestions) {
    const selected = answers[q.id];
    if (!selected) continue;
    const option = q.options.find((o) => o.value === selected);
    if (option?.isRedFlag) {
      hitFlags.push(option.label);
    }
  }

  return {
    blocked: hitFlags.length > 0,
    reasons: hitFlags
  };
}

export function recommendPlan(
  brand: BrandConfig,
  rules: readonly PlanRule[],
  goalId: string,
  answers: QuizAnswers
): PlanResult {
  const gate = applySafetyGate(brand, goalId, answers);
  if (gate.blocked) {
    return { blocked: true, reasons: gate.reasons };
  }

  const context: Record<string, string> = { goal: goalId, ...answers };
  const matched =
    rules.find((rule) => Object.entries(rule.if).every(([k, v]) => context[k] === v))?.then ??
    rules[rules.length - 1]?.then;

  if (!matched) {
    return {
      blocked: true,
      reasons: ['No protocol rules are configured for this brand yet.']
    };
  }

  const items = matched.add
    .map((pid) => brand.products[pid])
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return {
    blocked: false,
    brandId: brand.id,
    goalId,
    tier: matched.tier,
    items,
    schedule: matched.schedule,
    reasons: matched.reasons,
    whyRule: matched.whyRule,
    timeline: brand.timeline
  };
}
