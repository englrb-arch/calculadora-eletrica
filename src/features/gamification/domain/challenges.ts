import { computeSummary } from '@/features/dashboard/model';

import type { ScoredExpense, ScoredRecharge } from './xp';

export type ChallengeKind = 'spend' | 'consumption' | 'homeShare' | 'completeData';

export type Challenge = {
  kind: ChallengeKind;
  /** The goal, in the challenge's unit: cents, kWh/100 km or %. */
  target: number;
  /** Where the month stands now (null when there's not enough data yet). */
  current: number | null;
  /** 0 to 1 towards meeting it (for spending, the share of the budget used). */
  progress: number;
  /** Met so far (spend: projected to stay within the target). */
  onTrack: boolean;
};

export type ChallengeInput = {
  initialOdometerKm: number;
  recharges: readonly ScoredRecharge[];
  expenses: readonly ScoredExpense[];
  budgetCents?: number;
};

/** Points for each challenge met in a closed month. */
export const challengeXp = 25;

const lastDayOf = (month: string) => {
  const [year, monthNumber] = month.split('-').map(Number) as [number, number];
  return new Date(Date.UTC(year, monthNumber, 0)).toISOString().slice(0, 10);
};
const previousMonth = (month: string, back = 1) => {
  const [year, monthNumber] = month.split('-').map(Number) as [number, number];
  return new Date(Date.UTC(year, monthNumber - 1 - back, 1)).toISOString().slice(0, 7);
};
const isComplete = (recharge: ScoredRecharge) =>
  recharge.startPercent !== undefined &&
  recharge.endPercent !== undefined &&
  !!recharge.panelDistanceKm &&
  recharge.panelConsumptionKwhPer100Km !== undefined;
const roundUpTo = (value: number, step: number) => Math.ceil(value / step) * step;

/**
 * The month's challenges, set from the history before it so they are reachable but not trivial.
 * `today` is the last day considered (the month's end for a closed month).
 */
export function monthChallenges(input: ChallengeInput, month: string, today: string): Challenge[] {
  const monthRange = {
    from: `${month}-01`,
    to: today < lastDayOf(month) ? today : lastDayOf(month),
  };
  const before = { from: '0000-01-01', to: previousMonth(month) + '-31' };
  const base = {
    initialOdometerKm: input.initialOdometerKm,
    recharges: input.recharges,
    expenses: input.expenses,
  };
  const now = computeSummary({ ...base, range: monthRange });
  const history = computeSummary({ ...base, range: before });
  const monthRecharges = input.recharges.filter(
    (recharge) => recharge.date >= monthRange.from && recharge.date <= monthRange.to,
  );
  const pastRecharges = input.recharges.filter((recharge) => recharge.date < monthRange.from);
  const challenges: Challenge[] = [];

  // 1. Spending: the budget, or 5% under the average of the last three months with records.
  const pastTotals = [1, 2, 3]
    .map((back) => previousMonth(month, back))
    .map((past) => computeSummary({ ...base, range: { from: `${past}-01`, to: lastDayOf(past) } }))
    .filter((summary) => summary.totalCostCents > 0)
    .map((summary) => summary.totalCostCents);
  const spendTarget =
    input.budgetCents ??
    (pastTotals.length > 0
      ? roundUpTo((pastTotals.reduce((a, b) => a + b, 0) / pastTotals.length) * 0.95, 1000)
      : null);
  if (spendTarget) {
    const days = Number(lastDayOf(month).slice(8));
    const elapsed = Number(monthRange.to.slice(8));
    const projected = (now.totalCostCents / Math.max(1, elapsed)) * days;
    challenges.push({
      kind: 'spend',
      target: spendTarget,
      current: now.totalCostCents,
      progress: Math.min(1, now.totalCostCents / spendTarget),
      onTrack: elapsed >= days ? now.totalCostCents <= spendTarget : projected <= spendTarget,
    });
  }

  // 2. Consumption: 3% better than the history.
  if (history.consumptionKwhPer100Km !== null && history.distanceKm >= 200) {
    const target = Math.floor(history.consumptionKwhPer100Km * 0.97 * 10) / 10;
    const current = now.distanceKm >= 100 ? now.consumptionKwhPer100Km : null;
    challenges.push({
      kind: 'consumption',
      target,
      current,
      progress: current === null ? 0 : Math.min(1, target / current),
      onTrack: current !== null && current <= target,
    });
  }

  // 3. Charging at home (cheaper), or else recording complete data.
  const pastHome = pastRecharges.filter((recharge) => recharge.location === 'home').length;
  if (pastHome > 0) {
    const share = (pastHome / pastRecharges.length) * 100;
    const target = Math.min(90, Math.max(50, roundUpTo(share, 10)));
    const current =
      monthRecharges.length >= 2
        ? (monthRecharges.filter((recharge) => recharge.location === 'home').length /
            monthRecharges.length) *
          100
        : null;
    challenges.push({
      kind: 'homeShare',
      target,
      current,
      progress: current === null ? 0 : Math.min(1, current / target),
      onTrack: current !== null && current >= target,
    });
  } else {
    const current =
      monthRecharges.length > 0
        ? (monthRecharges.filter(isComplete).length / monthRecharges.length) * 100
        : null;
    challenges.push({
      kind: 'completeData',
      target: 100,
      current,
      progress: (current ?? 0) / 100,
      onTrack: current === 100,
    });
  }
  return challenges.slice(0, 3);
}

/** Challenges met in each closed month with records, for the XP. */
export function completedChallenges(input: ChallengeInput, today: string): number {
  const currentMonth = today.slice(0, 7);
  const months = new Set(
    [...input.recharges, ...input.expenses]
      .map((record) => record.date.slice(0, 7))
      .filter((month) => month < currentMonth),
  );
  let count = 0;
  for (const month of months) {
    count += monthChallenges(input, month, lastDayOf(month)).filter((item) => item.onTrack).length;
  }
  return count;
}
