# Bloom

> **Pick a goal. Show up. See the change.**

A post-purchase routine, consistency, and progress companion built for **Mosaic Wellness** (**Be Bodywise**, **Man Matters**, **Little Joys**, and **Root Labs**). All data and on-device AI run locally in the browser—no backend or external uploads by design.

---

## Why Bloom?

Customers often discover wellness products through social media, like how they feel, and then drop off after purchase because they are left to figure out **which products suit their concern, in what order, and how often**—or lose motivation before visible results appear.

Bloom connects purchase to daily execution and visible outcomes:

- **3D Bloom Cube Home:** Interactive 3D cube unifying **Be Bodywise**, **Man Matters**, **Little Joys**, **Root Labs**, **Your bloom** (per-brand streaks, avatar, and Petals), and **How Bloom works**.
- **Concern-First Quiz & Curated Kit:** Short intake quiz with safety gates (_"Talk to a doctor first"_) and explainable AM/PM/Wash-day recommendations.
- **Owned-Product Verification & Shelf:** Verify existing Mosaic packs via serial codes (e.g., `BW-101`, `MM-101`, `LJ-101`, `RL-101`, or `ALL`), add physical products, and log doctor/pediatrician prescriptions so nothing goes unused.
- **Today Checklist & Kind Streaks:** One-tap daily routine steps per brand, rest-day protection, and real per-brand streak tracking.
- **Petals & Rewards Store:** Earn **Petals** from daily consistency and redeem them in the navbar **Store** for coupons, vouchers, and milestone perks.
- **In-App Specialist Live Chat:** Floating specialist chat across every brand with quick prompts, photo upload, and a human-representative handoff flow.
- **On-Device Face Verification & Visual Progress:**
  - **Be Bodywise, Man Matters & Root Labs:** Optional 3-angle on-device face enrolment (`@mediapipe/tasks-vision`), auto-capture camera coach (with retry recovery), same-person check-in verification, automatic 7-day Weekly vs. Progress classification, **Week 0 vs. Latest** comparison slider, zoomable timeline lightbox, and **Play journey** montage.
  - **Little Joys (Child Brand):** Parent-guided milestone check-ins and pediatrician-note support with **no biometric face scanning**.

---

## Tech Stack

- **Frontend:** React 19, TypeScript (`strict`, `noUncheckedIndexedAccess`), Vite
- **Styling & Motion:** Tailwind CSS v4, CSS design tokens (light & dark mode), `motion`, `lucide-react`, `@fontsource/plus-jakarta-sans`
- **Routing:** React Router v7 (`createHashRouter` for zero-config static hosting)
- **State & Storage:** Zustand (`persist` to `localStorage`) + `idb` (IndexedDB for photos & face embeddings)
- **On-Device Vision:** `@mediapipe/tasks-vision` (face landmarks & embeddings run locally in-browser)
- **Validation:** Zod (`src/data/schemas.ts`)
- **Testing & Quality:** Vitest, React Testing Library, Playwright, `@axe-core/playwright`, ESLint (`react-hooks`, `jsx-a11y`), Prettier

---

## Quick Start

```bash
npm install
npm run dev            # Start local dev server
```

### Scripts

| Command                 | Description                                                      |
| ----------------------- | ---------------------------------------------------------------- |
| `npm run dev`           | Start Vite development server                                    |
| `npm run typecheck`     | Run TypeScript strict type-checking (`tsc --noEmit`)             |
| `npm run lint`          | Run ESLint across the codebase                                   |
| `npm test`              | Run Vitest unit & component tests                                |
| `npm run test:coverage` | Run Vitest with coverage report                                  |
| `npm run build`         | Type-check and build production bundle to `dist/`                |
| `npm run e2e`           | Run Playwright E2E + `@axe-core/playwright` accessibility checks |
| `npm run format:check`  | Verify Prettier formatting                                       |

---

## Project Structure

```text
src/
├── app/            # Router, root Layout (navbar, Store, Switch cube overlay), App tests
├── brand/          # Centralised Bloom branding constants & Logo
├── data/           # Validated brand configs, product media, cube faces, rewards & rules
├── domain/         # Framework-free engines (streak, rewards, progress, face matching, specialist)
├── features/
│   ├── beBodywise/ # Be Bodywise onboarding, specialist chat, montage & progress
│   ├── brandJourney/# Shared Man Matters, Little Joys & Root Labs journeys
│   ├── checkup/    # Face enrolment, CaptureCoach, UploadCheck & aligned comparison
│   ├── cube/       # 3D BloomCube & CubeHomePage
│   ├── rewards/    # PetalsStoreModal & RewardsPage
│   └── ...         # Quiz, plan, shelf, cart, loaders, how-it-works
├── lib/            # Image processing, IndexedDB photoStore & localStorage adapter
├── store/          # Zustand stores (useBeBodywiseStore, useBrandStore, usePetalsStore, etc.)
└── ui/             # Accessible design-system primitives (Button, Card, Chip, Notice, Toast)
```

---

## Privacy & Limitations

- **100% Client-Side & Private:** All routine logs, photos, and face embeddings stay in your browser (`localStorage` + `IndexedDB`) with zero external API calls. Users can delete all face/photo data or reset a brand profile anytime.
- **Sample Protocols Only:** Content is for demonstration and habit-building, not medical advice. Plans are labelled _"Draft protocol: to be validated by Mosaic doctors."_
