# ADR 003: Deterministic Rule-Based Engine over Black-Box AI

## Context

Customers abandon wellness routines when they don’t understand why a product was recommended or when to expect results.

## Decision

Implement `recommendPlan()` and `applySafetyGate()` in `src/domain/engine/planEngine.ts` as a **deterministic, data-driven `{ if, then }` rule evaluator** backed by Zod-validated JSON rules.

## Consequences

- Every recommendation includes a data-driven `whyRule` and per-item `reasons` string.
- Safety red flags (e.g., sudden/patchy hair loss, pregnancy, child under 2, sensitive cycle goals) deterministically block cart creation and surface _“Talk to a doctor first.”_
- 100% unit-testable with zero external API calls.
