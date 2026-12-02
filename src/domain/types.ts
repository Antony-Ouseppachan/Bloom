import type { BrandConfig, Product } from '@/data/schemas';

export type QuizAnswers = Record<string, string>;

export type PlanResult =
  | {
      blocked: true;
      reasons: string[];
    }
  | {
      blocked: false;
      brandId: BrandConfig['id'];
      goalId: string;
      tier: 'Starter' | 'Core' | 'Complete';
      items: Product[];
      schedule: Record<string, string>;
      reasons: Record<string, string>;
      whyRule: string;
      timeline: string;
    };

export interface LogEntry {
  date: string; // YYYY-MM-DD local calendar date
  done: boolean;
  rest: boolean;
}

export type PlantStage = 'seed' | 'sprout' | 'bud' | 'opening' | 'full-bloom';

export interface StreakSummary {
  doneCount: number;
  streak: number;
  paused: boolean;
  doneToday: boolean;
  restUsedThisWeek: boolean;
  consistencyPct: number;
  stage: PlantStage;
  stageLabel: string;
  nextMilestone: number;
  nextCheckupDate: string;
  totalDaysSinceStart: number;
}

export interface RedeemedReward {
  id: string;
  code: string;
}

export type SamePersonStatus = 'match' | 'unverified' | 'skipped';

export interface CheckupRecord {
  month: number;
  date: string;
  photoKey?: string;
  rating: number;
  note?: string;
  heightCm?: number;
  kind?: 'weekly' | 'snap';
  samePersonStatus?: SamePersonStatus;
  lowConfidence?: boolean;
}
