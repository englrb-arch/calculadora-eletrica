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
import { ChallengesCard } from './ChallengesCard';
import { LevelCard } from './LevelCard';
import { RecapBanner } from './RecapBanner';
import { RecapStories } from './RecapStories';
import { RechargeCelebration } from './RechargeCelebration';
import { ScoreCard } from './ScoreCard';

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

describe('ScoreCard and ChallengesCard', () => {
  const today = new Date().toISOString().slice(0, 10);
  const daysAgo = (days: number) =>
    new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
  const history = [
    { ...completeRecharge, id: 'h1', date: daysAgo(70), odometerKm: 1300 },
    { ...completeRecharge, id: 'h2', date: daysAgo(40), odometerKm: 1600 },
    { ...completeRecharge, id: 'h3', date: daysAgo(5), odometerKm: 1900 },
    { ...completeRecharge, id: 'h4', date: today, odometerKm: 2200 },
  ];

  it('grades efficiency on a meter with what makes the grade', async () => {
    const { wrapper } = await setup({ saved: history });
    await render(<ScoreCard />, { wrapper });

    expect(await screen.findByLabelText(/^Nota de eficiência \d+ de 100: /)).toBeOnTheScreen();
    await userEvent.setup().press(screen.getByRole('button', { name: 'O que compõe a nota' }));
    // All recent recharges have complete data: full points there.
    expect(screen.getByLabelText('Dados completos, 20 / 20')).toBeOnTheScreen();
  });

  it('lists the month challenges with their progress', async () => {
    const { wrapper } = await setup({ saved: history });
    await render(<ChallengesCard />, { wrapper });

    expect(await screen.findByRole('header', { name: 'Desafios do mês' })).toBeOnTheScreen();
    expect(screen.getByLabelText(/das recargas em casa, /)).toBeOnTheScreen();
  });

  it('stays hidden with game mode off', async () => {
    const { wrapper } = await setup({ enabled: false, saved: history });
    await render(
      <>
        <ScoreCard />
        <ChallengesCard />
      </>,
      { wrapper },
    );

    expect(screen.queryByText('Desafios do mês')).not.toBeOnTheScreen();
    expect(screen.queryByText('Nota de eficiência')).not.toBeOnTheScreen();
  });
});

describe('Monthly recap', () => {
  const lastMonth = (() => {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1))
      .toISOString()
      .slice(0, 7);
  })();
  const saved = [
    { ...completeRecharge, id: 'm1', date: `${lastMonth}-05`, odometerKm: 1300 },
    { ...completeRecharge, id: 'm2', date: `${lastMonth}-20`, odometerKm: 1700, costCents: 3000 },
  ];

  it('announces last month until it is opened', async () => {
    const onOpen = jest.fn();
    const { wrapper } = await setup({ saved });
    await render(<RecapBanner onOpen={onOpen} />, { wrapper });

    await userEvent
      .setup()
      .press(await screen.findByRole('button', { name: /^Sua retrospectiva de / }));
    expect(onOpen).toHaveBeenCalledWith(lastMonth);
  });

  it('tells the month in cards that advance with a tap and marks it seen', async () => {
    const { repositories, wrapper } = await setup({ saved });
    await render(<RecapStories month={lastMonth} onClose={jest.fn()} />, { wrapper });
    const user = userEvent.setup();

    const first = await screen.findByRole('button', { name: /700 km elétricos/ });
    expect(first).toBeOnTheScreen();
    await user.press(first);
    expect(
      await screen.findByRole('button', { name: /^Você gastou\. R\$\s57,00/ }),
    ).toBeOnTheScreen();
    expect((await repositories.game.get()).lastRecapSeen).toBe(lastMonth);
  });
});
