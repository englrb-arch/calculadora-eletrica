import { z } from 'zod';

import { combustionReferenceSchema } from '@/features/dashboard/model';
import { expenseSchema } from '@/features/expenses/model';
import { rechargeSchema } from '@/features/recharges/model';
import { reminderSchema } from '@/features/reminders/model';
import { vehicleSchema } from '@/features/vehicle/model';

const appId = 'calculadora-eletrica';
/** Bump when the backup format changes in a way older files can't be read as-is. */
export const backupVersion = 1;

const backupDataSchema = z.object({
  vehicle: vehicleSchema.nullable(),
  recharges: z.array(rechargeSchema),
  expenses: z.array(expenseSchema),
  combustionReference: combustionReferenceSchema.nullable(),
  // Added later: backups made before reminders existed have none.
  reminders: z.array(reminderSchema).default([]),
});

export type BackupData = z.infer<typeof backupDataSchema>;

const backupFileSchema = z.object({
  app: z.literal(appId),
  version: z.number().int(),
  exportedAt: z.iso.datetime(),
  data: z.unknown(),
});

export type Backup = { exportedAt: string; data: BackupData };
export type BackupError = 'invalid_file' | 'not_a_backup' | 'newer_version' | 'invalid_data';

/** The backup file's text: every record, readable and versioned. */
export function createBackup(data: BackupData, now: Date): string {
  return JSON.stringify(
    { app: appId, version: backupVersion, exportedAt: now.toISOString(), data },
    null,
    2,
  );
}

/** Reads a backup file; all or nothing, so a bad record never leaves a half-restored app. */
export function parseBackup(
  text: string,
): { ok: true; backup: Backup } | { ok: false; error: BackupError } {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, error: 'invalid_file' };
  }

  const file = backupFileSchema.safeParse(json);
  if (!file.success) return { ok: false, error: 'not_a_backup' };
  if (file.data.version > backupVersion) return { ok: false, error: 'newer_version' };

  const data = backupDataSchema.safeParse(file.data.data);
  if (!data.success) return { ok: false, error: 'invalid_data' };
  return { ok: true, backup: { exportedAt: file.data.exportedAt, data: data.data } };
}

export function summarizeBackup(data: BackupData) {
  return {
    vehicleName: data.vehicle?.name ?? null,
    recharges: data.recharges.length,
    expenses: data.expenses.length,
  };
}
