import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useCombustionReferenceRepository } from '@/features/dashboard';
import { useExpenseRepository } from '@/features/expenses';
import { useReminderRepository } from '@/features/reminders';
import { useRechargeRepository } from '@/features/recharges';
import { useVehicleRepository } from '@/features/vehicle';
import { exportJson } from '@/shared/lib/fileExport/exportFile';
import { pickTextFile } from '@/shared/lib/fileImport/pickTextFile';
import { todayIsoDate } from '@/shared/lib/forms/dateInput';

import { createBackup, parseBackup, type BackupData } from '../domain/backupFile';
import { useBackupInfoRepository } from '../services/backupInfoRepository';

export const backupKeys = {
  lastBackupAt: ['backup', 'lastBackupAt'] as const,
};

export const backupFileBaseName = 'calculadora-eletrica-backup';

function useRepositories() {
  return {
    vehicle: useVehicleRepository(),
    recharges: useRechargeRepository(),
    expenses: useExpenseRepository(),
    combustionReference: useCombustionReferenceRepository(),
    reminders: useReminderRepository(),
  };
}

export function useLastBackupAt() {
  const info = useBackupInfoRepository();
  return useQuery({ queryKey: backupKeys.lastBackupAt, queryFn: () => info.getLastBackupAt() });
}

/** Saves every record into one backup file (download on web, share sheet on mobile). */
export function useExportBackup() {
  const repositories = useRepositories();
  const info = useBackupInfoRepository();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const [vehicle, recharges, expenses, combustionReference, reminders] = await Promise.all([
        repositories.vehicle.get(),
        repositories.recharges.list(),
        repositories.expenses.list(),
        repositories.combustionReference.get(),
        repositories.reminders.list(),
      ]);
      const now = new Date();
      const text = createBackup(
        { vehicle, recharges, expenses, combustionReference, reminders },
        now,
      );
      await exportJson(backupFileBaseName, todayIsoDate(now), text);
      await info.setLastBackupAt(now.toISOString());
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: backupKeys.lastBackupAt }),
  });
}

/** Lets the user choose a backup file and reads it, without changing any data yet. */
export function usePickBackup() {
  return useMutation({
    mutationFn: async () => {
      const text = await pickTextFile(['application/json', '*/*']);
      return text === null ? null : parseBackup(text);
    },
  });
}

/** Replaces every record on this device with the backup's. */
export function useRestoreBackup() {
  const repositories = useRepositories();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: BackupData) => {
      await Promise.all([
        data.vehicle ? repositories.vehicle.save(data.vehicle) : repositories.vehicle.remove(),
        repositories.recharges.replaceAll(data.recharges),
        repositories.expenses.replaceAll(data.expenses),
        repositories.reminders.replaceAll(data.reminders),
        data.combustionReference
          ? repositories.combustionReference.save(data.combustionReference)
          : repositories.combustionReference.remove(),
      ]);
    },
    // Every screen shows restored data, so refresh them all.
    onSuccess: () => queryClient.invalidateQueries(),
  });
}
