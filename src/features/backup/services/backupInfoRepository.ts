import { z } from 'zod';

import { createServiceContext } from '@/shared/lib/di/createServiceContext';
import { createJsonDocument, type KeyValueStorage } from '@/shared/lib/storage';

/** When the last backup file was made on this device, to remind the user to make another. */
export interface BackupInfoRepository {
  getLastBackupAt(): Promise<string | null>;
  setLastBackupAt(isoDateTime: string): Promise<void>;
}

export function createBackupInfoRepository(storage: KeyValueStorage): BackupInfoRepository {
  const document = createJsonDocument(storage, 'backup:lastExportedAt:v1', z.iso.datetime());
  return {
    getLastBackupAt: () => document.read(),
    setLastBackupAt: (value) => document.write(value),
  };
}

export const [BackupInfoRepositoryProvider, useBackupInfoRepository] =
  createServiceContext<BackupInfoRepository>('BackupInfoRepository');
