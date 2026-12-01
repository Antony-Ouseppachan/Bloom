/**
 * Centralised Bloom brand constants.
 * No hard-coded "Bloom" or tagline strings should live in UI components.
 *
 * Domain-to-UI terminology mapping:
 * - Domain storage `seeds` -> UI currency "Petals"
 * - Domain `plant` -> UI "your bloom"
 * - Domain stages: seed (<7d), sprout (7-13d), bud (14-29d), opening (30-59d), full-bloom (60-90d+)
 */
export const BRAND = {
  name: 'Bloom',
  wordmark: 'bloom',
  tagline: 'Pick a goal. Show up. See the change.',
  footerLockup: 'bloom · a concept for Mosaic Wellness',
  disclaimer: 'Sample protocols, not medical advice.',
  currency: {
    singular: 'Petal',
    plural: 'Petals',
    lowerPlural: 'petals'
  },
  bloomNoun: 'your bloom',
  pausedMessage: 'Your bloom is resting. Welcome back.',
  storageKey: 'bloom-v1',
  legacyStorageKey: 'mosaic-journeys-store'
} as const;
