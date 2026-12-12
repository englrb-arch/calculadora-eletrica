import { z } from 'zod';

import { createServiceContext } from '@/shared/lib/di/createServiceContext';
import { createJsonDocument, type KeyValueStorage } from '@/shared/lib/storage';

const gameSettingsSchema = z.object({
  enabled: z.boolean(),
  /** Achievements already celebrated, so each one is shown once. */
  seenAchievements: z.array(z.string()),
  /** The latest month whose recap was opened (YYYY-MM). */
  lastRecapSeen: z.string().optional(),
});

export type GameSettings = z.infer<typeof gameSettingsSchema>;

export const defaultGameSettings: GameSettings = { enabled: true, seenAchievements: [] };

export interface GameSettingsRepository {
  get(): Promise<GameSettings>;
  save(settings: GameSettings): Promise<void>;
}

export function createGameSettingsRepository(storage: KeyValueStorage): GameSettingsRepository {
  const document = createJsonDocument(storage, 'gamification:v1', gameSettingsSchema);
  return {
    get: async () => (await document.read()) ?? defaultGameSettings,
    save: (settings) => document.write(settings),
  };
}

export const [GameSettingsRepositoryProvider, useGameSettingsRepository] =
  createServiceContext<GameSettingsRepository>('GameSettingsRepository');
