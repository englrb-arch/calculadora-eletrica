import { render, screen, userEvent } from '@testing-library/react-native';
import { Linking } from 'react-native';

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

describe('ChargeTimer reminders and registering', () => {
  it('creates a calendar reminder at the end time', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const { wrapper } = await setupRecharges();
    await render(<ChargeTimer getNow={getNow} />, { wrapper });
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Horas'), '2');
    await user.press(screen.getByRole('button', { name: 'Lembrete no Google Agenda' }));

    const url = new URL(String(open.mock.calls[0]![0]));
    expect(url.hostname).toBe('calendar.google.com');
    // 20:53 + 2 h = 22:53 local time.
    const start = url.searchParams.get('dates')!.split('/')[0]!;
    expect(
      new Date(
        start.replace(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/, '$1-$2-$3T$4:$5:$6Z'),
      ).getHours(),
    ).toBe(22);
  });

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
