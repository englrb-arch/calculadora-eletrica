import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useRecharges } from '@/features/recharges';
import { useVehicle } from '@/features/vehicle';
import { todayIsoDate } from '@/shared/lib/forms/dateInput';

import {
  completeReminder,
  currentOdometerKm,
  reminderState,
  sortByUrgency,
  type Reminder,
  type ReminderState,
} from '../domain/reminder';
import { useReminderRepository } from '../services/reminderRepository';

export const reminderKeys = {
  all: ['reminders'] as const,
};

export function useReminders() {
  const repository = useReminderRepository();
  return useQuery({ queryKey: reminderKeys.all, queryFn: () => repository.list() });
}

export function useSaveReminder() {
  const repository = useReminderRepository();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (reminder: Reminder) => repository.save(reminder),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: reminderKeys.all }),
  });
}

export function useDeleteReminder() {
  const repository = useReminderRepository();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repository.remove(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: reminderKeys.all }),
  });
}

/** The car's current km: the highest recorded reading. */
export function useCurrentKm(): number | null {
  const vehicle = useVehicle();
  const recharges = useRecharges();
  if (!vehicle.data || !recharges.data) return null;
  return currentOdometerKm(vehicle.data.initialOdometerKm, recharges.data);
}

/** Reminders with their status, most urgent first; null while loading. */
export function useReminderStates(): ReminderState[] | null {
  const reminders = useReminders();
  const currentKm = useCurrentKm();
  if (!reminders.data || currentKm === null) return null;
  const today = todayIsoDate();
  return sortByUrgency(reminders.data.map((item) => reminderState(item, { today, currentKm })));
}

/** Marks a reminder done: the next one for repeating reminders, removed otherwise. */
export function useCompleteReminder() {
  const repository = useReminderRepository();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ reminder, currentKm }: { reminder: Reminder; currentKm: number }) => {
      const next = completeReminder(reminder, { today: todayIsoDate(), currentKm });
      if (next) await repository.save(next);
      else await repository.remove(reminder.id);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: reminderKeys.all }),
  });
}
