export const EASE_STANDARD = [0.2, 0.8, 0.2, 1] as const;

export const SPRING_BLOOM = {
  type: 'spring',
  stiffness: 260,
  damping: 24
} as const;

export const DURATION = {
  micro: 0.15,
  base: 0.3,
  scene: 0.85
} as const;
