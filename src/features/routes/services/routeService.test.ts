import { createOsmRouteService, RouteServiceError } from './routeService';

function fakeFetch(body: unknown, ok = true) {
  return jest
    .fn()
    .mockResolvedValue({ ok, json: () => Promise.resolve(body) }) as unknown as jest.Mock &
    typeof fetch;
}

describe('createOsmRouteService', () => {
  it('searches places in Brazil, in Portuguese, and names them simply', async () => {
    const fetchFn = fakeFetch([
      {
        place_id: 1,
        lat: '-22.9056',
        lon: '-47.0596',
        name: 'Campinas',
        display_name: 'Campinas, São Paulo, Região Sudeste, Brasil',
        address: { municipality: 'Campinas', state: 'São Paulo' },
      },
      {
        place_id: 2,
        lat: '-22.95',
        lon: '-47.1',
        name: 'Aeroporto de Viracopos',
        display_name: 'Aeroporto de Viracopos, Campinas, São Paulo, Brasil',
        address: { city: 'Campinas', state: 'São Paulo' },
      },
    ]);
    const places = await createOsmRouteService(fetchFn).searchPlaces('Campinas');

    const url = String(fetchFn.mock.calls[0]![0]);
    expect(url).toContain('countrycodes=br');
    expect(url).toContain('q=Campinas');
    expect(places).toEqual([
      { id: '1', name: 'Campinas', detail: 'São Paulo', lat: -22.9056, lon: -47.0596 },
      {
        id: '2',
        name: 'Aeroporto de Viracopos',
        detail: 'Campinas · São Paulo',
        lat: -22.95,
        lon: -47.1,
      },
    ]);
  });

  it('lists a city found twice only once', async () => {
    const city = {
      lat: '-22.9',
      lon: '-47.06',
      name: 'Campinas',
      display_name: 'Campinas, São Paulo, Brasil',
      address: { municipality: 'Campinas', state: 'São Paulo' },
    };
    const places = await createOsmRouteService(
      fakeFetch([
        { ...city, place_id: 1 },
        { ...city, place_id: 2 },
      ]),
    ).searchPlaces('Campinas');
    expect(places.map((place) => place.id)).toEqual(['1']);
  });

  it('gives the driving distance in km and the time in minutes', async () => {
    const fetchFn = fakeFetch({ code: 'Ok', routes: [{ distance: 93_944.6, duration: 4536.7 }] });
    const route = await createOsmRouteService(fetchFn).route(
      { lat: -23.55, lon: -46.63 },
      { lat: -22.9, lon: -47.06 },
    );

    expect(String(fetchFn.mock.calls[0]![0])).toContain('/driving/-46.63,-23.55;-47.06,-22.9');
    expect(route.distanceKm).toBeCloseTo(93.94, 1);
    expect(route.durationMinutes).toBeCloseTo(75.6, 1);
  });

  it('reports a missing route and network problems', async () => {
    await expect(
      createOsmRouteService(fakeFetch({ code: 'NoRoute' })).route(
        { lat: 0, lon: 0 },
        { lat: 1, lon: 1 },
      ),
    ).rejects.toEqual(new RouteServiceError('no_route'));
    const offline = jest
      .fn()
      .mockRejectedValue(new TypeError('Failed to fetch')) as unknown as typeof fetch;
    await expect(createOsmRouteService(offline).searchPlaces('x')).rejects.toEqual(
      new RouteServiceError('network'),
    );
  });
});
