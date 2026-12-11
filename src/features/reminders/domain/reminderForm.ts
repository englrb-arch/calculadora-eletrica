import { z } from 'zod';

import { formatDate } from '@/shared/lib/format';
import { parseDateInput } from '@/shared/lib/forms/dateInput';
import { parseIntegerInput } from '@/shared/lib/forms/numberInput';

import { reminderKinds, reminderSchema, type Reminder, type ReminderKind } from './reminder';

/** Usual intervals, suggested when a kind is picked. */
export const suggestedRepeat: Record<ReminderKind, { months?: number; km?: number }> = {
  service: { months: 12, km: 10_000 },
  tires: { km: 10_000 },
  ipva: { months: 12 },
  insurance: { months: 12 },
  licensing: { months: 12 },
  other: {},
};

function optionalInteger({ min, max }: { min: number; max: number }) {
  return z
    .string()
    .trim()
    .transform((text, ctx) => {
      if (text === '') return undefined;
      const value = parseIntegerInput(text);
      if (value === null) {
        ctx.addIssue({ code: 'custom', message: 'validation.invalidWholeNumber' });
        return z.NEVER;
      }
      if (value < min || value > max) {
        ctx.addIssue({ code: 'custom', message: 'validation.outOfRange' });
        return z.NEVER;
      }
      return value;
    });
}

export const reminderFormSchema = z
  .object({
    kind: z.enum(reminderKinds),
    title: z.string().trim().max(60, { error: 'validation.tooLong' }),
    dueDate: z
      .string()
      .trim()
      .transform((text, ctx) => {
        if (text === '') return undefined;
        const value = parseDateInput(text);
        if (value === null) {
          ctx.addIssue({ code: 'custom', message: 'validation.invalidDate' });
          return z.NEVER;
        }
        return value;
      }),
    dueKm: optionalInteger({ min: 0, max: 2_000_000 }),
    repeatMonths: optionalInteger({ min: 1, max: 120 }),
    repeatKm: optionalInteger({ min: 100, max: 200_000 }),
  })
  .superRefine((values, ctx) => {
    if (values.dueDate === undefined && values.dueKm === undefined) {
      ctx.addIssue({ code: 'custom', path: ['dueDate'], message: 'validation.dateOrKm' });
    }
  });

export type ReminderFormInput = z.input<typeof reminderFormSchema>;
export type ReminderFormValues = z.output<typeof reminderFormSchema>;

export function toReminderFormInput(reminder: Reminder | null): ReminderFormInput {
  const repeat = suggestedRepeat.service;
  return {
    kind: reminder?.kind ?? 'service',
    title: reminder?.title ?? '',
    dueDate: reminder?.dueDate ? formatDate(reminder.dueDate) : '',
    dueKm: reminder?.dueKm?.toString() ?? '',
    repeatMonths: reminder ? (reminder.repeatMonths?.toString() ?? '') : String(repeat.months),
    repeatKm: reminder ? (reminder.repeatKm?.toString() ?? '') : String(repeat.km),
  };
}

export function toReminder(
  { title, ...values }: ReminderFormValues,
  ids: { id: string; vehicleId: string },
): Reminder {
  return reminderSchema.parse({ ...ids, ...values, ...(title !== '' && { title }) });
}
