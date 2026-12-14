import { render, screen, userEvent } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import {
  createExpenseRepository,
  ExpenseRepositoryProvider,
  type Expense,
} from '@/features/expenses';
import {
  createRechargeRepository,
  RechargeRepositoryProvider,
  type Recharge,
} from '@/features/recharges';
import {
  createVehicleRepository,
  VehicleRepositoryProvider,
  type Vehicle,
} from '@/features/vehicle';
import { createMemoryKeyValueStorage } from '@/shared/lib/storage';
import { createQueryTestWrapper } from '@/shared/testing/createQueryTestWrapper';

import type { CombustionReference } from '../domain/combustion';
import {
  CombustionReferenceRepositoryProvider,
  createCombustionReferenceRepository,
} from '../services/combustionReferenceRepository';
import { DashboardOverview } from './DashboardOverview';

jest.mock('@/shared/lib/forms/dateInput', () => ({
  ...jest.requireActual('@/shared/lib/forms/dateInput'),
  todayIsoDate: () => '2026-12-07',
}));

const vehicle: Vehicle = {
  id: 'v1',
  name: 'Geely EX2',
  batteryCapacityKwh: 39.4,
  initialOdometerKm: 1000,
};
const recharges: Recharge[] = [
  {
    id: 'r1',
    vehicleId: 'v1',
    date: '2026-11-10',
    location: 'home',
    energyKwh: 24,
    costCents: 2160,
    odometerKm: 1200,
  },
  {
    id: 'r2',
    vehicleId: 'v1',
    date: '2026-12-02',
    location: 'public',
    energyKwh: 36,
    costCents: 3240,
    odometerKm: 1500,
  },
];
const expenses: Expense[] = [
  { id: 'e1', vehicleId: 'v1', date: '2026-12-01', category: 'maintenance', amountCents: 5000 },
];

async function renderDashboard({
  withVehicle = true,
  withRecharges = true,
  reference = null,
  vehicleOverrides = {},
  recharges: rechargeData = recharges,
}: {
  withVehicle?: boolean;
  withRecharges?: boolean;
  reference?: CombustionReference | null;
  vehicleOverrides?: Partial<Vehicle>;
  recharges?: Recharge[];
} = {}) {
  const storage = createMemoryKeyValueStorage();
  const repositories = {
    vehicle: createVehicleRepository(storage),
    recharges: createRechargeRepository(storage),
    expenses: createExpenseRepository(storage),
    reference: createCombustionReferenceRepository(storage),
  };
  if (withVehicle) await repositories.vehicle.save({ ...vehicle, ...vehicleOverrides });
  if (withRecharges) for (const item of rechargeData) await repositories.recharges.save(item);
  for (const item of expenses) await repositories.expenses.save(item);
  if (reference) await repositories.reference.save(reference);

  const wrapper = createQueryTestWrapper((children: ReactNode) => (
    <VehicleRepositoryProvider value={repositories.vehicle}>
      <RechargeRepositoryProvider value={repositories.recharges}>
        <ExpenseRepositoryProvider value={repositories.expenses}>
          <CombustionReferenceRepositoryProvider value={repositories.reference}>
            {children}
          </CombustionReferenceRepositoryProvider>
        </ExpenseRepositoryProvider>
      </RechargeRepositoryProvider>
    </VehicleRepositoryProvider>
  ));
  const handlers = {
    onAddRecharge: jest.fn(),
    onSetupVehicle: jest.fn(),
    onOpenSettings: jest.fn(),
  };
  await render(<DashboardOverview {...handlers} />, { wrapper });
  return handlers;
}

/** The detailed figures sit behind "Ver todos os números". */
async function openDetails() {
  await userEvent
    .setup()
    .press(await screen.findByRole('button', { name: 'Ver todos os números' }));
}

// Intl separates "R$" from the amount with a non-breaking space.
const money = (text: string) => new RegExp(text.replace('$', '\\$').replace(' ', '\\s'));

describe('DashboardOverview', () => {
  it('asks for the vehicle first when none is registered', async () => {
    const handlers = await renderDashboard({ withVehicle: false });

    await userEvent.setup().press(await screen.findByRole('button', { name: 'Ir para Ajustes' }));

    expect(handlers.onSetupVehicle).toHaveBeenCalled();
  });

  it('invites the first recharge when there is none', async () => {
    const handlers = await renderDashboard({ withRecharges: false });

    await userEvent.setup().press(await screen.findByRole('button', { name: 'Registrar recarga' }));

    expect(handlers.onAddRecharge).toHaveBeenCalled();
  });

  it('shows cost per km, consumption, distance and totals', async () => {
    await renderDashboard();

    // 500 km, 60 kWh, R$ 54,00 of energy and R$ 50,00 of other expenses.
    expect(await screen.findByLabelText(money('Custo total por km, R$ 0,21/km'))).toBeOnTheScreen();
    // Key figures at a glance.
    expect(screen.getByLabelText('Rodados, 500 km, 17,9 km/dia')).toBeOnTheScreen();
    expect(screen.getByLabelText(money('Gasto, R$ 104,00, 2 recargas'))).toBeOnTheScreen();
    expect(screen.getByLabelText('Consumo, 12,0 kWh/100km')).toBeOnTheScreen();
    expect(screen.getByLabelText('Autonomia, 365 km, com 100%')).toBeOnTheScreen();

    await openDetails();
    expect(screen.getByLabelText(money('Energia por km, R$ 0,11/km'))).toBeOnTheScreen();
    expect(
      screen.getByLabelText(/^Consumo médio, 12,0 kWh\/100km, Pelas recargas/),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Km rodados, 500 km')).toBeOnTheScreen();
    expect(screen.getByLabelText(money('Gasto total, R$ 104,00'))).toBeOnTheScreen();
  });

  it('compares city and highway use, and shows the car panel consumption', async () => {
    await renderDashboard({
      recharges: [
        { ...recharges[0]!, usage: 'city', panelDistanceKm: 200, panelConsumptionKwhPer100Km: 11 },
        {
          ...recharges[1]!,
          usage: 'highway',
          panelDistanceKm: 300,
          panelConsumptionKwhPer100Km: 11,
        },
      ],
    });

    // City: 200 km, 24 kWh, R$ 21,60. Highway: 300 km, 36 kWh, R$ 32,40.
    expect(
      await screen.findByLabelText(/Cidade: 12,0 kWh\/100km, R\$\s0,11 por km, 200 km/),
    ).toBeOnTheScreen();
    expect(
      screen.getByLabelText(/Estrada: 12,0 kWh\/100km, R\$\s0,11 por km, 300 km/),
    ).toBeOnTheScreen();
    await openDetails();
    expect(
      screen.getByLabelText(/Consumo médio, 12,0 kWh\/100km, Painel do carro: 11,0/),
    ).toBeOnTheScreen();
  });

  it('explains how to compare city and highway when no use was marked', async () => {
    await renderDashboard();

    expect(await screen.findByText(/Marque o uso \(Cidade, Estrada ou Misto\)/)).toBeOnTheScreen();
  });

  it('measures the charging loss from recharges with charger kWh and battery %', async () => {
    await renderDashboard({
      recharges: [
        // 39,4 kWh × 50% = 19,7 kWh into the battery out of 24 kWh: 17,9% lost.
        { ...recharges[0]!, startPercent: 30, endPercent: 80 },
        recharges[1]!,
      ],
    });

    // Lost: 17,9% of the R$ 21,60 paid at home.
    expect(
      await screen.findByLabelText(/^Casa: 17,9% de perda, 1 recargas medidas, R\$\s3,87 perdidos/),
    ).toBeOnTheScreen();
  });

  it('explains how to measure the charging loss', async () => {
    await renderDashboard();

    expect(
      await screen.findByText(/Para medir, registre recargas com os kWh do carregador/),
    ).toBeOnTheScreen();
  });

  it('shows per-day, monthly and full-charge figures for everything recorded', async () => {
    await renderDashboard();
    await openDetails();

    // 500 km and R$ 104,00 over the 28 days since 10/11/2026.
    expect(
      await screen.findByLabelText('Km por dia, 17,9 km, Média de 28 dias corridos'),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText(money('Custo por dia, R$ 3,71'))).toBeOnTheScreen();
    expect(screen.getByLabelText(/Média mensal, R\$\s113,05/)).toBeOnTheScreen();
    expect(
      screen.getByLabelText(money('Total em recargas, R$ 54,00, 2 recargas')),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText(money('Custo por 100 km, R$ 20,80'))).toBeOnTheScreen();
    // 39,4 kWh ÷ 0,9 × R$ 0,90/kWh paid on average.
    expect(
      screen.getByLabelText(
        /Carga cheia custa, R\$\s39,40, R\$\s0,90\/kWh pago em média, com 10% de perda/,
      ),
    ).toBeOnTheScreen();
  });

  it('recalculates for the period chosen', async () => {
    await renderDashboard();
    await openDetails();
    const user = userEvent.setup();

    await user.press(await screen.findByRole('radio', { name: '7 dias' }));
    expect(
      screen.getByLabelText(money('Total em recargas, R$ 32,40, 1 recargas')),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Km rodados, 300 km')).toBeOnTheScreen();

    await user.press(screen.getByRole('radio', { name: 'Hoje' }));
    expect(screen.getByText(/Sem registros neste período/)).toBeOnTheScreen();
  });

  it('estimates the autonomy on a full battery', async () => {
    await renderDashboard();
    await openDetails();

    // 60 kWh paid − 10% lost = 54 kWh out of the battery over 500 km: 10,8 kWh/100 km.
    expect(
      await screen.findByLabelText('Autonomia média, 365 km, Pelas recargas, sem as perdas'),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Tendência \(90 dias\), —, Precisa de 200 km/)).toBeOnTheScreen();
    expect(
      screen.getByLabelText('dez/2026: 365 km de autonomia, 300 km rodados'),
    ).toBeOnTheScreen();
  });

  it('breaks costs down by month', async () => {
    await renderDashboard();

    expect(
      await screen.findByLabelText(
        /dez\/2026: total R\$\s82,40, energia R\$\s32,40, outros gastos R\$\s50,00, 300 km/,
      ),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText(/nov\/2026: total R\$\s21,60/)).toBeOnTheScreen();
  });

  it('offers to set up the combustion comparison', async () => {
    const handlers = await renderDashboard();

    await userEvent
      .setup()
      .press(await screen.findByRole('button', { name: 'Compare com um carro a combustão' }));

    expect(handlers.onOpenSettings).toHaveBeenCalled();
  });

  it('shows how much was saved compared with a combustion car', async () => {
    await renderDashboard({ reference: { fuelPriceCentsPerLiter: 629, kmPerLiter: 10 } });

    // 500 km at R$ 6,29/L and 10 km/L = R$ 314,50; energy cost R$ 54,00.
    // The headline shows the savings and its share: 260,50 ÷ 314,50 = 83%.
    expect(await screen.findByLabelText(/^Economizou R\$\s260,50$/)).toBeOnTheScreen();
    expect(screen.getByLabelText('83% mais barato')).toBeOnTheScreen();
    expect(screen.getByLabelText(money('Combustão, R$ 0,63/km'))).toBeOnTheScreen();

    await openDetails();
    expect(screen.getByText(money('R$ 314,50'))).toBeOnTheScreen();
    expect(screen.getByText('Você economizou')).toBeOnTheScreen();
  });

  it('compares city and highway km with their own combustion efficiency', async () => {
    await renderDashboard({
      reference: { fuelPriceCentsPerLiter: 600, kmPerLiter: 15, kmPerLiterCity: 10 },
    });
    await openDetails();

    expect(await screen.findByText(/^A combustão: cidade 10,0 km\/L \(\d/)).toBeOnTheScreen();
  });

  it('opens with the car, its last recharge and automatic observations', async () => {
    await renderDashboard({ reference: { fuelPriceCentsPerLiter: 629, kmPerLiter: 10 } });

    expect(await screen.findByRole('header', { name: 'Geely EX2' })).toBeOnTheScreen();
    expect(
      screen.getByText(/^Última recarga (hoje|ontem|há \d+ dias?) · Posto$/),
    ).toBeOnTheScreen();
    expect(
      screen.getByLabelText(/^Economizou R\$\s[\d.,]+ nos últimos 30 dias, comparado à combustão$/),
    ).toBeOnTheScreen();
  });

  it('shows how much of the extra price of the car the savings paid back', async () => {
    // R$ 260,50 saved (see above) of a R$ 1.000,00 difference: 26%.
    await renderDashboard({
      // Bought at the app's initial odometer: nothing to estimate before it.
      reference: {
        fuelPriceCentsPerLiter: 629,
        kmPerLiter: 10,
        carPriceDifferenceCents: 100_000,
        purchaseOdometerKm: 1000,
      },
    });

    expect(
      await screen.findByLabelText('26% da diferença de preço já recuperada'),
    ).toBeOnTheScreen();
    expect(screen.getByText(/^Economizou R\$\s260,50 de R\$\s1\.000,00$/)).toBeOnTheScreen();
  });

  it('estimates the savings of the km driven before the app', async () => {
    // Bought new: the 1.000 km before the app saved about R$ 0,521/km as measured since,
    // R$ 521,00, plus R$ 260,50 recorded = R$ 781,50 of R$ 1.000,00.
    await renderDashboard({
      reference: { fuelPriceCentsPerLiter: 629, kmPerLiter: 10, carPriceDifferenceCents: 100_000 },
    });

    expect(
      await screen.findByLabelText('78% da diferença de preço já recuperada'),
    ).toBeOnTheScreen();
    expect(screen.getByText(/^Registrado no app: R\$\s260,50$/)).toBeOnTheScreen();
    expect(
      screen.getByText(/^Estimado antes do app: R\$\s521,00 \(1\.000 km × R\$\s0,52\/km\)$/),
    ).toBeOnTheScreen();
  });

  it('explains how to estimate the battery health', async () => {
    await renderDashboard();

    expect(
      await screen.findByText(/^Para estimar, informe em recargas seguidas/),
    ).toBeOnTheScreen();
  });

  it('shows this month against the monthly budget', async () => {
    await renderDashboard({ vehicleOverrides: { monthlyBudgetCents: 50_000 } });

    expect(await screen.findByRole('header', { name: 'Orçamento do mês' })).toBeOnTheScreen();
    expect(screen.getByText(/^R\$\s[\d.,]+ de R\$\s500,00$/)).toBeOnTheScreen();
  });

  it('puts the add-recharge action on the dashboard', async () => {
    const handlers = await renderDashboard();

    await userEvent.setup().press(await screen.findByRole('button', { name: 'Registrar recarga' }));

    expect(handlers.onAddRecharge).toHaveBeenCalled();
  });
});
