import { render, screen, userEvent } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { createRechargeRepository, RechargeRepositoryProvider } from '@/features/recharges';
import { createVehicleRepository, VehicleRepositoryProvider } from '@/features/vehicle';
import { todayIsoDate } from '@/shared/lib/forms/dateInput';
import { createMemoryKeyValueStorage } from '@/shared/lib/storage';
import { createQueryTestWrapper } from '@/shared/testing/createQueryTestWrapper';

import { addMonths, type Reminder } from '../domain/reminder';
import {
  createReminderRepository,
  ReminderRepositoryProvider,
} from '../services/reminderRepository';
import { DueRemindersCard } from './DueRemindersCard';
import { RemindersOverview } from './RemindersOverview';

async function setup(reminders: Reminder[]) {
  const storage = createMemoryKeyValueStorage();
  const repositories = {
    vehicle: createVehicleRepository(storage),
    recharges: createRechargeRepository(storage),
    reminders: createReminderRepository(storage),
  };
  await repositories.vehicle.save({
    id: 'v1',
    name: 'EX2',
    batteryCapacityKwh: 39.4,
    initialOdometerKm: 10_000,
  });
  for (const reminder of reminders) await repositories.reminders.save(reminder);
  const wrapper = createQueryTestWrapper((children: ReactNode) => (
    <VehicleRepositoryProvider value={repositories.vehicle}>
      <RechargeRepositoryProvider value={repositories.recharges}>
        <ReminderRepositoryProvider value={repositories.reminders}>
          {children}
        </ReminderRepositoryProvider>
      </RechargeRepositoryProvider>
    </VehicleRepositoryProvider>
  ));
  return { repositories, wrapper };
}

const today = todayIsoDate();
const late: Reminder = { id: 'late', vehicleId: 'v1', kind: 'ipva', dueKm: 9_000 };
const later: Reminder = {
  id: 'later',
  vehicleId: 'v1',
  kind: 'service',
  dueDate: addMonths(today, 6),
  repeatMonths: 12,
};

describe('RemindersOverview', () => {
  it('lists the most urgent first and finishes a one-off reminder when done', async () => {
    const { repositories, wrapper } = await setup([later, late]);
    await render(<RemindersOverview onAdd={jest.fn()} onSelect={jest.fn()} />, { wrapper });

    const rows = await screen.findAllByRole('button', { name: /^(IPVA|Revisão), / });
    expect(rows[0]).toHaveAccessibleName(/^IPVA, Atrasado, passou 1\.000 km$/);

    await userEvent.setup().press(screen.getByRole('button', { name: 'Marcar IPVA como feito' }));
    expect((await repositories.reminders.list()).map((item) => item.id)).toEqual(['later']);
  });
});

describe('DueRemindersCard', () => {
  it('shows only reminders that need attention', async () => {
    const { wrapper } = await setup([later, late]);
    await render(<DueRemindersCard onOpen={jest.fn()} />, { wrapper });

    expect(await screen.findByText('IPVA')).toBeOnTheScreen();
    expect(screen.queryByText('Revisão')).not.toBeOnTheScreen();
  });

  it('stays hidden when everything is fine', async () => {
    const { wrapper } = await setup([later]);
    await render(<DueRemindersCard onOpen={jest.fn()} />, { wrapper });

    expect(screen.queryByRole('header', { name: 'Lembretes' })).not.toBeOnTheScreen();
  });
});
