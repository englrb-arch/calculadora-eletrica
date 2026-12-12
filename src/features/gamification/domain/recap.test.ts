import { monthRecap, recapMonths } from './recap';
import type { ScoredRecharge } from './xp';

const r = (id: string, date: string, odometerKm: number, costCents = 2700): ScoredRecharge => ({
  id,
  date,
  odometerKm,
  energyKwh: 30,
  costCents,
  location: 'home',
});

const recharges = [
  r('a', '2026-10-10', 1300, 5400),
  r('b', '2026-11-05', 1600, 2700),
  r('c', '2026-11-20', 2000, 3000),
];

describe('recapMonths', () => {
  it('lists closed months with records, newest first', () => {
    expect(recapMonths({ recharges, expenses: [] }, '2026-12')).toEqual(['2026-11', '2026-10']);
    expect(recapMonths({ recharges, expenses: [] }, '2026-11')).toEqual(['2026-10']);
  });
});

describe('monthRecap', () => {
  it('sums up the month, its best recharge and the change from the month before', () => {
    const recap = monthRecap(
      {
        initialOdometerKm: 1000,
        recharges,
        expenses: [{ date: '2026-11-15', amountCents: 10_000 }],
        reference: { fuelPriceCentsPerLiter: 600, kmPerLiter: 10 },
      },
      '2026-11',
    );

    expect(recap).toMatchObject({
      distanceKm: 700,
      rechargeCount: 2,
      totalCostCents: 15_700,
      energyCostCents: 5700,
      otherCostCents: 10_000,
      // R$ 157 against R$ 54 in October.
      costChangePercent: 191,
      // 20/11: R$ 30 for 400 km = 7,5 cents/km beats 05/11: R$ 27 for 300 km = 9.
      best: { date: '2026-11-20', costPerKmCents: 7.5, distanceKm: 400 },
      // 700 km at R$ 0,60/km = R$ 420 − R$ 57 of energy.
      savedCents: 36_300,
    });
    // 2 recharges × 10 + 1 expense × 5, plus any challenge met.
    expect(recap.xpEarned).toBeGreaterThanOrEqual(25);
    expect(recap.co2Kg).toBeGreaterThan(0);
  });
});
