export type Clock = () => Date;

export const systemClock: Clock = () => new Date();

/**
 * Formats a Date into a local calendar date string (YYYY-MM-DD),
 * avoiding UTC shifts around midnight.
 */
export function toLocalDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayLocalISO(clock: Clock = systemClock): string {
  return toLocalDateISO(clock());
}

/**
 * Parses YYYY-MM-DD at local noon to safely add/subtract calendar days
 * without DST or midnight boundary issues.
 */
export function addDaysLocalISO(iso: string, deltaDays: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y ?? 2026, (m ?? 1) - 1, d ?? 1, 12, 0, 0, 0);
  dt.setDate(dt.getDate() + deltaDays);
  return toLocalDateISO(dt);
}

export function diffCalendarDays(startIso: string, endIso: string): number {
  const [sy, sm, sd] = startIso.split('-').map(Number);
  const [ey, em, ed] = endIso.split('-').map(Number);
  const a = new Date(sy ?? 2026, (sm ?? 1) - 1, sd ?? 1, 12, 0, 0, 0);
  const b = new Date(ey ?? 2026, (em ?? 1) - 1, ed ?? 1, 12, 0, 0, 0);
  return Math.max(0, Math.round((b.getTime() - a.getTime()) / 86_400_000));
}
