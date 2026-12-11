import { render, screen, userEvent } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { createRechargeRepository, RechargeRepositoryProvider } from '@/features/recharges';
import { createVehicleRepository, VehicleRepositoryProvider } from '@/features/vehicle';
import { createMemoryKeyValueStorage } from '@/shared/lib/storage';
import { createQueryTestWrapper } from '@/shared/testing/createQueryTestWrapper';

import {
  CombustionReferenceRepositoryProvider,
  createCombustionReferenceRepository,
} from '../services/combustionReferenceRepository';
import { TripPlanner } from './TripPlanner';

async function setup() {
  const storage = createMemoryKeyValueStorage();
  const vehicle = createVehicleRepository(storage);
  const recharges = createRechargeRepository(storage);
  const reference = createCombustionReferenceRepository(storage);
  await vehicle.save({
    id: 'v1',
    name: 'EX2',
    batteryCapacityKwh: 40,
    initialOdometerKm: 1000,
    chargingLossPercent: 0,
  });
  // 200 km on the highway for 30 kWh: 15 kWh/100 km. Last recharge ended at 90%.
  await recharges.save({
    id: 'r1',
    vehicleId: 'v1',
    date: '2026-12-01',
    location: 'home',
    energyKwh: 30,
    costCents: 2700,
    odometerKm: 1200,
    usage: 'highway',
    startPercent: 15,
    endPercent: 90,
  });
  const wrapper = createQueryTestWrapper((children: ReactNode) => (
    <VehicleRepositoryProvider value={vehicle}>
      <RechargeRepositoryProvider value={recharges}>
        <CombustionReferenceRepositoryProvider value={reference}>
          {children}
        </CombustionReferenceRepositoryProvider>
      </RechargeRepositoryProvider>
    </VehicleRepositoryProvider>
  ));
  await render(<TripPlanner onSetupVehicle={jest.fn()} />, { wrapper });
}

describe('TripPlanner', () => {
  it('uses the measured highway consumption and the last battery level', async () => {
    await setup();
    const user = userEvent.setup();

    expect(await screen.findByText(/seu consumo na estrada: 15,0 kWh\/100km/)).toBeOnTheScreen();
    await user.type(screen.getByLabelText('Distância (km)'), '100');

    // 15 kWh of 40 = 37,5%: 90% − 37,5% ≈ 53%.
    expect(await screen.findByLabelText(/^Você chega com 53%\. Chega com folga/)).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Custo estimado, R\$\s13,50/)).toBeOnTheScreen();
  });

  it('says how much to charge before a trip that is too long', async () => {
    await setup();
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText('Distância (km)'), '150');
    await user.press(screen.getByRole('radio', { name: 'Ida e volta' }));

    // 300 km use 112,5%: even 100% is not enough, so one DC stop (10% → 80%).
    expect(
      await screen.findByText('Saia com 100% e faça 1 parada de recarga rápida (até 80%)'),
    ).toBeOnTheScreen();
  });
});
