import type { ShelfLevel, ShelfUsage, SuggestionsPref } from '@/data/beBodywise/schemas';

export interface RunwayItemInput {
  usage?: ShelfUsage;
  level?: ShelfLevel;
  sizeMl?: number;
  openedOn?: string;
}

export interface RunwayEstimate {
  minDays: number;
  maxDays: number;
  avgDays: number;
  isLow: boolean;
  label: string;
}

const DAILY_ML_BY_USAGE: Record<ShelfUsage, number> = {
  both: 2.0,
  am: 1.0,
  pm: 1.0,
  sometimes: 0.45
};

const LEVEL_FRACTION: Record<ShelfLevel, number> = {
  full: 1.0,
  half: 0.5,
  low: 0.16
};

export function estimateRunway(item: RunwayItemInput): RunwayEstimate {
  const usage: ShelfUsage = item.usage ?? 'both';
  const level: ShelfLevel = item.level ?? 'full';
  const sizeMl = item.sizeMl && item.sizeMl > 0 ? item.sizeMl : 50;

  const remainingMl = sizeMl * LEVEL_FRACTION[level];
  const dailyMl = DAILY_ML_BY_USAGE[usage];
  const rawDays = Math.max(1, Math.round(remainingMl / dailyMl));
  const minDays = Math.max(1, Math.round(rawDays * 0.8));
  const maxDays = Math.max(minDays + 1, Math.round(rawDays * 1.25));
  const isLow = level === 'low' || rawDays <= 10;

  return {
    minDays,
    maxDays,
    avgDays: rawDays,
    isLow,
    label: `~${minDays}–${maxDays} days left (estimate)`
  };
}

export function canShowWeeklySuggestion(
  suggestions: SuggestionsPref,
  lastShownOrDismissedISO: string | null,
  nowISO: string
): boolean {
  if (suggestions === 'off') return false;
  if (!lastShownOrDismissedISO) return true;
  const lastMs = Date.parse(`${lastShownOrDismissedISO}T00:00:00Z`);
  const nowMs = Date.parse(`${nowISO}T00:00:00Z`);
  if (Number.isNaN(lastMs) || Number.isNaN(nowMs)) return true;
  const diffDays = (nowMs - lastMs) / (1000 * 60 * 60 * 24);
  return diffDays >= 7;
}
