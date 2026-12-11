/** Time windows the dashboard can show. */
export const periods = ['today', '7d', 'month', 'year', 'all'] as const;
export type Period = (typeof periods)[number];

/** Inclusive range of ISO dates (YYYY-MM-DD). */
export type DateRange = { from: string; to: string };

// Dates are handled as UTC calendar days, so time zones and daylight saving never shift them.
function toUtc(isoDate: string): number {
  return Date.parse(`${isoDate}T00:00:00Z`);
}

export function addDays(isoDate: string, days: number): string {
  return new Date(toUtc(isoDate) + days * 86_400_000).toISOString().slice(0, 10);
}

export function daysInclusive(from: string, to: string): number {
  return Math.round((toUtc(to) - toUtc(from)) / 86_400_000) + 1;
}

/** Days from today to the end of its month, today included. */
export function daysLeftInMonth(today: string): number {
  const [year, month] = today.split('-').map(Number) as [number, number];
  const lastDay = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
  return daysInclusive(today, lastDay);
}

export function inRange(isoDate: string, range: DateRange | null | undefined): boolean {
  return !range || (isoDate >= range.from && isoDate <= range.to);
}

/** The dates a period covers, ending today; null for "everything". */
export function periodRange(period: Period, today: string): DateRange | null {
  switch (period) {
    case 'today':
      return { from: today, to: today };
    case '7d':
      return { from: addDays(today, -6), to: today };
    case 'month':
      return { from: `${today.slice(0, 7)}-01`, to: today };
    case 'year':
      return { from: `${today.slice(0, 4)}-01-01`, to: today };
    case 'all':
      return null;
  }
}
