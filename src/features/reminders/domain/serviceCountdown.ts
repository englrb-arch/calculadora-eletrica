import { daysBetween, type ReminderState } from './reminder';

const daysPerMonth = 365.25 / 12;

export type Countdown = {
  /** Share of the interval already used, 0 to 1; null without a repeat interval to compare. */
  used: number | null;
  /** Days until it is due; for km, estimated from the recent pace (null when unknown). */
  daysLeft: number | null;
};

export type ServiceCountdown = {
  time: { daysLeft: number; used: number | null } | null;
  km: (Countdown & { kmLeft: number }) | null;
  /** Which limit comes first. */
  first: 'time' | 'km' | null;
};

/** Average km per day between the first reading and today. */
export function kmPerDay(
  readings: readonly { date: string; odometerKm: number }[],
  today: string,
): number | null {
  if (readings.length < 2) return null;
  const sorted = [...readings].sort((a, b) => a.date.localeCompare(b.date));
  const first = sorted[0]!;
  const lastKm = Math.max(...sorted.map((reading) => reading.odometerKm));
  const days = daysBetween(first.date, today);
  return days >= 7 && lastKm > first.odometerKm ? (lastKm - first.odometerKm) / days : null;
}

/** Time and km left for a reminder, and which one runs out first. */
export function serviceCountdown(state: ReminderState, pace: number | null): ServiceCountdown {
  const { reminder, daysLeft, kmLeft } = state;
  const time =
    daysLeft === null
      ? null
      : {
          daysLeft,
          used: reminder.repeatMonths
            ? clamp(1 - daysLeft / (reminder.repeatMonths * daysPerMonth))
            : null,
        };
  const km =
    kmLeft === null
      ? null
      : {
          kmLeft,
          daysLeft: pace ? Math.round(kmLeft / pace) : null,
          used: reminder.repeatKm ? clamp(1 - kmLeft / reminder.repeatKm) : null,
        };

  let first: ServiceCountdown['first'] = time ? 'time' : km ? 'km' : null;
  if (time && km) {
    if (km.daysLeft !== null) first = km.daysLeft < time.daysLeft ? 'km' : 'time';
    else if (km.used !== null && time.used !== null) first = km.used > time.used ? 'km' : 'time';
  }
  return { time, km, first };
}

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}
