import { render, screen, userEvent } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import {
  CombustionReferenceRepositoryProvider,
  createCombustionReferenceRepository,
} from '@/features/dashboard';
import { createExpenseRepository, ExpenseRepositoryProvider } from '@/features/expenses';
import { createRechargeRepository, RechargeRepositoryProvider } from '@/features/recharges';
import { createReminderRepository, ReminderRepositoryProvider } from '@/features/reminders';
import type { Recharge } from '@/features/recharges/model';
import { createVehicleRepository, VehicleRepositoryProvider } from '@/features/vehicle';
import { saveTextFile } from '@/shared/lib/fileExport/saveTextFile';
import { pickTextFile } from '@/shared/lib/fileImport/pickTextFile';
import { createMemoryKeyValueStorage } from '@/shared/lib/storage';
import { createQueryTestWrapper } from '@/shared/testing/createQueryTestWrapper';

import { createBackup } from '../domain/backupFile';
import {
  BackupInfoRepositoryProvider,
  createBackupInfoRepository,
} from '../services/backupInfoRepository';
import { BackupSettings } from './BackupSettings';

jest.mock('@/shared/lib/fileExport/saveTextFile', () => ({ saveTextFile: jest.fn() }));
jest.mock('@/shared/lib/fileImport/pickTextFile', () => ({ pickTextFile: jest.fn() }));

const vehicle = { id: 'v1', name: 'Geely EX2', batteryCapacityKwh: 39.4, initialOdometerKm: 15000 };
const recharge = (id: string, odometerKm: number): Recharge => ({
  id,
  vehicleId: 'v1',
  date: '2026-11-20',
  location: 'home',
  energyKwh: 30,
  costCents: 2700,
  odometerKm,
});

async function setup() {
  const storage = createMemoryKeyValueStorage();
  const repositories = {
    vehicle: createVehicleRepository(storage),
    recharges: createRechargeRepository(storage),
    expenses: createExpenseRepository(storage),
    reference: createCombustionReferenceRepository(storage),
    info: createBackupInfoRepository(storage),
    reminders: createReminderRepository(storage),
  };
  await repositories.vehicle.save(vehicle);
  await repositories.recharges.save(recharge('current', 15200));

  const wrapper = createQueryTestWrapper((children: ReactNode) => (
    <VehicleRepositoryProvider value={repositories.vehicle}>
      <RechargeRepositoryProvider value={repositories.recharges}>
        <ExpenseRepositoryProvider value={repositories.expenses}>
          <CombustionReferenceRepositoryProvider value={repositories.reference}>
            <BackupInfoRepositoryProvider value={repositories.info}>
              <ReminderRepositoryProvider value={repositories.reminders}>
                {children}
              </ReminderRepositoryProvider>
            </BackupInfoRepositoryProvider>
          </CombustionReferenceRepositoryProvider>
        </ExpenseRepositoryProvider>
      </RechargeRepositoryProvider>
    </VehicleRepositoryProvider>
  ));
  await render(<BackupSettings />, { wrapper });
  return { repositories, user: userEvent.setup() };
}

const backupFromFile = createBackup(
  {
    vehicle: { ...vehicle, name: 'EX2 do backup' },
    recharges: [recharge('a', 15300), recharge('b', 15600)],
    expenses: [],
    combustionReference: { fuelPriceCentsPerLiter: 629, kmPerLiter: 10.5 },
    reminders: [{ id: 'm1', vehicleId: 'v1', kind: 'ipva', dueDate: '2027-01-31' }],
  },
  new Date('2026-12-01T12:00:00Z'),
);

describe('BackupSettings', () => {
  beforeEach(() => jest.clearAllMocks());

  it('saves every record to a dated backup file and remembers when', async () => {
    const { user } = await setup();
    expect(await screen.findByText('Você ainda não fez nenhum backup.')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Fazer backup' }));

    expect(await screen.findByText('Backup salvo.')).toBeOnTheScreen();
    const [file] = jest.mocked(saveTextFile).mock.calls[0]!;
    expect(file.fileName).toMatch(/^calculadora-eletrica-backup-\d{4}-\d{2}-\d{2}\.json$/);
    expect(file.mimeType).toBe('application/json');
    expect(JSON.parse(file.content)).toMatchObject({
      app: 'calculadora-eletrica',
      data: { vehicle, recharges: [recharge('current', 15200)], expenses: [] },
    });
    expect(await screen.findByText(/^Último backup: \d{2}\/\d{2}\/\d{4}$/)).toBeOnTheScreen();
  });

  it('restores a backup only after the user confirms', async () => {
    jest.mocked(pickTextFile).mockResolvedValue(backupFromFile);
    const { repositories, user } = await setup();

    await user.press(await screen.findByRole('button', { name: 'Restaurar backup' }));

    expect(await screen.findByText('Backup de 01/12/2026')).toBeOnTheScreen();
    expect(screen.getByText('EX2 do backup · 2 recargas · 0 gastos')).toBeOnTheScreen();
    // The current counts load on their own; wait for them.
    expect(
      await screen.findByText(/substitui todos os dados atuais deste aparelho \(1 recargas/),
    ).toBeOnTheScreen();
    expect(await repositories.recharges.list()).toHaveLength(1);

    await user.press(screen.getByRole('button', { name: 'Substituir meus dados' }));

    expect(await screen.findByText('Dados restaurados.')).toBeOnTheScreen();
    expect((await repositories.recharges.list()).map((item) => item.id)).toEqual(['a', 'b']);
    expect((await repositories.vehicle.get())?.name).toBe('EX2 do backup');
    expect((await repositories.reminders.list()).map((item) => item.kind)).toEqual(['ipva']);
    expect(await repositories.reference.get()).toEqual({
      fuelPriceCentsPerLiter: 629,
      kmPerLiter: 10.5,
    });
  });

  it('changes nothing when the restore is cancelled', async () => {
    jest.mocked(pickTextFile).mockResolvedValue(backupFromFile);
    const { repositories, user } = await setup();

    await user.press(await screen.findByRole('button', { name: 'Restaurar backup' }));
    await user.press(await screen.findByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByText('Backup de 01/12/2026')).not.toBeOnTheScreen();
    expect((await repositories.recharges.list()).map((item) => item.id)).toEqual(['current']);
  });

  it('explains when the chosen file is not a backup', async () => {
    jest.mocked(pickTextFile).mockResolvedValue('{"hello":"world"}');
    const { repositories, user } = await setup();

    await user.press(await screen.findByRole('button', { name: 'Restaurar backup' }));

    expect(
      await screen.findByText('Esse arquivo não é um backup da Calculadora Elétrica.'),
    ).toBeOnTheScreen();
    expect(await repositories.recharges.list()).toHaveLength(1);
  });
});
