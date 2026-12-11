import { z } from 'zod';

export const reminderKinds = [
  'service',
  'tires',
  'ipva',
  'insurance',
  'licensing',
  'other',
] as const;
export type ReminderKind = (typeof reminderKinds)[number];

export const reminderSchema = z
  .object({
    id: z.string().min(1),
    vehicleId: z.string().min(1),
    kind: z.enum(reminderKinds),
    /** Optional name; the kind's label is shown when empty. */
    title: z.string().trim().max(60).optional(),
    dueDate: z.iso.date().optional(),
    dueKm: z.number().int().nonnegative().optional(),
    /** When done, the next one comes this many months / km later. */
    repeatMonths: z.number().int().min(1).max(120).optional(),
    repeatKm: z.number().int().min(100).max(200_000).optional(),
  })
  .refine((reminder) => reminder.dueDate !== undefined || reminder.dueKm !== undefined, {
    path: ['dueDate'],
    message: 'A reminder needs a date or a km',
  });

export type Reminder = z.infer<typeof reminderSchema>;

/** How close a reminder must be to show as "soon". */
export const soonDays = 30;
export const soonKm = 1000;

export type ReminderStatus = 'overdue' | 'soon' | 'ok';

export type ReminderState = {
  reminder: Reminder;
  status: ReminderStatus;
  /** Days until the due date (negative when late); null without a date. */
  daysLeft: number | null;
  /** Km until the due km (negative when late); null without a km. */
  kmLeft: number | null;
};

function toUtc(isoDate: string): number {
  return Date.parse(`${isoDate}T00:00:00Z`);
}

/** Whole days from one ISO date to another (negative when `to` is earlier). */
export function daysBetween(from: string, to: string): number {
  return Math.round((toUtc(to) - toUtc(from)) / 86_400_000);
}

export function addDaysIso(isoDate: string, days: number): string {
  return new Date(toUtc(isoDate) + days * 86_400_000).toISOString().slice(0, 10);
}

/** Adds months to an ISO date, keeping the day when it exists (31/01 + 1 → 28/02). */
export function addMonths(isoDate: string, months: number): string {
  const [year, month, day] = isoDate.split('-').map(Number) as [number, number, number];
  const target = new Date(Date.UTC(year, month - 1 + months, 1));
  const lastDay = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0),
  ).getUTCDate();
  target.setUTCDate(Math.min(day, lastDay));
  return target.toISOString().slice(0, 10);
}

/** Whichever of date or km comes first decides the status. */
export function reminderState(
  reminder: Reminder,
  { today, currentKm }: { today: string; currentKm: number },
): ReminderState {
  const daysLeft = reminder.dueDate === undefined ? null : daysBetween(today, reminder.dueDate);
  const kmLeft = reminder.dueKm === undefined ? null : reminder.dueKm - currentKm;
  const overdue = (daysLeft !== null && daysLeft < 0) || (kmLeft !== null && kmLeft <= 0);
  const soon = (daysLeft !== null && daysLeft <= soonDays) || (kmLeft !== null && kmLeft <= soonKm);
  return { reminder, status: overdue ? 'overdue' : soon ? 'soon' : 'ok', daysLeft, kmLeft };
}

const statusOrder: Record<ReminderStatus, number> = { overdue: 0, soon: 1, ok: 2 };

/** Most urgent first. */
export function sortByUrgency(states: readonly ReminderState[]): ReminderState[] {
  const urgency = (state: ReminderState) =>
    Math.min(state.daysLeft ?? Infinity, state.kmLeft === null ? Infinity : state.kmLeft / 50);
  return [...states].sort(
    (a, b) => statusOrder[a.status] - statusOrder[b.status] || urgency(a) - urgency(b),
  );
}

/**
 * Marks a reminder as done: a repeating one moves to its next date/km (counted from today and the
 * current km); a one-off one is finished (null).
 */
export function completeReminder(
  reminder: Reminder,
  { today, currentKm }: { today: string; currentKm: number },
): Reminder | null {
  if (reminder.repeatMonths === undefined && reminder.repeatKm === undefined) return null;
  return {
    ...reminder,
    dueDate:
      reminder.repeatMonths === undefined ? undefined : addMonths(today, reminder.repeatMonths),
    dueKm: reminder.repeatKm === undefined ? undefined : currentKm + reminder.repeatKm,
  };
}

/** The km the car is at: the highest recorded reading. */
export function currentOdometerKm(
  initialOdometerKm: number,
  recharges: readonly { odometerKm: number }[],
): number {
  return recharges.reduce((max, recharge) => Math.max(max, recharge.odometerKm), initialOdometerKm);
}
