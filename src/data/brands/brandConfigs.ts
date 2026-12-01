export type JourneyBrandId = 'man-matters' | 'little-joys' | 'root-labs';

export interface BrandTrackOption {
  id: string;
  chip: string;
  title: string;
  description: string;
  cta: string;
}

export interface BrandQuizOption {
  value: string;
  label: string;
  isRedFlag?: boolean;
  flagLabel?: string;
}

export interface BrandQuizQuestion {
  id: string;
  track: string; // track id or 'both'
  prompt: string;
  helper?: string;
  placeholder?: string;
  type: 'choice' | 'safety' | 'text';
  options: BrandQuizOption[];
}

export interface BrandProduct {
  id: string;
  track: string;
  step: 'cleanse' | 'treat' | 'protect' | 'nourish';
  name: string;
  price: number;
  priceLabel: string;
  scheduleDefault: string;
  when: 'AM' | 'PM' | 'AM & PM' | 'Wash day';
  imageUrl?: string;
}

export interface BrandMyth {
  id: string;
  track: string;
  statement: string;
  isFact: boolean;
  explanation: string;
}

export interface BrandJourneyConfig {
  id: JourneyBrandId;
  name: string;
  basePath: string;
  specialistName: string;
  specialistInitials: string;
  serialPrefix: string;
  defaultGender: 'male' | 'female' | 'non-binary';
  tracks: [BrandTrackOption, BrandTrackOption];
  questions: BrandQuizQuestion[];
  catalog: BrandProduct[];
  myths: BrandMyth[];
}

export const BRAND_JOURNEY_CONFIGS: Record<JourneyBrandId, BrandJourneyConfig> = {
  'man-matters': {
    id: 'man-matters',
    name: 'Man Matters',
    basePath: '/man-matters',
    specialistName: 'Man Matters Specialist',
    specialistInitials: 'MM',
    serialPrefix: 'MM',
    defaultGender: 'male',
    tracks: [
      {
        id: 'hair-scalp',
        chip: 'Hair',
        title: 'Hair fall & crown care',
        description: 'Receding hairline, crown thinning, or dandruff control.',
        cta: 'Start Hair quiz'
      },
      {
        id: 'beard-skin',
        chip: 'Beard & Skin',
        title: 'Beard growth & clear skin',
        description: 'Patchy beard, oil control, or post-shave irritation.',
        cta: 'Start Beard & Skin quiz'
      }
    ],
    questions: [
      {
        id: 'concern',
        track: 'hair-scalp',
        prompt: 'What is your main hair goal right now?',
        type: 'choice',
        options: [
          { value: 'hair-fall', label: 'Slow down daily shedding' },
          { value: 'thinning', label: 'Support crown & temple density' },
          { value: 'dandruff', label: 'Clear stubborn flakes & itch' }
        ]
      },
      {
        id: 'onset',
        track: 'hair-scalp',
        prompt: 'How did the change begin?',
        type: 'choice',
        options: [
          { value: 'gradual', label: 'Gradually over months' },
          {
            value: 'sudden-patchy',
            label: 'Sudden coin-sized patches',
            isRedFlag: true,
            flagLabel: 'Sudden or patchy hair loss needs a doctor check'
          }
        ]
      },
      {
        id: 'scalpFeel',
        track: 'hair-scalp',
        prompt: 'How does your scalp feel 2 days after washing?',
        type: 'choice',
        options: [
          { value: 'balanced', label: 'Comfortable' },
          { value: 'oily', label: 'Oily or sweaty' },
          { value: 'flaky', label: 'Flaky or itchy' }
        ]
      },
      {
        id: 'concern',
        track: 'beard-skin',
        prompt: 'What is your main beard or skin goal?',
        type: 'choice',
        options: [
          { value: 'patchy-beard', label: 'Fill patchy beard areas' },
          { value: 'oil-acne', label: 'Control oil & breakouts' },
          { value: 'dull-tired', label: 'Brighten tired skin & under-eyes' }
        ]
      },
      {
        id: 'skinType',
        track: 'beard-skin',
        prompt: 'How does your face feel by afternoon?',
        type: 'choice',
        options: [
          { value: 'oily', label: 'Shiny or greasy' },
          { value: 'balanced', label: 'Balanced' },
          { value: 'dry', label: 'Dry or tight after shaving' }
        ]
      },
      {
        id: 'sensitivity',
        track: 'beard-skin',
        prompt: 'Does your skin react to new actives or fragrances?',
        type: 'choice',
        options: [
          { value: 'low', label: 'Rarely' },
          { value: 'moderate', label: 'Sometimes' },
          { value: 'high', label: 'Easily — gets red quickly' }
        ]
      },
      {
        id: 'preference',
        track: 'both',
        prompt: 'What routine pace can you stick to?',
        type: 'choice',
        options: [
          { value: 'minimal', label: 'Minimal (2–3 quick steps)' },
          { value: 'complete', label: 'Complete (full AM + PM kit)' }
        ]
      },
      {
        id: 'safetyMedical',
        track: 'both',
        prompt: 'Mandatory safety check — do any of these apply?',
        helper: 'We never guess when clinical advice is needed.',
        type: 'safety',
        options: [
          { value: 'none', label: 'None of these apply' },
          {
            value: 'prescription',
            label: 'Currently on prescription hair or skin medication',
            isRedFlag: true,
            flagLabel: 'Currently on prescription medication'
          },
          {
            value: 'chest-bp',
            label: 'History of low blood pressure or chest symptoms',
            isRedFlag: true,
            flagLabel: 'Cardiovascular / BP check required'
          },
          {
            value: 'allergy',
            label: 'Known severe allergy to topical products',
            isRedFlag: true,
            flagLabel: 'Known severe product allergy'
          }
        ]
      },
      {
        id: 'additionalInfo',
        track: 'both',
        prompt: 'Anything else about your issues or situation?',
        helper: 'Optional — share triggers, past products, or anything for your specialist.',
        placeholder: 'E.g. helmet sweat daily, stress at work, or sensitivity after shaving...',
        type: 'text',
        options: []
      }
    ],
    catalog: [
      {
        id: 'mm-biotin-wash',
        track: 'hair-scalp',
        step: 'cleanse',
        name: 'Man Matters Anti-Dandruff Shampoo',
        price: 349,
        priceLabel: '₹349',
        scheduleDefault: '3x weekly wash',
        when: 'Wash day',
        imageUrl: '/products/mm-shampoo.jpg'
      },
      {
        id: 'mm-redensyl-tonic',
        track: 'hair-scalp',
        step: 'treat',
        name: 'Man Matters Advanced Hair Serum',
        price: 699,
        priceLabel: '₹699',
        scheduleDefault: 'PM daily (1 ml)',
        when: 'PM',
        imageUrl: '/products/mm-serum.png'
      },
      {
        id: 'mm-biotin-gummies',
        track: 'hair-scalp',
        step: 'nourish',
        name: 'Man Matters Biotin Hair Gummies',
        price: 499,
        priceLabel: '₹499',
        scheduleDefault: '1 gummy after breakfast',
        when: 'AM',
        imageUrl: '/products/mm-gummies.jpg'
      },
      {
        id: 'mm-salicylic-wash',
        track: 'beard-skin',
        step: 'cleanse',
        name: 'Man Matters 2% Salicylic Acid Face Wash',
        price: 299,
        priceLabel: '₹299',
        scheduleDefault: 'AM + PM daily',
        when: 'AM & PM',
        imageUrl: '/products/mm-face-wash.png'
      },
      {
        id: 'mm-beard-serum',
        track: 'beard-skin',
        step: 'treat',
        name: 'Man Matters BeardMax Growth Serum',
        price: 549,
        priceLabel: '₹549',
        scheduleDefault: 'PM daily along jawline',
        when: 'PM',
        imageUrl: '/products/mm-beard.jpg'
      },
      {
        id: 'mm-matte-spf',
        track: 'beard-skin',
        step: 'protect',
        name: 'Man Matters Matte Sunscreen SPF 50+',
        price: 399,
        priceLabel: '₹399',
        scheduleDefault: 'AM daily',
        when: 'AM',
        imageUrl: '/products/mm-spf.jpg'
      }
    ],
    myths: [
      {
        id: 'mm-myth-1',
        track: 'hair-scalp',
        statement: 'Wearing a cap or helmet every day directly causes permanent baldness.',
        isFact: false,
        explanation:
          'Caps do not choke follicles; however, trapped sweat can irritate the scalp if you skip regular gentle washes.'
      },
      {
        id: 'mm-myth-2',
        track: 'hair-scalp',
        statement:
          'Consistent scalp routines usually take 12+ weeks to show visible density shifts.',
        isFact: true,
        explanation: 'Hair follicles cycle slowly, so weekly photos help track subtle gains.'
      },
      {
        id: 'mm-myth-3',
        track: 'beard-skin',
        statement: 'Shaving every day makes beard hair grow back thicker and darker.',
        isFact: false,
        explanation:
          'Shaving blunts the tip so stubble feels coarser, but it does not alter follicle thickness.'
      },
      {
        id: 'mm-myth-4',
        track: 'beard-skin',
        statement: 'Oily skin still needs a lightweight non-comedogenic moisturiser or matte SPF.',
        isFact: true,
        explanation: 'Stripping oil without hydration triggers rebound sebum production.'
      },
      {
        id: 'mm-myth-5',
        track: 'hair-scalp',
        statement: 'Hot water showers every morning help stimulate healthier hair roots.',
        isFact: false,
        explanation: 'Very hot water strips protective scalp lipids; lukewarm water is gentler.'
      }
    ]
  },

  'little-joys': {
    id: 'little-joys',
    name: 'Little Joys',
    basePath: '/little-joys',
    specialistName: 'Little Joys Specialist',
    specialistInitials: 'LJ',
    serialPrefix: 'LJ',
    defaultGender: 'female',
    tracks: [
      {
        id: 'immunity-gut',
        chip: 'Immunity & Gut',
        title: 'Immunity & daily nutrition',
        description: 'Picky eating, gut comfort, and steady everyday nourishment.',
        cta: 'Start Nutrition quiz'
      },
      {
        id: 'focus-sleep',
        chip: 'Focus & Sleep',
        title: 'Calm evenings & focus',
        description: 'Screen fatigue, bedtime wind-down, and daytime energy.',
        cta: 'Start Focus & Sleep quiz'
      }
    ],
    questions: [
      {
        id: 'concern',
        track: 'immunity-gut',
        prompt: 'What is your top daily nutrition focus?',
        type: 'choice',
        options: [
          { value: 'picky-eater', label: 'Filling gaps for a picky eater' },
          { value: 'gut-comfort', label: 'Gentle digestion & tummy comfort' },
          { value: 'immunity', label: 'Seasonal immunity support' }
        ]
      },
      {
        id: 'mealHabit',
        track: 'immunity-gut',
        prompt: 'How do daily meals usually go?',
        type: 'choice',
        options: [
          { value: 'balanced', label: 'Mostly balanced home meals' },
          { value: 'selective', label: 'Skips veggies or fruits often' },
          { value: 'irregular', label: 'Busy schedule, irregular snacks' }
        ]
      },
      {
        id: 'format',
        track: 'immunity-gut',
        prompt: 'Which format is easiest to stick to?',
        type: 'choice',
        options: [
          { value: 'gummies', label: 'Chewable gummies' },
          { value: 'mix', label: 'Smoothie or milk mix' }
        ]
      },
      {
        id: 'concern',
        track: 'focus-sleep',
        prompt: 'What would help most right now?',
        type: 'choice',
        options: [
          { value: 'bedtime', label: 'Calmer bedtime wind-down' },
          { value: 'focus', label: 'Steady study & daytime focus' },
          { value: 'eye-strain', label: 'Screen-time eye & energy support' }
        ]
      },
      {
        id: 'sleepTiming',
        track: 'focus-sleep',
        prompt: 'How have evenings felt lately?',
        type: 'choice',
        options: [
          { value: 'smooth', label: 'Mostly settled' },
          { value: 'restless', label: 'Takes a while to wind down' },
          { value: 'late', label: 'Late screens or irregular sleep' }
        ]
      },
      {
        id: 'format',
        track: 'focus-sleep',
        prompt: 'Preferred daily format?',
        type: 'choice',
        options: [
          { value: 'gummies', label: 'Chewable gummies' },
          { value: 'mix', label: 'Warm evening drink mix' }
        ]
      },
      {
        id: 'preference',
        track: 'both',
        prompt: 'Routine preference?',
        type: 'choice',
        options: [
          { value: 'minimal', label: 'Minimal (1–2 easy steps)' },
          { value: 'complete', label: 'Complete (morning + evening support)' }
        ]
      },
      {
        id: 'safetyMedical',
        track: 'both',
        prompt: 'Mandatory safety check — do any of these apply?',
        helper: 'Always check with a pediatrician or clinician when medical care applies.',
        type: 'safety',
        options: [
          { value: 'none', label: 'None of these apply' },
          {
            value: 'allergy',
            label: 'Severe food, nut, or dairy allergy',
            isRedFlag: true,
            flagLabel: 'Severe food or ingredient allergy'
          },
          {
            value: 'prescription',
            label: 'Currently on prescribed medical supplements or treatment',
            isRedFlag: true,
            flagLabel: 'On prescribed medical treatment'
          }
        ]
      },
      {
        id: 'additionalInfo',
        track: 'both',
        prompt: 'Anything else about your routine or preferences?',
        helper: 'Optional — share tastes, picky habits, or goals.',
        placeholder: 'E.g. prefers berry flavour, avoids added sugar, or busy school mornings...',
        type: 'text',
        options: []
      }
    ],
    catalog: [
      {
        id: 'lj-multi-gummies',
        track: 'immunity-gut',
        step: 'nourish',
        name: 'Little Joys Multivitamin Gummies',
        price: 449,
        priceLabel: '₹449',
        scheduleDefault: 'AM after breakfast',
        when: 'AM',
        imageUrl: '/products/lj-multi.png'
      },
      {
        id: 'lj-gut-fiber',
        track: 'immunity-gut',
        step: 'treat',
        name: 'Little Joys Nutrimix Nutrition Powder',
        price: 399,
        priceLabel: '₹399',
        scheduleDefault: 'Stirred into afternoon milk/water',
        when: 'AM',
        imageUrl: '/products/lj-nutrimix.jpg'
      },
      {
        id: 'lj-calm-gummies',
        track: 'focus-sleep',
        step: 'treat',
        name: 'Little Joys Calcium + Vitamin D3 Gummies',
        price: 479,
        priceLabel: '₹479',
        scheduleDefault: '30 min before bedtime',
        when: 'PM',
        imageUrl: '/products/lj-calcium.png'
      },
      {
        id: 'lj-dha-mix',
        track: 'focus-sleep',
        step: 'nourish',
        name: 'Little Joys Brain & DHA Gummies',
        price: 549,
        priceLabel: '₹549',
        scheduleDefault: 'AM with breakfast',
        when: 'AM',
        imageUrl: '/products/lj-brain.png'
      }
    ],
    myths: [
      {
        id: 'lj-myth-1',
        track: 'immunity-gut',
        statement:
          'Vitamin gummies work best when paired with real balanced meals, not as replacements.',
        isFact: true,
        explanation: 'Supplements fill small gaps alongside whole foods, fiber, and hydration.'
      },
      {
        id: 'lj-myth-2',
        track: 'immunity-gut',
        statement: 'More sugar in kids’ snacks always boosts sustained daytime focus.',
        isFact: false,
        explanation:
          'High-sugar spikes often lead to quick energy crashes; protein + fiber keep energy steady.'
      },
      {
        id: 'lj-myth-3',
        track: 'focus-sleep',
        statement: 'Dimming screens 45 minutes before bed helps natural sleep cues.',
        isFact: true,
        explanation: 'Reducing bright blue light makes evening wind-down much smoother.'
      },
      {
        id: 'lj-myth-4',
        track: 'immunity-gut',
        statement: 'Gut health has no connection to seasonal immunity.',
        isFact: false,
        explanation: 'A large portion of immune cells interact directly with the gut microbiome.'
      },
      {
        id: 'lj-myth-5',
        track: 'focus-sleep',
        statement:
          'Consistent wake-up and bedtime windows matter more than occasional catch-up naps.',
        isFact: true,
        explanation: 'Steady sleep rhythms support mood, focus, and recovery.'
      }
    ]
  },

  'root-labs': {
    id: 'root-labs',
    name: 'Root Labs',
    basePath: '/root-labs',
    specialistName: 'Root Labs Specialist',
    specialistInitials: 'RL',
    serialPrefix: 'RL',
    defaultGender: 'non-binary',
    tracks: [
      {
        id: 'stress-sleep',
        chip: 'Stress & Sleep',
        title: 'Stress & deep recovery',
        description: 'Adaptogenic calm, cortisol balance, and restful sleep.',
        cta: 'Start Recovery quiz'
      },
      {
        id: 'daily-vitality',
        chip: 'Vitality',
        title: 'Daily energy & stamina',
        description: 'Natural vitality, midday focus, and workout recovery.',
        cta: 'Start Vitality quiz'
      }
    ],
    questions: [
      {
        id: 'concern',
        track: 'stress-sleep',
        prompt: 'What is your primary recovery goal?',
        type: 'choice',
        options: [
          { value: 'stress', label: 'Calm daily stress & tension' },
          { value: 'deep-sleep', label: 'Fall asleep faster & wake rested' },
          { value: 'burnout', label: 'Rebuild steady mental stamina' }
        ]
      },
      {
        id: 'sleepHours',
        track: 'stress-sleep',
        prompt: 'How many hours of sleep do you usually get?',
        type: 'choice',
        options: [
          { value: 'under-6', label: 'Under 6 hours' },
          { value: '6-7', label: '6 to 7 hours' },
          { value: '7-plus', label: '7+ hours, but still groggy' }
        ]
      },
      {
        id: 'caffeine',
        track: 'stress-sleep',
        prompt: 'When is your last cup of coffee or tea?',
        type: 'choice',
        options: [
          { value: 'morning', label: 'Before noon' },
          { value: 'afternoon', label: 'After 3 PM' },
          { value: 'none', label: 'Rarely drink caffeine' }
        ]
      },
      {
        id: 'concern',
        track: 'daily-vitality',
        prompt: 'What energy dip do you notice most?',
        type: 'choice',
        options: [
          { value: 'afternoon-slump', label: 'Afternoon energy crash' },
          { value: 'workout-recovery', label: 'Slow workout recovery' },
          { value: 'morning-fatigue', label: 'Sluggish mornings' }
        ]
      },
      {
        id: 'activity',
        track: 'daily-vitality',
        prompt: 'How active is your typical week?',
        type: 'choice',
        options: [
          { value: 'desk', label: 'Mostly desk-bound' },
          { value: 'moderate', label: '2–3 workouts or walks' },
          { value: 'high', label: '4+ intense sessions' }
        ]
      },
      {
        id: 'hydration',
        track: 'daily-vitality',
        prompt: 'How steady are your hydration and meals?',
        type: 'choice',
        options: [
          { value: 'steady', label: 'Consistent' },
          { value: 'skipped', label: 'Often skip meals or water' }
        ]
      },
      {
        id: 'preference',
        track: 'both',
        prompt: 'What routine fits your day?',
        type: 'choice',
        options: [
          { value: 'minimal', label: 'Minimal (1–2 daily anchors)' },
          { value: 'complete', label: 'Complete (AM + PM adaptogen stack)' }
        ]
      },
      {
        id: 'safetyMedical',
        track: 'both',
        prompt: 'Mandatory safety check — do any of these apply?',
        helper: 'Herbal adaptogens still require clinical clearance for medical conditions.',
        type: 'safety',
        options: [
          { value: 'none', label: 'None of these apply' },
          {
            value: 'pregnant',
            label: 'Pregnant, breastfeeding, or planning',
            isRedFlag: true,
            flagLabel: 'Pregnancy or breastfeeding'
          },
          {
            value: 'thyroid-bp',
            label: 'Thyroid, liver, kidney, or blood-pressure medication',
            isRedFlag: true,
            flagLabel: 'Medical condition / prescription interaction check'
          }
        ]
      },
      {
        id: 'additionalInfo',
        track: 'both',
        prompt: 'Anything else about your lifestyle or goals?',
        helper: 'Optional — share shift work, training schedule, or triggers.',
        placeholder: 'E.g. late-night coding, gym at 7 AM, or sensitive stomach...',
        type: 'text',
        options: []
      }
    ],
    catalog: [
      {
        id: 'rl-ashwa-calm',
        track: 'stress-sleep',
        step: 'treat',
        name: 'Root Labs KSM-66 Ashwagandha',
        price: 599,
        priceLabel: '₹599',
        scheduleDefault: 'PM after dinner',
        when: 'PM'
      },
      {
        id: 'rl-magnesium-rest',
        track: 'stress-sleep',
        step: 'nourish',
        name: 'Root Labs Magnesium Glycinate',
        price: 549,
        priceLabel: '₹549',
        scheduleDefault: '45 min before sleep',
        when: 'PM'
      },
      {
        id: 'rl-shilajit-resin',
        track: 'daily-vitality',
        step: 'nourish',
        name: 'Root Labs Purified Shilajit Resin',
        price: 699,
        priceLabel: '₹699',
        scheduleDefault: 'AM in warm water',
        when: 'AM'
      },
      {
        id: 'rl-electrolyte-clean',
        track: 'daily-vitality',
        step: 'protect',
        name: 'Root Labs Daily Mineral Hydration',
        price: 399,
        priceLabel: '₹399',
        scheduleDefault: 'Midday or post-workout',
        when: 'AM'
      }
    ],
    myths: [
      {
        id: 'rl-myth-1',
        track: 'stress-sleep',
        statement: 'Adaptogens work like instant sedatives from the very first capsule.',
        isFact: false,
        explanation:
          'Adaptogens build steady stress resilience over 2–4 weeks of consistent daily use.'
      },
      {
        id: 'rl-myth-2',
        track: 'stress-sleep',
        statement:
          'Caffeine after 3 PM can still reduce deep sleep quality even if you fall asleep.',
        isFact: true,
        explanation:
          'Caffeine has a 5–6 hour half-life, quietly fragmenting restorative sleep stages.'
      },
      {
        id: 'rl-myth-3',
        track: 'daily-vitality',
        statement: 'Purified mineral resins should always be lab-tested for heavy metals.',
        isFact: true,
        explanation: 'Purity testing ensures safe trace minerals without contaminants.'
      },
      {
        id: 'rl-myth-4',
        track: 'daily-vitality',
        statement: 'Skipping breakfast always doubles afternoon productivity.',
        isFact: false,
        explanation:
          'Unplanned fasting without hydration or electrolytes often worsens afternoon crashes.'
      },
      {
        id: 'rl-myth-5',
        track: 'stress-sleep',
        statement:
          'Morning sunlight within 30 minutes of waking anchors your nighttime sleep clock.',
        isFact: true,
        explanation: 'Natural daylight sets circadian cortisol and melatonin timing.'
      }
    ]
  }
};
