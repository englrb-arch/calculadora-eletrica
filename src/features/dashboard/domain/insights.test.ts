import type { RechargeEntry } from './metrics';
import { computeInsights } from './insights';

const today = '2026-12-10';
const base = {
  initialOdometerKm: 0,
  expenses: [],
  reference: null,
  autonomyTrendPercent: null,
  today,
};

// Before the last 30 days: 300 km for R$ 30 (R$ 0,10/km). Recent: 300 km for R$ 24 (R$ 0,08/km).
const recharges: RechargeEntry[] = [
  { date: '2026-10-01', odometerKm: 300, energyKwh: 40, costCents: 3000, location: 'public' },
  { date: '2026-12-01', odometerKm: 600, energyKwh: 40, costCents: 2400, location: 'home' },
];

describe('computeInsights', () => {
  it('compares the recent cost per km with the history', () => {
    expect(computeInsights({ ...base, recharges })[0]).toEqual({
      kind: 'costPerKm',
      direction: 'lower',
      currentCents: 8,
      changePercent: 20,
    });
  });

  it('calls small changes steady', () => {
    const steady = recharges.map((recharge) => ({ ...recharge, costCents: 3000 }));
    expect(computeInsights({ ...base, recharges: steady })[0]).toMatchObject({
      kind: 'costPerKm',
      direction: 'same',
    });
  });

  it('needs enough distance in both windows', () => {
    const short = [
      { ...recharges[0]!, odometerKm: 50 },
      { ...recharges[1]!, odometerKm: 100 },
    ];
    expect(computeInsights({ ...base, recharges: short }).map((i) => i.kind)).not.toContain(
      'costPerKm',
    );
  });

  it('reports the savings of the last 30 days against a combustion car', () => {
    // 300 km at R$ 6,00/L and 12 km/L = R$ 150,00; energy R$ 24,00.
    const insights = computeInsights({
      ...base,
      recharges,
      reference: { fuelPriceCentsPerLiter: 600, kmPerLiter: 12 },
    });
    expect(insights[1]).toEqual({ kind: 'savings', savingsCents: 12600 });
  });

  it('points out the cheapest place to charge', () => {
    // Home R$ 0,60/kWh vs public R$ 0,75/kWh: 20% cheaper.
    expect(computeInsights({ ...base, recharges })).toContainEqual({
      kind: 'cheapestLocation',
      cheapest: 'home',
      pricier: 'public',
      cheapestPriceCents: 60,
      pricierPriceCents: 75,
      cheaperPercent: 20,
    });
  });

  it('mentions a clear autonomy trend and keeps at most three insights', () => {
    const insights = computeInsights({
      ...base,
      recharges,
      reference: { fuelPriceCentsPerLiter: 600, kmPerLiter: 12 },
      autonomyTrendPercent: -4.4,
    });
    expect(insights).toHaveLength(3);
    expect(computeInsights({ ...base, recharges: [], autonomyTrendPercent: -4.4 })).toEqual([
      { kind: 'autonomyTrend', direction: 'down', changePercent: 4 },
    ]);
  });

  it('says nothing without enough data', () => {
    expect(computeInsights({ ...base, recharges: [] })).toEqual([]);
  });
});
