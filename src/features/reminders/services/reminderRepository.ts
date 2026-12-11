import { createServiceContext } from '@/shared/lib/di/createServiceContext';
import { createJsonCollection, type KeyValueStorage } from '@/shared/lib/storage';

import { reminderSchema, type Reminder } from '../domain/reminder';

export interface ReminderRepository {
  list(): Promise<Reminder[]>;
  /** Inserts the reminder, or replaces the one with the same id. */
  save(reminder: Reminder): Promise<void>;
  remove(id: string): Promise<void>;
  replaceAll(reminders: readonly Reminder[]): Promise<void>;
}

export function createReminderRepository(storage: KeyValueStorage): ReminderRepository {
  return createJsonCollection(storage, 'reminders:v1', reminderSchema);
}

export const [ReminderRepositoryProvider, useReminderRepository] =
  createServiceContext<ReminderRepository>('ReminderRepository');
