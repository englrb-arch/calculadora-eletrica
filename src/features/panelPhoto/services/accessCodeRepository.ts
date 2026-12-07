import { z } from 'zod';

import { createServiceContext } from '@/shared/lib/di/createServiceContext';
import { createJsonDocument, type KeyValueStorage } from '@/shared/lib/storage';

/** The photo reader's access code, kept on this device only. */
export interface AccessCodeRepository {
  get(): Promise<string | null>;
  save(code: string): Promise<void>;
}

export function createAccessCodeRepository(storage: KeyValueStorage): AccessCodeRepository {
  const document = createJsonDocument(storage, 'panelPhotoAccessCode:v1', z.string().min(1));
  return {
    get: () => document.read(),
    save: (code) => document.write(code),
  };
}

export const [AccessCodeRepositoryProvider, useAccessCodeRepository] =
  createServiceContext<AccessCodeRepository>('AccessCodeRepository');
