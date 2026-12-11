import { computeChargeSpeed } from './chargeSpeed';

const base = { odometerKm: 0 };

describe('computeChargeSpeed', () => {
  it('averages power and price per charger type', () => {
    const result = computeChargeSpeed([
      {
        ...base,
        date: '2026-12-01',
        energyKwh: 14,
        costCents: 1260,
        chargerType: 'ac',
        durationMinutes: 120,
      },
      {
        ...base,
        date: '2026-12-02',
        energyKwh: 30,
        costCents: 6000,
        chargerType: 'dc',
        durationMinutes: 45,
      },
      { ...base, date: '2026-12-03', energyKwh: 10, costCents: 2000, chargerType: 'dc' },
      { ...base, date: '2026-12-04', energyKwh: 20, costCents: 2000 },
    ]);

    expect(result).toEqual([
      { chargerType: 'ac', sessions: 1, averagePowerKw: 7, averagePriceCentsPerKwh: 90 },
      { chargerType: 'dc', sessions: 2, averagePowerKw: 40, averagePriceCentsPerKwh: 200 },
    ]);
  });

  it('is empty when no type was informed', () => {
    expect(
      computeChargeSpeed([{ ...base, date: '2026-12-01', energyKwh: 5, costCents: 0 }]),
    ).toEqual([]);
  });
});
