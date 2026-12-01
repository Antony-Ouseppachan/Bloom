# Architecture — Bloom

## Layered Architecture

```mermaid
flowchart TD
  UI["src/features/* (Lazy-loaded Pages)"] --> Primitives["src/ui/* (Design System Primitives)"]
  UI --> Store["src/store/useJourneyStore.ts (Zustand + Persist)"]
  Store --> Domain["src/domain/* (Pure TS: Engine, Streak, Rewards, Checkup)"]
  Store --> Storage["src/lib/storage/* (localStorage Adapter + idb Photo Store)"]
  Domain --> Data["src/data/* (Zod-validated Brand & Rule JSON)"]
  UI --> ImageLib["src/lib/image/processPhoto.ts (On-device Canvas)"]
```

## Key Architectural Rules

1. **Features never import from other features.** Shared code lives in `ui/`, `domain/`, `store/`, or `lib/`.
2. **`domain/` is framework-free.** Zero imports from React, Zustand, or DOM APIs. All time-sensitive functions accept an injectable `Clock` and operate on local calendar dates (`YYYY-MM-DD`).
3. **Brands are data, not code.** `src/data/schemas.ts` validates every brand and rule JSON file at startup using Zod and exports inferred TypeScript types.

## Storage Model

- **`localStorage` (`bloom-v1`):** Persists `profile`, `plan`, `log`, `seeds` (mapped to **Petals** in UI), `checkups` (metadata + `photoKey` references), `cart`, and `theme` with versioned migration (`STORE_VERSION = 3`, automatically migrating legacy `mosaic-journeys-store`).
- **`IndexedDB` (`mosaic_journeys_photos_v1`):** Stores `{ key, blob, month }` for on-device downscaled JPEG check-up photos. Photos never leave the browser.
- **In-memory Sample Mode:** `loadSampleJourney()` populates `sampleData` in memory without touching `localStorage` or user photos.
