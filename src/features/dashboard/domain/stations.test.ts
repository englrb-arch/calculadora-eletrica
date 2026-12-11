import { computeStationPrices } from './stations';

const base = { date: '2026-12-01', odometerKm: 0 };

describe('computeStationPrices', () => {
  it('averages the price per kWh at each station, cheapest first, ignoring letter case', () => {
    expect(
      computeStationPrices([
        { ...base, energyKwh: 20, costCents: 4000, stationName: 'Posto A' },
        { ...base, energyKwh: 10, costCents: 2600, stationName: 'posto a' },
        { ...base, energyKwh: 30, costCents: 4500, stationName: 'Shopping' },
        { ...base, energyKwh: 30, costCents: 0, stationName: 'Grátis', location: 'free' },
        { ...base, energyKwh: 30, costCents: 2700 },
      ]),
    ).toEqual([
      { name: 'Shopping', recharges: 1, averagePriceCentsPerKwh: 150 },
      { name: 'Posto A', recharges: 2, averagePriceCentsPerKwh: 220 },
    ]);
  });
});
