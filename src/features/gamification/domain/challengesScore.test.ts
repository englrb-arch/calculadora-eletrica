import { completedChallenges, monthChallenges } from './challenges';
import { efficiencyScore } from './score';
import type { ScoredRecharge } from './xp';

const r = (
  id: string,
  date: string,
  odometerKm: number,
  extra: Partial<ScoredRecharge> = {},
): ScoredRecharge => ({
  id,
  date,
  odometerKm,
  energyKwh: 30,
  costCents: 2700,
  location: 'home',
  ...extra,
});

// History: Oct and Nov, 300 km per recharge at 30 kWh (10 kWh/100 km), R$ 54/month.
const history = [
  r('a', '2026-10-05', 1300),
  r('b', '2026-10-20', 1600),
  r('c', '2026-11-05', 1900),
  r('d', '2026-11-20', 2200, { location: 'public', costCents: 5400 }),
];

describe('monthChallenges', () => {
  it('sets reachable targets from the history and tracks the month', () => {
    const recharges = [
      ...history,
      r('e', '2026-12-03', 2520), // 320 km on 30 kWh: 9,4 kWh/100 km
      r('f', '2026-12-08', 2840),
    ];
    const challenges = monthChallenges(
      { initialOdometerKm: 1000, recharges, expenses: [] },
      '2026-12',
      '2026-12-10',
    );
    const byKind = Object.fromEntries(challenges.map((item) => [item.kind, item]));

    // Oct R$ 54, Nov R$ 81: average 67,50 × 0,95 → R$ 70 (rounded up to R$ 10).
    expect(byKind.spend).toMatchObject({ target: 7000, current: 5400 });
    // Projected 54 / 10 days × 31 = R$ 167: off pace.
    expect(byKind.spend?.onTrack).toBe(false);
    // History 10,0 kWh/100 km → target 9,7; the month is at 9,4.
    expect(byKind.consumption).toMatchObject({ target: 9.7, onTrack: true });
    expect(byKind.consumption?.current).toBeCloseTo(9.375, 2);
    // 3 of 4 past recharges at home (75%) → target 80%; this month 100%.
    expect(byKind.homeShare).toMatchObject({ target: 80, current: 100, onTrack: true });
  });

  it('asks for complete data when there is no history to compare', () => {
    const challenges = monthChallenges(
      {
        initialOdometerKm: 1000,
        recharges: [r('a', '2026-12-01', 1300, { location: 'public' })],
        expenses: [],
      },
      '2026-12',
      '2026-12-10',
    );
    expect(challenges.map((item) => item.kind)).toEqual(['completeData']);
  });

  it('uses the monthly budget when set', () => {
    const [spend] = monthChallenges(
      { initialOdometerKm: 1000, recharges: history, expenses: [], budgetCents: 30_000 },
      '2026-12',
      '2026-12-10',
    );
    expect(spend).toMatchObject({ kind: 'spend', target: 30_000, current: 0, onTrack: true });
  });
});

describe('completedChallenges', () => {
  it('counts the challenges met in closed months', () => {
    // November drives 700 km on 60 kWh (8,6 kWh/100 km), beating October's 10,0 → 9,7 target.
    const recharges = [
      r('a', '2026-10-05', 1300),
      r('b', '2026-10-20', 1600),
      r('c', '2026-11-05', 1900),
      r('d', '2026-11-20', 2300),
    ];
    expect(
      completedChallenges({ initialOdometerKm: 1000, recharges, expenses: [] }, '2026-12-10'),
    ).toBeGreaterThanOrEqual(1);
  });
});

describe('efficiencyScore', () => {
  it('grades the last 30 days against the history, with the weakest part', () => {
    const score = efficiencyScore({
      initialOdometerKm: 1000,
      recharges: [...history, r('e', '2026-12-03', 2520), r('f', '2026-12-08', 2840)],
      // The public recharge of 20/11 is out of the 30-day window.
      today: '2026-12-21',
      serviceOnTrack: false,
    });
    expect(score).not.toBeNull();
    const parts = Object.fromEntries(score!.parts.map((part) => [part.part, part.points]));
    // Better consumption than the average, all at home (the cheapest), no panel data,
    // a recent recharge but no service registered.
    expect(parts.consumption).toBeGreaterThan(20);
    expect(parts.price).toBe(30);
    expect(parts.data).toBe(0);
    expect(parts.upToDate).toBe(5);
    expect(score!.weakest).toBe('data');
    expect(score!.total).toBe(score!.parts.reduce((sum, part) => sum + part.points, 0));
  });

  it('needs at least two recharges', () => {
    expect(
      efficiencyScore({
        initialOdometerKm: 0,
        recharges: [r('a', '2026-12-01', 100)],
        today: '2026-12-02',
        serviceOnTrack: true,
      }),
    ).toBeNull();
  });
});
