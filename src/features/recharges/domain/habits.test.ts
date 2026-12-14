import { lastPriceFor, learnHabits } from './habits';
import type { Recharge } from './recharge';

const base = { vehicleId: 'v1', energyKwh: 20, costCents: 1800, odometerKm: 1000 };
const recharges: Recharge[] = [
  { ...base, id: 'a', date: '2026-11-01', location: 'home', chargerType: 'ac', endPercent: 90 },
  {
    ...base,
    id: 'b',
    date: '2026-11-10',
    location: 'public',
    chargerType: 'dc',
    stationName: 'Shopping',
    costCents: 4000,
  },
  {
    ...base,
    id: 'c',
    date: '2026-11-20',
    location: 'public',
    stationName: 'Rodovia',
    costCents: 3600,
  },
  { ...base, id: 'd', date: '2026-12-01', location: 'home', endPercent: 100 },
];

describe('learnHabits', () => {
  const habits = learnHabits(recharges);

  it('remembers the last location and the usual battery target', () => {
    expect(habits.lastLocation).toBe('home');
    expect(habits.lastEndPercent).toBe(100);
  });

  it('remembers the charger type and price per location', () => {
    expect(habits.chargerTypeByLocation).toEqual({ home: 'ac', public: 'dc' });
    // The most recent paid price at each location, per kWh.
    expect(habits.priceByLocation).toEqual({ home: 90, public: 180 });
  });

  it('lists the stations used at each location, most recent first', () => {
    expect(habits.stationsByLocation.public).toEqual(['Rodovia', 'Shopping']);
  });

  it('prefers the price of the station typed, then the location', () => {
    expect(lastPriceFor(habits, 'public', 'shopping')).toBe(200);
    expect(lastPriceFor(habits, 'public', '')).toBe(180);
    expect(lastPriceFor(habits, 'work', '')).toBeUndefined();
  });

  it('knows nothing without recharges', () => {
    expect(learnHabits([])).toEqual({
      lastLocation: undefined,
      lastEndPercent: undefined,
      chargerTypeByLocation: {},
      priceByLocation: {},
      stationsByLocation: {},
      priceByStation: {},
    });
  });
});
