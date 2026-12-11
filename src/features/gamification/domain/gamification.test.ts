import { computeAchievements, monthsUnderBudget } from './achievements';
import { rankRecharge } from './rechargeRank';
import { levelFor, rechargeXp, totalOf, totalXp, type ScoredRecharge } from './xp';

const recharge = (entry: Partial<ScoredRecharge> & { id: string }): ScoredRecharge => ({
  date: '2026-12-01',
  odometerKm: 1000,
  energyKwh: 30,
  costCents: 2700,
  ...entry,
});

describe('XP', () => {
  it('rewards each detail that makes the numbers more precise', () => {
    expect(totalOf(rechargeXp(recharge({ id: 'a' })))).toBe(10);
    expect(
      totalOf(
        rechargeXp(
          recharge({
            id: 'b',
            startPercent: 20,
            endPercent: 90,
            panelDistanceKm: 250,
            panelConsumptionKwhPer100Km: 12,
            usage: 'city',
            chargerType: 'ac',
            durationMinutes: 300,
          }),
        ),
      ),
    ).toBe(40);
    expect(totalXp([recharge({ id: 'a' })], [{ date: '2026-12-01', amountCents: 100 }])).toBe(15);
  });

  it('turns XP into levels with progress to the next', () => {
    expect(levelFor(0)).toMatchObject({ number: 1, progress: 0, nextXp: 50 });
    expect(levelFor(100)).toMatchObject({ number: 2, floorXp: 50, nextXp: 150, progress: 0.5 });
    expect(levelFor(99_999)).toMatchObject({ number: 10, nextXp: null, progress: 1 });
  });
});

describe('computeAchievements', () => {
  it('unlocks from real data and shows progress for the rest', () => {
    const achievements = computeAchievements({
      recharges: [recharge({ id: 'a', location: 'home' })],
      expenses: [],
      distanceKm: 1250,
      savedCents: 60_000,
      co2Kg: 40,
      serviceOnTrack: true,
      monthsUnderBudget: null,
    });
    const byId = Object.fromEntries(achievements.map((item) => [item.id, item]));

    expect(byId.firstRecharge?.unlocked).toBe(true);
    expect(byId.km1000?.unlocked).toBe(true);
    expect(byId.km5000).toMatchObject({ unlocked: false, current: 1250, target: 5000 });
    expect(byId.saved500?.unlocked).toBe(true);
    expect(byId.co2100).toMatchObject({ unlocked: false, current: 40 });
    expect(byId.serviceOnTrack?.unlocked).toBe(true);
    expect(byId.underBudget?.unlocked).toBe(false);
  });
});

describe('monthsUnderBudget', () => {
  it('counts closed months within the budget, ignoring the current one', () => {
    expect(
      monthsUnderBudget({
        recharges: [
          recharge({ id: 'a', date: '2026-10-05', costCents: 20_000 }),
          recharge({ id: 'b', date: '2026-11-05', costCents: 40_000 }),
          recharge({ id: 'c', date: '2026-12-05', costCents: 1000 }),
        ],
        expenses: [{ date: '2026-10-20', amountCents: 5000 }],
        budgetCents: 30_000,
        currentMonth: '2026-12',
      }),
    ).toBe(1);
  });
});

describe('rankRecharge', () => {
  it('ranks the cost per km against the last 30 days', () => {
    const all = [
      recharge({ id: 'a', date: '2026-11-20', odometerKm: 1300, costCents: 3000 }), // 10/km
      recharge({ id: 'b', date: '2026-11-28', odometerKm: 1600, costCents: 2400 }), // 8/km
      recharge({ id: 'c', date: '2026-12-05', odometerKm: 1900, costCents: 2700 }), // 9/km
    ];
    expect(rankRecharge(all[2]!, all, 1000, '2026-12-05')).toEqual({
      costPerKmCents: 9,
      distanceKm: 300,
      rank: 2,
      rankedCount: 3,
    });
  });

  it('has no rank without distance', () => {
    expect(
      rankRecharge(recharge({ id: 'a' }), [recharge({ id: 'a' })], 1000, '2026-12-01').rank,
    ).toBeNull();
  });
});
