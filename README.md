# Mosaic Journeys

> **Pick a goal. Get a plan. Stay consistent. See the change.**

A concept built for a fellowship application to **Mosaic Wellness** (_Man Matters, Be Bodywise, Little Joys, Root Labs_). Sample protocols, not medical advice; no backend by design.

## The Problem

Wellness customers buy products, but they often can’t tell whether they’re working or stay consistent long enough to find out—so they doubt the product and drop off.

## The Solution

**Mosaic Journeys** shifts the experience from a product shelf to a guided 90-day journey:

1. **Goal-first intake & explainable plan:** Deterministic, rule-based recommendations with per-item reasons, schedules, safety gates (_“Talk to a doctor first”_), and a 3-month expectation.
2. **Kind daily streak garden:** One-tap _“Done today”_ check-in, 1 free rest day per week, and a plant that pauses on missed days rather than resetting.
3. **Consistency rewards:** Seeds earned for showing up (never for buying more) and redeemed for capped, single-use demo codes.
4. **Private on-device check-up:** Monthly photo comparison slider (downscaled on-device via Canvas and stored only in IndexedDB) or a parent check-in for _Little Joys_—paired with an honest progress verdict.

## Tech Stack

- **Build:** Vite + React 19 + TypeScript (`strict`, `noUncheckedIndexedAccess`)
- **Styling:** Tailwind CSS v4 + CSS design-token variables (light & dark mode)
- **Routing:** React Router (`createHashRouter` for zero-config static hosting)
- **State & Storage:** Zustand (`persist` with versioned migrations) + `idb` (IndexedDB)
- **Validation:** Zod schemas (`src/data/schemas.ts`) as the single source of truth
- **Testing & Quality:** Vitest, React Testing Library, Playwright, `@axe-core/playwright`, ESLint, Prettier, Husky, Commitlint

## Run, Test, and Build

```bash
npm install
npm run dev          # Start local dev server
npm run typecheck    # TypeScript strict check
npm run lint         # ESLint (react-hooks + jsx-a11y)
npm run test:coverage # Vitest unit & component tests (90%+ domain coverage)
npm run build        # Production build to dist/
npm run e2e          # Playwright mobile E2E + axe accessibility checks
```

## Architecture Overview

- `src/domain/`: Framework-free pure TypeScript engines (`planEngine`, `streakEngine`, `rewardsEngine`, `progressEngine`).
- `src/data/`: Validated JSON configs for brands, rules, and rewards. Adding a brand requires only JSON data.
- `src/store/`: Zustand store with versioned persistence (`localStorage`) and non-persisted in-memory sample mode.
- `src/features/`: Lazy-loaded route pages (`home`, `brands`, `quiz`, `plan`, `journey`, `checkup`, `rewards`, `cart`).
- `src/ui/`: Accessible design-system primitives.

See [`docs/architecture.md`](docs/architecture.md) and [`docs/adr/`](docs/adr/) for details.

## Limitations

- **Sample protocols only:** Not medical advice; all plans are labelled _“Draft protocol: to be validated by Mosaic doctors.”_
- **No backend by design:** All state stays in `localStorage` and `IndexedDB`; no PII (names, phones, emails, addresses) is collected.
