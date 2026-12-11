import { QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';

import { BackupInfoRepositoryProvider, createBackupInfoRepository } from '@/features/backup';
import {
  CombustionReferenceRepositoryProvider,
  createCombustionReferenceRepository,
} from '@/features/dashboard';
import { createExpenseRepository, ExpenseRepositoryProvider } from '@/features/expenses';
import {
  createGameSettingsRepository,
  GameSettingsRepositoryProvider,
} from '@/features/gamification';
import {
  AccessCodeRepositoryProvider,
  createAccessCodeRepository,
  createHttpPanelReader,
  disabledPanelReader,
  PanelReaderProvider,
} from '@/features/panelPhoto';
import { createRechargeRepository, RechargeRepositoryProvider } from '@/features/recharges';
import { createReminderRepository, ReminderRepositoryProvider } from '@/features/reminders';
import { createOsmRouteService, RouteServiceProvider } from '@/features/routes';
import { createVehicleRepository, VehicleRepositoryProvider } from '@/features/vehicle';
import { env } from '@/shared/config/env';
import { consoleLogger } from '@/shared/lib/logger';
import { createQueryClient } from '@/shared/lib/queryClient';
import { asyncKeyValueStorage } from '@/shared/lib/storage';

/**
 * Composition root: the only place that picks concrete implementations (device storage, console
 * logging). Everything below depends on the interfaces injected here.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => createQueryClient(consoleLogger));
  const [repositories] = useState(() => ({
    vehicle: createVehicleRepository(asyncKeyValueStorage),
    recharges: createRechargeRepository(asyncKeyValueStorage),
    expenses: createExpenseRepository(asyncKeyValueStorage),
    combustionReference: createCombustionReferenceRepository(asyncKeyValueStorage),
    accessCode: createAccessCodeRepository(asyncKeyValueStorage),
    backupInfo: createBackupInfoRepository(asyncKeyValueStorage),
    reminders: createReminderRepository(asyncKeyValueStorage),
    game: createGameSettingsRepository(asyncKeyValueStorage),
  }));
  const [routeService] = useState(() => createOsmRouteService());
  const [panelReader] = useState(() =>
    env.EXPO_PUBLIC_PHOTO_READER_URL
      ? createHttpPanelReader(env.EXPO_PUBLIC_PHOTO_READER_URL)
      : disabledPanelReader,
  );

  return (
    <QueryClientProvider client={queryClient}>
      <VehicleRepositoryProvider value={repositories.vehicle}>
        <RechargeRepositoryProvider value={repositories.recharges}>
          <ExpenseRepositoryProvider value={repositories.expenses}>
            <CombustionReferenceRepositoryProvider value={repositories.combustionReference}>
              <AccessCodeRepositoryProvider value={repositories.accessCode}>
                <PanelReaderProvider value={panelReader}>
                  <BackupInfoRepositoryProvider value={repositories.backupInfo}>
                    <ReminderRepositoryProvider value={repositories.reminders}>
                      <RouteServiceProvider value={routeService}>
                        <GameSettingsRepositoryProvider value={repositories.game}>
                          {children}
                        </GameSettingsRepositoryProvider>
                      </RouteServiceProvider>
                    </ReminderRepositoryProvider>
                  </BackupInfoRepositoryProvider>
                </PanelReaderProvider>
              </AccessCodeRepositoryProvider>
            </CombustionReferenceRepositoryProvider>
          </ExpenseRepositoryProvider>
        </RechargeRepositoryProvider>
      </VehicleRepositoryProvider>
    </QueryClientProvider>
  );
}
