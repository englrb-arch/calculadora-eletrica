import { render, screen, userEvent } from '@testing-library/react-native';

import { PanelReaderError, type PanelReader } from '@/features/panelPhoto/services/panelReader';

import type { Recharge } from '../domain/recharge';
import { RechargeEditor } from './RechargeEditor';
import { setupRecharges, testVehicle } from './testUtils';

jest.mock('@/shared/lib/id', () => ({ createId: () => 'new-id' }));
jest.mock('@/shared/lib/photo/pickPhoto', () => ({
  pickPhoto: jest.fn().mockResolvedValue({ base64: 'Zm90bw==', mediaType: 'image/jpeg' }),
}));

const photoReader = (read: PanelReader['read']): PanelReader => ({ enabled: true, read });
const readingFromPhoto = {
  isTripScreen: true,
  distanceKm: 199,
  consumptionKwhPer100Km: 13.5,
  averageSpeedKmh: 56,
  acPercent: 1,
};

const existing: Recharge = {
  id: 'r1',
  vehicleId: 'v1',
  date: '2026-11-20',
  location: 'home',
  energyKwh: 30,
  costCents: 2700,
  odometerKm: 15200,
};

async function renderEditor(
  options: Parameters<typeof setupRecharges>[0] & { rechargeId?: string } = {},
) {
  const { wrapper, rechargeRepository } = await setupRecharges(options);
  const onDone = jest.fn();
  await render(<RechargeEditor rechargeId={options.rechargeId} onDone={onDone} />, { wrapper });
  await screen.findByLabelText('Data');
  return { onDone, rechargeRepository, user: userEvent.setup() };
}

describe('RechargeEditor', () => {
  it('records a new recharge paid by total amount', async () => {
    const { onDone, rechargeRepository, user } = await renderEditor();

    await user.clear(screen.getByLabelText('Data'));
    await user.type(screen.getByLabelText('Data'), '02122026');
    await user.type(screen.getByLabelText('Energia (kWh)'), '30,5');
    await user.type(screen.getByLabelText('Valor pago (R$)'), '27,45');
    await user.clear(screen.getByLabelText('Odômetro (km)'));
    await user.type(screen.getByLabelText('Odômetro (km)'), '15.300');
    await user.press(screen.getByRole('button', { name: 'Salvar' }));

    expect(await rechargeRepository.list()).toEqual([
      {
        id: 'new-id',
        vehicleId: 'v1',
        date: '2026-12-02',
        location: 'home',
        energyKwh: 30.5,
        costCents: 2745,
        odometerKm: 15300,
      },
    ]);
    expect(onDone).toHaveBeenCalled();
  });

  it('computes the cost from the price per kWh', async () => {
    const { rechargeRepository, user } = await renderEditor();

    await user.type(screen.getByLabelText('Energia (kWh)'), '20');
    await user.press(screen.getByRole('radio', { name: 'Preço por kWh' }));
    await user.type(screen.getByLabelText('Preço por kWh (R$)'), '2,39');
    await user.clear(screen.getByLabelText('Odômetro (km)'));
    await user.type(screen.getByLabelText('Odômetro (km)'), '15300');
    await user.press(screen.getByRole('radio', { name: 'Posto' }));
    await user.press(screen.getByRole('button', { name: 'Salvar' }));

    const [saved] = await rechargeRepository.list();
    expect(saved).toMatchObject({ location: 'public', costCents: 4780 });
  });

  it('hides the cost for a free recharge and saves it as zero', async () => {
    const { rechargeRepository, user } = await renderEditor();

    await user.press(screen.getByRole('radio', { name: 'Grátis' }));
    expect(screen.queryByLabelText('Valor pago (R$)')).not.toBeOnTheScreen();
    await user.type(screen.getByLabelText('Energia (kWh)'), '10');
    await user.clear(screen.getByLabelText('Odômetro (km)'));
    await user.type(screen.getByLabelText('Odômetro (km)'), '15300');
    await user.press(screen.getByRole('button', { name: 'Salvar' }));

    const [saved] = await rechargeRepository.list();
    expect(saved).toMatchObject({ location: 'free', costCents: 0 });
  });

  it('records a recharge informed by battery percentage, showing the estimate', async () => {
    const { rechargeRepository, user } = await renderEditor();

    await user.press(screen.getByRole('radio', { name: 'Pela % da bateria' }));
    expect(screen.queryByLabelText('Energia (kWh)')).not.toBeOnTheScreen();
    // Priced per kWh by default: the total is rarely known without a charger reading.
    expect(screen.getByRole('radio', { name: 'Preço por kWh' })).toBeChecked();
    await user.type(screen.getByLabelText('Bateria antes (%)'), '36');
    await user.type(screen.getByLabelText('Bateria depois (%)'), '50');

    expect(screen.getByText('39,4 kWh × (50% − 36%) = 5,5 kWh na bateria')).toBeOnTheScreen();
    expect(screen.getByText('≈ 6,1 kWh da tomada (perda estimada de 10%)')).toBeOnTheScreen();

    await user.type(screen.getByLabelText('Preço por kWh (R$)'), '0,90');
    await user.clear(screen.getByLabelText('Odômetro (km)'));
    await user.type(screen.getByLabelText('Odômetro (km)'), '15300');
    await user.press(screen.getByRole('button', { name: 'Salvar' }));

    const [saved] = await rechargeRepository.list();
    expect(saved).toMatchObject({
      energyKwh: 6.13,
      energySource: 'batteryEstimate',
      startPercent: 36,
      endPercent: 50,
      costCents: 552,
    });
  });

  it('uses the charging loss set for the vehicle', async () => {
    await renderEditor({ vehicle: { ...testVehicle, chargingLossPercent: 20 } });

    await userEvent.setup().press(screen.getByRole('radio', { name: 'Pela % da bateria' }));
    await userEvent.setup().type(screen.getByLabelText('Bateria antes (%)'), '36');
    await userEvent.setup().type(screen.getByLabelText('Bateria depois (%)'), '50');

    // 5,52 kWh ÷ 0,8 = 6,9 kWh.
    expect(screen.getByText('≈ 6,9 kWh da tomada (perda estimada de 20%)')).toBeOnTheScreen();
  });

  it('uses the loss measured at home once two recharges measured it', async () => {
    // Each: 40 kWh × 50% = 20 kWh into the battery out of 25 kWh from the charger: 20% lost.
    const measured = (id: string, odometerKm: number): Recharge => ({
      ...existing,
      id,
      energyKwh: 25,
      odometerKm,
      startPercent: 20,
      endPercent: 70,
    });
    await renderEditor({
      vehicle: { ...testVehicle, batteryCapacityKwh: 40 },
      recharges: [measured('a', 15100), measured('b', 15200)],
    });
    const user = userEvent.setup();

    await user.press(screen.getByRole('radio', { name: 'Pela % da bateria' }));
    await user.type(screen.getByLabelText('Bateria antes (%)'), '36');
    await user.type(screen.getByLabelText('Bateria depois (%)'), '50');

    // 40 kWh × 14% = 5,6 kWh; ÷ 0,8 = 7 kWh.
    expect(screen.getByText('≈ 7,0 kWh da tomada (perda medida em casa: 20%)')).toBeOnTheScreen();
  });

  it('starts a new recharge the same way the last one informed energy', async () => {
    await renderEditor({
      recharges: [
        { ...existing, energySource: 'batteryEstimate', startPercent: 20, endPercent: 80 },
      ],
    });

    expect(screen.getByRole('radio', { name: 'Pela % da bateria' })).toBeChecked();
  });

  it('saves the car panel figures, suggesting the use from the average speed', async () => {
    const { rechargeRepository, user } = await renderEditor();

    await user.type(screen.getByLabelText('Energia (kWh)'), '30');
    await user.type(screen.getByLabelText('Valor pago (R$)'), '27');
    await user.clear(screen.getByLabelText('Odômetro (km)'));
    await user.type(screen.getByLabelText('Odômetro (km)'), '15300');
    await user.type(screen.getByLabelText('Km rodados'), '199,0');
    await user.type(screen.getByLabelText('Consumo (kWh/100km)'), '13,5');
    await user.type(screen.getByLabelText('Velocidade média (km/h)'), '57');
    await user.type(screen.getByLabelText('Ar-condicionado (%)'), '1');

    expect(screen.getByRole('radio', { name: 'Misto' })).toBeChecked();
    expect(screen.getByText(/Sugerido pela velocidade média de 57 km\/h/)).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Salvar' }));

    const [saved] = await rechargeRepository.list();
    expect(saved).toMatchObject({
      usage: 'mixed',
      panelDistanceKm: 199,
      panelConsumptionKwhPer100Km: 13.5,
      panelAverageSpeedKmh: 57,
      panelAcPercent: 1,
    });
  });

  it('keeps the use the user picked when the speed changes', async () => {
    const { user } = await renderEditor();

    await user.press(screen.getByRole('radio', { name: 'Estrada' }));
    await user.type(screen.getByLabelText('Velocidade média (km/h)'), '30');

    expect(screen.getByRole('radio', { name: 'Estrada' })).toBeChecked();
  });

  it('lets the use be cleared', async () => {
    const { user } = await renderEditor();

    await user.press(screen.getByRole('radio', { name: 'Cidade' }));
    await user.press(screen.getByRole('radio', { name: 'Cidade' }));

    expect(screen.getByRole('radio', { name: 'Cidade' })).not.toBeChecked();
  });

  it('fills the car panel figures from a photo of the trip screen', async () => {
    const read = jest.fn().mockResolvedValue(readingFromPhoto);
    const { user } = await renderEditor({ panelReader: photoReader(read), accessCode: 'segredo' });

    await user.press(await screen.findByRole('button', { name: 'Preencher pela foto' }));

    expect(await screen.findByText(/Valores lidos da foto/)).toBeOnTheScreen();
    expect(read).toHaveBeenCalledWith({ base64: 'Zm90bw==', mediaType: 'image/jpeg' }, 'segredo');
    expect(screen.getByLabelText('Km rodados')).toHaveDisplayValue('199');
    expect(screen.getByLabelText('Consumo (kWh/100km)')).toHaveDisplayValue('13,5');
    expect(screen.getByLabelText('Velocidade média (km/h)')).toHaveDisplayValue('56');
    expect(screen.getByLabelText('Ar-condicionado (%)')).toHaveDisplayValue('1');
    expect(screen.getByRole('radio', { name: 'Misto' })).toBeChecked();
  });

  it('explains a failed photo reading', async () => {
    const read = jest.fn().mockRejectedValue(new PanelReaderError('invalid_access_code'));
    const { user } = await renderEditor({ panelReader: photoReader(read), accessCode: 'errado' });

    await user.press(await screen.findByRole('button', { name: 'Preencher pela foto' }));

    expect(
      await screen.findByText('Código de acesso inválido. Confira em Ajustes.'),
    ).toBeOnTheScreen();
  });

  it('asks for the access code before reading photos', async () => {
    await renderEditor({ panelReader: photoReader(jest.fn()) });

    expect(await screen.findByText(/informe o código de acesso em Ajustes/)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Preencher pela foto' })).not.toBeOnTheScreen();
  });

  it('hides reading by photo when the app has no photo reader', async () => {
    await renderEditor();

    expect(screen.queryByRole('button', { name: 'Preencher pela foto' })).not.toBeOnTheScreen();
  });

  it('refuses an odometer below an earlier recharge, explaining the limit', async () => {
    const { onDone, rechargeRepository, user } = await renderEditor({ recharges: [existing] });

    await user.clear(screen.getByLabelText('Data'));
    await user.type(screen.getByLabelText('Data'), '01122026');
    await user.type(screen.getByLabelText('Energia (kWh)'), '10');
    await user.type(screen.getByLabelText('Valor pago (R$)'), '9');
    await user.clear(screen.getByLabelText('Odômetro (km)'));
    await user.type(screen.getByLabelText('Odômetro (km)'), '15100');
    await user.press(screen.getByRole('button', { name: 'Salvar' }));

    expect(
      await screen.findByText('Uma recarga anterior já registrou 15.200 km.'),
    ).toBeOnTheScreen();
    expect(await rechargeRepository.list()).toEqual([existing]);
    expect(onDone).not.toHaveBeenCalled();
  });

  it('edits an existing recharge, keeping its id', async () => {
    const { rechargeRepository, user } = await renderEditor({
      recharges: [existing],
      rechargeId: 'r1',
    });

    expect(screen.getByDisplayValue('27,00')).toBeOnTheScreen();
    await user.clear(screen.getByLabelText('Valor pago (R$)'));
    await user.type(screen.getByLabelText('Valor pago (R$)'), '30');
    await user.press(screen.getByRole('button', { name: 'Salvar' }));

    expect(await rechargeRepository.list()).toEqual([{ ...existing, costCents: 3000 }]);
  });

  it('deletes a recharge only after confirmation', async () => {
    const { onDone, rechargeRepository, user } = await renderEditor({
      recharges: [existing],
      rechargeId: 'r1',
    });

    await user.press(screen.getByRole('button', { name: 'Excluir recarga' }));
    expect(await rechargeRepository.list()).toHaveLength(1);
    await user.press(screen.getByRole('button', { name: 'Confirmar exclusão' }));

    expect(await rechargeRepository.list()).toEqual([]);
    expect(onDone).toHaveBeenCalled();
  });

  it('says so when the recharge no longer exists', async () => {
    const { wrapper } = await setupRecharges();
    await render(<RechargeEditor rechargeId="missing" onDone={jest.fn()} />, { wrapper });

    expect(await screen.findByText('Esta recarga não existe mais.')).toBeOnTheScreen();
  });

  it('starts at the last odometer and fills it from the km driven', async () => {
    const { rechargeRepository, user } = await renderEditor({ recharges: [existing] });

    const odometer = screen.getByLabelText('Odômetro (km)');
    expect(odometer).toHaveDisplayValue('15200');
    expect(screen.getByText(/^Mesmo odômetro da última recarga \(15\.200 km\)/)).toBeOnTheScreen();

    await user.type(screen.getByLabelText('Rodei desde a última (km)'), '280');
    expect(odometer).toHaveDisplayValue('15480');

    await user.type(screen.getByLabelText('Energia (kWh)'), '30');
    await user.type(screen.getByLabelText('Valor pago (R$)'), '27');
    await user.press(screen.getByRole('button', { name: 'Salvar' }));

    expect((await rechargeRepository.list()).map((item) => item.odometerKm)).toContain(15480);
  });

  it('shows the km driven when the odometer is typed', async () => {
    const { user } = await renderEditor({ recharges: [existing] });

    await user.clear(screen.getByLabelText('Odômetro (km)'));
    await user.type(screen.getByLabelText('Odômetro (km)'), '15350');

    expect(screen.getByLabelText('Rodei desde a última (km)')).toHaveDisplayValue('150');
  });

  it('fills the odometer from the car panel km while it is still the last one', async () => {
    const { user } = await renderEditor({ recharges: [existing] });

    await user.type(screen.getByLabelText('Km rodados'), '312,4');

    expect(screen.getByLabelText('Odômetro (km)')).toHaveDisplayValue('15512');
    expect(screen.getByText(/^Calculado pelos km do painel/)).toBeOnTheScreen();
  });

  it('starts from the charge timer in battery % mode', async () => {
    const { wrapper } = await setupRecharges();
    await render(
      <RechargeEditor
        onDone={jest.fn()}
        draft={{ startPercent: 23, endPercent: 100, durationMinutes: 786 }}
      />,
      { wrapper },
    );

    expect(await screen.findByLabelText('Bateria antes (%)')).toHaveDisplayValue('23');
    expect(screen.getByLabelText('Bateria depois (%)')).toHaveDisplayValue('100');
    expect(screen.getByLabelText('Tempo de carga')).toHaveDisplayValue('13h06');
    expect(screen.getByRole('radio', { name: 'Pela % da bateria' })).toBeChecked();
  });

  it('fills a new recharge with the usual location, charger, station and price', async () => {
    const atStation: Recharge = {
      ...existing,
      id: 'p1',
      location: 'public',
      chargerType: 'dc',
      stationName: 'Shopping',
      energyKwh: 20,
      costCents: 3640,
    };
    const { user } = await renderEditor({ recharges: [atStation] });

    // Where and how the last recharge was made.
    expect(screen.getByRole('radio', { name: 'Posto' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'DC (rápido)' })).toBeChecked();

    await user.press(screen.getByRole('button', { name: 'Usar o posto Shopping' }));
    expect(screen.getByLabelText('Nome do posto ou carregador')).toHaveDisplayValue('Shopping');

    // R$ 36,40 for 20 kWh = R$ 1,82/kWh.
    await user.press(
      screen.getByRole('button', { name: /^Usar o último preço daqui: R\$\s1,82\/kWh$/ }),
    );
    expect(screen.getByRole('radio', { name: 'Preço por kWh' })).toBeChecked();
    expect(screen.getByLabelText('Preço por kWh (R$)')).toHaveDisplayValue('1,82');
  });

  it('switches the charger type with the location', async () => {
    const recharges: Recharge[] = [
      { ...existing, id: 'h1', date: '2026-11-01', chargerType: 'ac' },
      {
        ...existing,
        id: 'p1',
        date: '2026-11-10',
        odometerKm: 15300,
        location: 'public',
        chargerType: 'dc',
      },
    ];
    const { user } = await renderEditor({ recharges });

    expect(screen.getByRole('radio', { name: 'DC (rápido)' })).toBeChecked();
    await user.press(screen.getByRole('radio', { name: 'Casa' }));
    expect(screen.getByRole('radio', { name: 'AC (lento)' })).toBeChecked();
  });
});
