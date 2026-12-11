import { compareWithCombustion, type CombustionReference } from './combustion';
import {
  computeSummary,
  computeUsageBreakdown,
  type ExpenseEntry,
  type RechargeEntry,
} from './metrics';
import { addDays, type DateRange } from './periods';

/** A short, automatic observation about the user's data, shown at the top of the dashboard. */
export type Insight =
  | {
      kind: 'costPerKm';
      /** Energy cost per km in the last 30 days, compared with everything before. */
      direction: 'lower' | 'higher' | 'same';
      currentCents: number;
      changePercent: number;
    }
  | { kind: 'savings'; savingsCents: number }
  | {
      kind: 'cheapestLocation';
      cheapest: string;
      pricier: string;
      cheapestPriceCents: number;
      pricierPriceCents: number;
      cheaperPercent: number;
    }
  | { kind: 'autonomyTrend'; direction: 'up' | 'down'; changePercent: number };

export type InsightsInput = {
  initialOdometerKm: number;
  recharges: readonly RechargeEntry[];
  expenses: readonly ExpenseEntry[];
  reference: CombustionReference | null;
  /** Change of autonomy over 90 days, when known. */
  autonomyTrendPercent: number | null;
  today: string;
};

/** Days in the "recent" window the insights compare. */
export const recentDays = 30;
/** Minimum distance in each window for a cost per km comparison to mean something. */
export const minInsightDistanceKm = 100;
/** Changes smaller than this (in %) count as "the same". */
const steadyPercent = 3;

/** Up to `limit` insights, most useful first; only those the data supports. */
export function computeInsights(input: InsightsInput, limit = 3): Insight[] {
  const recent: DateRange = { from: addDays(input.today, -(recentDays - 1)), to: input.today };
  const before: DateRange = { from: '0000-01-01', to: addDays(recent.from, -1) };
  const base = {
    initialOdometerKm: input.initialOdometerKm,
    recharges: input.recharges,
    expenses: input.expenses,
  };

  const insights = [
    costPerKmInsight(
      computeSummary({ ...base, range: recent }),
      computeSummary({ ...base, range: before }),
    ),
    savingsInsight(base, recent, input.reference),
    cheapestLocationInsight(input.recharges),
    autonomyInsight(input.autonomyTrendPercent),
  ];
  return insights.filter((insight): insight is Insight => insight !== null).slice(0, limit);
}

function costPerKmInsight(
  recent: ReturnType<typeof computeSummary>,
  before: ReturnType<typeof computeSummary>,
): Insight | null {
  if (recent.distanceKm < minInsightDistanceKm || before.distanceKm < minInsightDistanceKm) {
    return null;
  }
  const current = recent.energyCostPerKmCents;
  const previous = before.energyCostPerKmCents;
  if (current === null || previous === null || previous === 0) return null;
  const changePercent = Math.round(((current - previous) / previous) * 100);
  const direction =
    Math.abs(changePercent) < steadyPercent ? 'same' : changePercent < 0 ? 'lower' : 'higher';
  return {
    kind: 'costPerKm',
    direction,
    currentCents: current,
    changePercent: Math.abs(changePercent),
  };
}

function savingsInsight(
  base: Pick<InsightsInput, 'initialOdometerKm' | 'recharges' | 'expenses'>,
  range: DateRange,
  reference: CombustionReference | null,
): Insight | null {
  if (!reference) return null;
  const summary = computeSummary({ ...base, range });
  if (summary.distanceKm === 0) return null;
  const usage = computeUsageBreakdown({ ...base, range });
  const km = (kind: 'city' | 'highway') => usage.find((row) => row.usage === kind)?.distanceKm ?? 0;
  const { savingsCents } = compareWithCombustion({
    distanceKm: summary.distanceKm,
    cityKm: km('city'),
    highwayKm: km('highway'),
    electricCostCents: summary.energyCostCents,
    reference,
  });
  return savingsCents > 0 ? { kind: 'savings', savingsCents } : null;
}

/** Compares the average price per kWh of the cheapest and the dearest paid location. */
function cheapestLocationInsight(recharges: readonly RechargeEntry[]): Insight | null {
  const byLocation = new Map<string, { kwh: number; cents: number }>();
  for (const recharge of recharges) {
    if (!recharge.location || recharge.location === 'free' || recharge.energyKwh <= 0) continue;
    const totals = byLocation.get(recharge.location) ?? { kwh: 0, cents: 0 };
    totals.kwh += recharge.energyKwh;
    totals.cents += recharge.costCents;
    byLocation.set(recharge.location, totals);
  }
  const prices = [...byLocation.entries()]
    .map(([location, totals]) => ({ location, price: totals.cents / totals.kwh }))
    .sort((a, b) => a.price - b.price);
  const cheapest = prices[0];
  const pricier = prices[prices.length - 1];
  if (!cheapest || !pricier || cheapest === pricier || pricier.price === 0) return null;
  const cheaperPercent = Math.round((1 - cheapest.price / pricier.price) * 100);
  if (cheaperPercent < steadyPercent) return null;
  return {
    kind: 'cheapestLocation',
    cheapest: cheapest.location,
    pricier: pricier.location,
    cheapestPriceCents: cheapest.price,
    pricierPriceCents: pricier.price,
    cheaperPercent,
  };
}

function autonomyInsight(changePercent: number | null): Insight | null {
  if (changePercent === null || Math.abs(changePercent) < 2) return null;
  return {
    kind: 'autonomyTrend',
    direction: changePercent > 0 ? 'up' : 'down',
    changePercent: Math.abs(Math.round(changePercent)),
  };
}
