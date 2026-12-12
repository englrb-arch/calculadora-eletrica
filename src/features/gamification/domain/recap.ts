import {
  co2AvoidedKg,
  compareWithCombustion,
  computeSummary,
  computeUsageBreakdown,
  type CombustionReference,
} from '@/features/dashboard/model';

import { challengeXp, monthChallenges } from './challenges';
import { expenseXp, rechargeXp, totalOf, type ScoredExpense, type ScoredRecharge } from './xp';

export type MonthRecap = {
  month: string;
  distanceKm: number;
  rechargeCount: number;
  totalCostCents: number;
  energyCostCents: number;
  otherCostCents: number;
  costPerKmCents: number | null;
  consumptionKwhPer100Km: number | null;
  /** Total cost change against the previous month, in %; null without it. */
  costChangePercent: number | null;
  /** The recharge with the lowest energy cost per km in the month. */
  best: { date: string; costPerKmCents: number; distanceKm: number } | null;
  savedCents: number | null;
  co2Kg: number | null;
  xpEarned: number;
  challengesMet: number;
  challengesTotal: number;
};

export type RecapInput = {
  initialOdometerKm: number;
  recharges: readonly ScoredRecharge[];
  expenses: readonly ScoredExpense[];
  reference: CombustionReference | null;
  budgetCents?: number;
};

const lastDayOf = (month: string) => {
  const [year, monthNumber] = month.split('-').map(Number) as [number, number];
  return new Date(Date.UTC(year, monthNumber, 0)).toISOString().slice(0, 10);
};
export const previousMonth = (month: string) => {
  const [year, monthNumber] = month.split('-').map(Number) as [number, number];
  return new Date(Date.UTC(year, monthNumber - 2, 1)).toISOString().slice(0, 7);
};

/** Months with any record, newest first, before the given one (closed months). */
export function recapMonths(
  input: Pick<RecapInput, 'recharges' | 'expenses'>,
  before: string,
): string[] {
  return [
    ...new Set(
      [...input.recharges, ...input.expenses]
        .map((record) => record.date.slice(0, 7))
        .filter((month) => month < before),
    ),
  ].sort((a, b) => b.localeCompare(a));
}

/** Everything a month's recap shows, from the records. */
export function monthRecap(input: RecapInput, month: string): MonthRecap {
  const range = { from: `${month}-01`, to: lastDayOf(month) };
  const base = {
    initialOdometerKm: input.initialOdometerKm,
    recharges: input.recharges,
    expenses: input.expenses,
  };
  const summary = computeSummary({ ...base, range });
  const previous = computeSummary({
    ...base,
    range: { from: `${previousMonth(month)}-01`, to: lastDayOf(previousMonth(month)) },
  });

  // Best recharge: lowest energy cost per km since the one before it.
  const sorted = [...input.recharges].sort(
    (a, b) => a.date.localeCompare(b.date) || a.odometerKm - b.odometerKm,
  );
  let previousKm = input.initialOdometerKm;
  let best: MonthRecap['best'] = null;
  for (const recharge of sorted) {
    const distance = Math.max(0, recharge.odometerKm - previousKm);
    previousKm = Math.max(previousKm, recharge.odometerKm);
    if (distance <= 0 || recharge.date < range.from || recharge.date > range.to) continue;
    const costPerKm = recharge.costCents / distance;
    if (!best || costPerKm < best.costPerKmCents) {
      best = { date: recharge.date, costPerKmCents: costPerKm, distanceKm: distance };
    }
  }

  let savedCents: number | null = null;
  let co2Kg: number | null = null;
  if (input.reference && summary.distanceKm > 0) {
    const usage = computeUsageBreakdown({ ...base, range });
    const km = (kind: 'city' | 'highway') =>
      usage.find((row) => row.usage === kind)?.distanceKm ?? 0;
    const comparison = compareWithCombustion({
      distanceKm: summary.distanceKm,
      cityKm: km('city'),
      highwayKm: km('highway'),
      electricCostCents: summary.energyCostCents,
      reference: input.reference,
    });
    savedCents = comparison.savingsCents;
    co2Kg = co2AvoidedKg({ liters: comparison.liters, gridKwh: summary.energyKwh });
  }

  const inMonth = (date: string) => date >= range.from && date <= range.to;
  const challenges = monthChallenges({ ...base, budgetCents: input.budgetCents }, month, range.to);
  const challengesMet = challenges.filter((item) => item.onTrack).length;
  const xpEarned =
    input.recharges
      .filter((recharge) => inMonth(recharge.date))
      .reduce((sum, recharge) => sum + totalOf(rechargeXp(recharge)), 0) +
    input.expenses.filter((expense) => inMonth(expense.date)).length * expenseXp +
    challengesMet * challengeXp;

  return {
    month,
    distanceKm: summary.distanceKm,
    rechargeCount: summary.rechargeCount,
    totalCostCents: summary.totalCostCents,
    energyCostCents: summary.energyCostCents,
    otherCostCents: summary.otherExpensesCents,
    costPerKmCents: summary.totalCostPerKmCents,
    consumptionKwhPer100Km: summary.consumptionKwhPer100Km,
    costChangePercent:
      previous.totalCostCents > 0
        ? Math.round((summary.totalCostCents / previous.totalCostCents - 1) * 100)
        : null,
    best,
    savedCents,
    co2Kg,
    xpEarned,
    challengesMet,
    challengesTotal: challenges.length,
  };
}
