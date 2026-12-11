import { render, screen, userEvent } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { createRechargeRepository, RechargeRepositoryProvider } from '@/features/recharges';
import { createVehicleRepository, VehicleRepositoryProvider } from '@/features/vehicle';
import { todayIsoDate } from '@/shared/lib/forms/dateInput';
import { createMemoryKeyValueStorage } from '@/shared/lib/storage';
import { createQueryTestWrapper } from '@/shared/testing/createQueryTestWrapper';

import { addDaysIso, addMonths, type Reminder } from '../domain/reminder';
import {
  createReminderRepository,
  ReminderRepositoryProvider,
} from '../services/reminderRepository';
import { DueRemindersCard } from './DueRemindersCard';
import { ReminderEditor } from './ReminderEditor';
import { RemindersDashboard } from './RemindersDashboard';
import { RemindersOverview } from './RemindersOverview';

jest.mock('@/shared/lib/id', () => ({ createId: () => 'new-id' }));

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

describe('RemindersDashboard', () => {
  it('always shows the next service by time and by km', async () => {
    const service: Reminder = {
      id: 's',
      vehicleId: 'v1',
      kind: 'service',
      dueDate: addDaysIso(today, 214),
      dueKm: 20_000,
      repeatMonths: 12,
      repeatKm: 20_000,
    };
    const { wrapper } = await setup([service]);
    await render(<RemindersDashboard onOpen={jest.fn()} onAdd={jest.fn()} />, { wrapper });

    expect(await screen.findByRole('header', { name: 'Próxima Revisão' })).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Por tempo, Faltam 214 dias/)).toBeOnTheScreen();
    // The car is at 10.000 km (its initial odometer).
    expect(
      screen.getByLabelText(/^Por quilometragem, Faltam 10\.000 km, No km 20\.000/),
    ).toBeOnTheScreen();
  });

  it('creates the service right on the dashboard from the days the car shows', async () => {
    const { repositories, wrapper } = await setup([]);
    await render(<RemindersDashboard onOpen={jest.fn()} onAdd={jest.fn()} />, { wrapper });
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText('Faltam (dias)'), '214');
    await user.press(screen.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByLabelText(/^Por tempo, Faltam 214 dias/)).toBeOnTheScreen();
    expect(await repositories.reminders.list()).toEqual([
      expect.objectContaining({
        kind: 'service',
        dueDate: addDaysIso(today, 214),
        repeatMonths: 12,
        repeatKm: 20_000,
      }),
    ]);
  });

  it('updates the service with the numbers the car shows now', async () => {
    const service: Reminder = { id: 's', vehicleId: 'v1', kind: 'service', dueKm: 20_000 };
    const { repositories, wrapper } = await setup([service]);
    await render(<RemindersDashboard onOpen={jest.fn()} onAdd={jest.fn()} />, { wrapper });
    const user = userEvent.setup();

    await user.press(
      await screen.findByRole('button', { name: 'Atualizar com o painel do carro' }),
    );
    await user.type(screen.getByLabelText('Faltam (dias)'), '200');
    await user.type(screen.getByLabelText('Faltam (km)'), '9500');
    await user.press(screen.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByLabelText(/^Por tempo, Faltam 200 dias/)).toBeOnTheScreen();
    expect(await repositories.reminders.list()).toEqual([
      { ...service, dueDate: addDaysIso(today, 200), dueKm: 19_500 },
    ]);
  });
});

describe('ReminderEditor', () => {
  it('turns the days and km left shown by the car into a date and a km', async () => {
    const { repositories, wrapper } = await setup([]);
    await render(<ReminderEditor onDone={jest.fn()} />, { wrapper });
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText('Ou faltam (dias)'), '214');
    await user.type(screen.getByLabelText('Ou faltam (km)'), '12300');
    await user.press(screen.getByRole('button', { name: 'Salvar' }));

    expect(await repositories.reminders.list()).toEqual([
      expect.objectContaining({
        kind: 'service',
        dueDate: addDaysIso(today, 214),
        dueKm: 22_300,
        repeatMonths: 12,
        repeatKm: 20_000,
      }),
    ]);
  });
});
