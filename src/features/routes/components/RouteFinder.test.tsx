import { render, screen, userEvent } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { getCurrentPosition } from '@/shared/lib/location/currentPosition';
import { createQueryTestWrapper } from '@/shared/testing/createQueryTestWrapper';

import type { Place } from '../domain/place';
import { RouteServiceProvider, type RouteService } from '../services/routeService';
import { RouteFinder } from './RouteFinder';

jest.mock('@/shared/lib/location/currentPosition', () => {
  const actual = jest.requireActual<typeof import('@/shared/lib/location/currentPosition')>(
    '@/shared/lib/location/currentPosition',
  );
  return { ...actual, getCurrentPosition: jest.fn() };
});

const campinas: Place = { id: '1', name: 'Campinas', detail: 'São Paulo', lat: -22.9, lon: -47.06 };
const santos: Place = { id: '2', name: 'Santos', detail: 'São Paulo', lat: -23.96, lon: -46.33 };

function setup() {
  const service: RouteService = {
    searchPlaces: jest.fn(async (query: string) =>
      query.startsWith('Camp') ? [campinas] : [santos],
    ),
    route: jest.fn().mockResolvedValue({ distanceKm: 93.9, durationMinutes: 76 }),
  };
  const wrapper = createQueryTestWrapper((children: ReactNode) => (
    <RouteServiceProvider value={service}>{children}</RouteServiceProvider>
  ));
  const onRoute = jest.fn();
  return { service, wrapper, onRoute };
}

describe('RouteFinder', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(getCurrentPosition).mockResolvedValue({ lat: -23.55, lon: -46.63 });
  });

  it('finds the destination and gets the driving distance from where the user is', async () => {
    const { service, wrapper, onRoute } = setup();
    await render(<RouteFinder onRoute={onRoute} />, { wrapper });
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Para onde?'), 'Campinas');
    await user.press(screen.getByRole('button', { name: 'Buscar' }));
    await user.press(await screen.findByRole('button', { name: 'Campinas, São Paulo' }));

    expect(await screen.findByLabelText('≈ 94 km até Campinas · 1h16 de carro')).toBeOnTheScreen();
    expect(service.route).toHaveBeenCalledWith({ lat: -23.55, lon: -46.63 }, campinas);
    expect(onRoute).toHaveBeenCalledWith({ distanceKm: 93.9, durationMinutes: 76 }, campinas);
  });

  it('can start from another city instead', async () => {
    const { service, wrapper } = setup();
    await render(<RouteFinder onRoute={jest.fn()} />, { wrapper });
    const user = userEvent.setup();

    await user.press(screen.getByRole('radio', { name: 'Outra cidade' }));
    await user.type(screen.getByLabelText('Para onde?'), 'Campinas');
    await user.press(screen.getAllByRole('button', { name: 'Buscar' })[0]!);
    await user.press(await screen.findByRole('button', { name: 'Campinas, São Paulo' }));

    await user.type(screen.getByLabelText('Cidade de partida'), 'Santos');
    await user.press(screen.getByRole('button', { name: 'Buscar' }));
    await user.press(await screen.findByRole('button', { name: 'Santos, São Paulo' }));

    expect(await screen.findByText(/^≈ 94 km até Campinas/)).toBeOnTheScreen();
    expect(service.route).toHaveBeenCalledWith(santos, campinas);
    expect(getCurrentPosition).not.toHaveBeenCalled();
  });

  it('explains when the location is not allowed', async () => {
    const { CurrentPositionError } = jest.requireActual<
      typeof import('@/shared/lib/location/currentPosition')
    >('@/shared/lib/location/currentPosition');
    jest.mocked(getCurrentPosition).mockRejectedValue(new CurrentPositionError('denied'));
    const { wrapper } = setup();
    await render(<RouteFinder onRoute={jest.fn()} />, { wrapper });
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Para onde?'), 'Campinas');
    await user.press(screen.getByRole('button', { name: 'Buscar' }));
    await user.press(await screen.findByRole('button', { name: 'Campinas, São Paulo' }));

    expect(await screen.findByText(/^Sem permissão de localização/)).toBeOnTheScreen();
  });
});
