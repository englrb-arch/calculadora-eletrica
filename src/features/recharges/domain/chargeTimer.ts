/** When a charge that still needs `minutes` ends, counting from `now`. */
export function chargeEnd(now: Date, minutes: number): Date {
  return new Date(now.getTime() + minutes * 60_000);
}

/** "22:05" in 24-hour time, in the phone's time zone. */
export function clockTime(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/** Whole calendar days between two moments in the phone's time zone (0 = same day). */
export function calendarDaysBetween(from: Date, to: Date): number {
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const end = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((end.getTime() - start.getTime()) / 86_400_000);
}

/** Minutes left until `end`, never negative. */
export function minutesLeft(now: Date, end: Date): number {
  return Math.max(0, Math.round((end.getTime() - now.getTime()) / 60_000));
}

/** Reads a clock time: "05:30", "5:30", "5h30", "530", "5". */
export function parseClockInput(text: string): { hours: number; minutes: number } | null {
  const normalized = text.trim().toLowerCase().replace(/\s+/g, '');
  const match =
    /^(\d{1,2})(?:[:h]?(\d{2}))?h?$/.exec(normalized) ?? /^(\d{1,2})(\d{2})$/.exec(normalized);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2] ?? 0);
  return hours < 24 && minutes < 60 ? { hours, minutes } : null;
}

/** Minutes from `from` until the next time the clock shows `at` (tomorrow if already past). */
export function minutesUntilClock(from: Date, at: { hours: number; minutes: number }): number {
  const next = new Date(from);
  next.setHours(at.hours, at.minutes, 0, 0);
  if (next.getTime() <= from.getTime()) next.setDate(next.getDate() + 1);
  return Math.round((next.getTime() - from.getTime()) / 60_000);
}

/**
 * Battery percentage after charging for `minutes`, at the pace the car predicts (percentage
 * points to the target over the time left) or, without it, from the charging power.
 */
export function percentAfter({
  currentPercent,
  targetPercent,
  minutesToTarget,
  powerKw,
  capacityKwh,
  chargingLossPercent,
  minutes,
}: {
  currentPercent: number;
  targetPercent: number;
  minutesToTarget?: number | null;
  powerKw?: number | null;
  capacityKwh?: number;
  chargingLossPercent?: number;
  minutes: number;
}): number | null {
  let perMinute: number | null = null;
  if (minutesToTarget && minutesToTarget > 0) {
    perMinute = (targetPercent - currentPercent) / minutesToTarget;
  } else if (powerKw && powerKw > 0 && capacityKwh && capacityKwh > 0) {
    const batteryKw = powerKw * (1 - (chargingLossPercent ?? 0) / 100);
    perMinute = ((batteryKw / capacityKwh) * 100) / 60;
  }
  if (perMinute === null || perMinute <= 0) return null;
  return Math.min(targetPercent, currentPercent + perMinute * minutes);
}
