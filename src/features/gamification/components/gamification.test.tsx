import { render, screen, userEvent } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import {
  CombustionReferenceRepositoryProvider,
  createCombustionReferenceRepository,
} from '@/features/dashboard';
import { createExpenseRepository, ExpenseRepositoryProvider } from '@/features/expenses';
import { createRechargeRepository, RechargeRepositoryProvider } from '@/features/recharges';
import { createReminderRepository, ReminderRepositoryProvider } from '@/features/reminders';
import { createVehicleRepository, VehicleRepositoryProvider } from '@/features/vehicle';
import { createMemoryKeyValueStorage } from '@/shared/lib/storage';
import { createQueryTestWrapper } from '@/shared/testing/createQueryTestWrapper';

import type { ScoredRecharge } from '../domain/xp';
import {
  createGameSettingsRepository,
  GameSettingsRepositoryProvider,
} from '../services/gameSettingsRepository';
import { AchievementsOverview } from './AchievementsOverview';
import { LevelCard } from './LevelCard';
import { RechargeCelebration } from './RechargeCelebration';

const completeRecharge = {
  id: 'r1',
  vehicleId: 'v1',
  date: '2026-12-01',
  location: 'home' as const,
  energyKwh: 30,
  costCents: 2700,
  odometerKm: 1300,
  startPercent: 20,
  endPercent: 90,
  panelDistanceKm: 300,
  panelConsumptionKwhPer100Km: 11,
};

async function setup({ enabled = true, saved = [completeRecharge] } = {}) {
  const storage = createMemoryKeyValueStorage();
  const repositories = {
    vehicle: createVehicleRepository(storage),
    recharges: createRechargeRepository(storage),
    expenses: createExpenseRepository(storage),
    reference: createCombustionReferenceRepository(storage),
    reminders: createReminderRepository(storage),
    game: createGameSettingsRepository(storage),
  };
  await repositories.vehicle.save({
    id: 'v1',
    name: 'EX2',
    batteryCapacityKwh: 39.4,
    initialOdometerKm: 1000,
  });
  for (const recharge of saved) await repositories.recharges.save(recharge);
  await repositories.game.save({ enabled, seenAchievements: [] });
  const wrapper = createQueryTestWrapper((children: ReactNode) => (
    <VehicleRepositoryProvider value={repositories.vehicle}>
      <RechargeRepositoryProvider value={repositories.recharges}>
        <ExpenseRepositoryProvider value={repositories.expenses}>
          <CombustionReferenceRepositoryProvider value={repositories.reference}>
            <ReminderRepositoryProvider value={repositories.reminders}>
              <GameSettingsRepositoryProvider value={repositories.game}>
                {children}
              </GameSettingsRepositoryProvider>
            </ReminderRepositoryProvider>
          </CombustionReferenceRepositoryProvider>
        </ExpenseRepositoryProvider>
      </RechargeRepositoryProvider>
    </VehicleRepositoryProvider>
  ));
  return { repositories, wrapper };
}

describe('LevelCard', () => {
  it('shows the level, the XP to the next one and the achievements', async () => {
    const { wrapper } = await setup();
    await render(<LevelCard onOpenAchievements={jest.fn()} />, { wrapper });

    // One complete recharge: 10 + 10 (battery %) + 10 (panel) = 30 XP, level 1.
    expect(
      await screen.findByRole('button', {
        name: /^Nível 1: Iniciante elétrico, Faltam 20 XP para o próximo nível, 1 de 14 conquistas$/,
      }),
    ).toBeOnTheScreen();
    expect(screen.getByText('1 nova')).toBeOnTheScreen();
  });

  it('stays hidden with game mode off', async () => {
    const { wrapper } = await setup({ enabled: false });
    await render(<LevelCard onOpenAchievements={jest.fn()} />, { wrapper });

    expect(screen.queryByText(/Nível/)).not.toBeOnTheScreen();
  });
});

describe('RechargeCelebration', () => {
  it('shows the points, the result and the new medal, then remembers it', async () => {
    const { repositories, wrapper } = await setup();
    const onContinue = jest.fn();
    const { unmount } = await render(
      <RechargeCelebration recharge={completeRecharge as ScoredRecharge} onContinue={onContinue} />,
      { wrapper },
    );

    expect(await screen.findByRole('header', { name: 'Recarga salva!' })).toBeOnTheScreen();
    expect(screen.getByText(/^R\$\s0,09\/km de energia nos 300 km/)).toBeOnTheScreen();
    expect(screen.getByLabelText('+30 XP')).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Primeira carga, desbloqueada/)).toBeOnTheScreen();

    await userEvent.setup().press(screen.getByRole('button', { name: 'Continuar' }));
    expect(onContinue).toHaveBeenCalled();
    await unmount();
    expect((await repositories.game.get()).seenAchievements).toEqual(['firstRecharge']);
  });

  it('goes straight on with game mode off', async () => {
    const { wrapper } = await setup({ enabled: false });
    const onContinue = jest.fn();
    await render(
      <RechargeCelebration recharge={completeRecharge as ScoredRecharge} onContinue={onContinue} />,
      { wrapper },
    );

    await screen.findByLabelText('Carregando');
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(onContinue).toHaveBeenCalled();
  });
});

describe('AchievementsOverview', () => {
  it('lists unlocked and locked medals with progress', async () => {
    const { wrapper } = await setup();
    await render(<AchievementsOverview />, { wrapper });

    expect(await screen.findByText('Conquistas (1/14)')).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Primeira carga, desbloqueada/)).toBeOnTheScreen();
    expect(
      screen.getByLabelText(/^1\.000 km elétricos, bloqueada, 300 \/ 1\.000/),
    ).toBeOnTheScreen();
  });
});
