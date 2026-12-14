import { render, screen, userEvent } from '@testing-library/react-native';

import { setupRecharges, testVehicle } from './testUtils';
import { ChargeTimer } from './ChargeTimer';

// 20:53 on 13/12, as in the car's screen.
const getNow = () => new Date(2026, 11, 13, 20, 53, 0);

describe('ChargeTimer', () => {
  it('shows when the charge ends on a digital clock', async () => {
    const { wrapper } = await setupRecharges();
    await render(<ChargeTimer getNow={getNow} />, { wrapper });
    const user = userEvent.setup();

    expect(screen.getByLabelText('Digite o tempo restante')).toBeOnTheScreen();
    await user.type(screen.getByLabelText('Horas'), '13');
    await user.type(screen.getByLabelText('Minutos'), '6');

    expect(screen.getByLabelText('A carga termina às 09:59, amanhã')).toBeOnTheScreen();
    expect(screen.getByText('faltam 13h06')).toBeOnTheScreen();
  });

  it('estimates the energy still to go in and its cost at home', async () => {
    const { wrapper } = await setupRecharges({
      vehicle: { ...testVehicle, chargingLossPercent: 10, homePriceCentsPerKwh: 95 },
    });
    await render(<ChargeTimer getNow={getNow} />, { wrapper });

    // 39,4 kWh × 77% ÷ 0,9 = 33,7 kWh at R$ 0,95.
    await userEvent.setup().type(await screen.findByLabelText('Bateria agora (%)'), '23');
    expect(
      await screen.findByText(/^≈ 33,7 kWh da tomada · ≈ R\$\s32,02 com a tarifa de casa$/),
    ).toBeOnTheScreen();
  });
});

describe('ChargeTimer registering', () => {
  it('starts a new recharge with what was typed', async () => {
    const onRegister = jest.fn();
    const { wrapper } = await setupRecharges();
    await render(<ChargeTimer getNow={getNow} onRegister={onRegister} />, { wrapper });
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Horas'), '13');
    await user.type(screen.getByLabelText('Minutos'), '6');
    await user.type(screen.getByLabelText('Bateria agora (%)'), '23');
    await user.press(screen.getByRole('button', { name: 'Registrar esta recarga' }));

    expect(onRegister).toHaveBeenCalledWith({
      startPercent: 23,
      endPercent: 100,
      durationMinutes: 786,
    });
  });
});

describe('ChargeTimer, battery at a time', () => {
  it('says the battery level when unplugging at a chosen time', async () => {
    const { wrapper } = await setupRecharges();
    await render(<ChargeTimer getNow={getNow} />, { wrapper });
    const user = userEvent.setup();

    await user.press(screen.getByRole('radio', { name: '% na hora' }));
    await user.type(screen.getByLabelText('Horas'), '13');
    await user.type(screen.getByLabelText('Minutos'), '6');
    await user.type(screen.getByLabelText('Hora de desligar'), '05:30');
    await user.type(screen.getByLabelText('Bateria agora (%)'), '23');

    // 23% → 100% in 13 h 06; 8 h 37 of it by 05:30: about 73,6%.
    expect(screen.getByLabelText('A bateria fica em 73% às 05:30, amanhã')).toBeOnTheScreen();
    expect(screen.getByText('8h37 carregando')).toBeOnTheScreen();
  });

  it('can use the charging power when the time left is unknown', async () => {
    const { wrapper } = await setupRecharges({
      vehicle: { ...testVehicle, chargingLossPercent: 10 },
    });
    await render(<ChargeTimer getNow={getNow} />, { wrapper });
    const user = userEvent.setup();

    await user.press(await screen.findByRole('radio', { name: '% na hora' }));
    await user.type(screen.getByLabelText('Hora de desligar'), '5h30');
    await user.type(screen.getByLabelText('Bateria agora (%)'), '23');
    await user.type(screen.getByLabelText('Ou a potência (kW), se não souber o tempo'), '2,5');

    expect(
      await screen.findByLabelText('A bateria fica em 72% às 05:30, amanhã'),
    ).toBeOnTheScreen();
  });
});

describe('ChargeTimer, usual target', () => {
  it('starts the target at the level the user usually stops at', async () => {
    const { wrapper } = await setupRecharges({
      recharges: [
        {
          id: 'r1',
          vehicleId: 'v1',
          date: '2026-12-01',
          location: 'home',
          energyKwh: 20,
          costCents: 1800,
          odometerKm: 15200,
          startPercent: 30,
          endPercent: 80,
        },
      ],
    });
    await render(<ChargeTimer getNow={getNow} />, { wrapper });

    expect(await screen.findByDisplayValue('80')).toBeOnTheScreen();
  });
});
