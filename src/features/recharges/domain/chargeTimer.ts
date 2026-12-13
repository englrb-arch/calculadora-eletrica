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
