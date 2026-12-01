import {
  addDaysLocalISO,
  diffCalendarDays,
  systemClock,
  todayLocalISO,
  type Clock
} from '@/lib/date';
import type { LogEntry, PlantStage, StreakSummary } from '@/domain/types';

export function plantStage(doneCount: number): {
  stage: PlantStage;
  stageLabel: string;
  nextMilestone: number;
} {
  if (doneCount >= 60) {
    return { stage: 'full-bloom', stageLabel: 'Full bloom', nextMilestone: 90 };
  }
  if (doneCount >= 30) {
    return { stage: 'opening', stageLabel: 'Opening', nextMilestone: 60 };
  }
  if (doneCount >= 14) {
    return { stage: 'bud', stageLabel: 'Bud', nextMilestone: 30 };
  }
  if (doneCount >= 7) {
    return { stage: 'sprout', stageLabel: 'Sprout', nextMilestone: 14 };
  }
  return { stage: 'seed', stageLabel: 'Seed', nextMilestone: 7 };
}

export function restDayRule(log: readonly LogEntry[], clock: Clock = systemClock): boolean {
  const today = todayLocalISO(clock);
  const map = new Map(log.map((e) => [e.date, e]));
  const last7 = Array.from({ length: 7 }, (_, i) => addDaysLocalISO(today, -i));
  return last7.some((d) => Boolean(map.get(d)?.rest));
}

export function computeStreak(
  startDate: string | null | undefined,
  log: readonly LogEntry[],
  clock: Clock = systemClock
): StreakSummary {
  const today = todayLocalISO(clock);
  const map = new Map(log.map((e) => [e.date, e]));
  const doneCount = log.filter((e) => e.done).length;
  const todayEntry = map.get(today);
  const doneToday = Boolean(todayEntry?.done || todayEntry?.rest);
  const restUsedThisWeek = restDayRule(log, clock);

  let streak = 0;
  let cursor = map.has(today) ? today : addDaysLocalISO(today, -1);
  const yesterday = addDaysLocalISO(today, -1);
  const paused = !map.has(today) && !map.has(yesterday) && log.length > 0;

  while (map.has(cursor)) {
    streak += 1;
    cursor = addDaysLocalISO(cursor, -1);
  }

  const totalDaysSinceStart = startDate
    ? Math.max(1, diffCalendarDays(startDate, today) + 1)
    : Math.max(1, log.length);

  const consistencyPct =
    log.length > 0 ? Math.min(100, Math.round((doneCount / totalDaysSinceStart) * 100)) : 0;

  const { stage, stageLabel, nextMilestone } = plantStage(doneCount);

  const nextCheckupDate = startDate
    ? addDaysLocalISO(startDate, Math.max(30, (Math.floor(totalDaysSinceStart / 30) + 1) * 30))
    : addDaysLocalISO(today, 30);

  return {
    doneCount,
    streak,
    paused,
    doneToday,
    restUsedThisWeek,
    consistencyPct,
    stage,
    stageLabel,
    nextMilestone,
    nextCheckupDate,
    totalDaysSinceStart
  };
}
