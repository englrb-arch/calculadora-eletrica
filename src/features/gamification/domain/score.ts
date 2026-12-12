import { computeSummary } from '@/features/dashboard/model';

import type { ScoredRecharge } from './xp';

export type ScorePart = 'consumption' | 'price' | 'data' | 'upToDate';

export type EfficiencyScore = {
  /** 0 to 100. */
  total: number;
  parts: { part: ScorePart; points: number; max: number }[];
  /** The part with the most points left to gain, for a tip. */
  weakest: ScorePart;
};

export type ScoreInput = {
  initialOdometerKm: number;
  recharges: readonly ScoredRecharge[];
  today: string;
  /** True when the next service is registered and not late. */
  serviceOnTrack: boolean;
};

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
const addDays = (date: string, days: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

/**
 * A 0–100 grade of the last 30 days against the user's own history:
 * consumption (40), price paid per kWh against the cheapest place (30),
 * complete data in the latest recharges (20) and records kept up to date (10).
 */
export function efficiencyScore(input: ScoreInput): EfficiencyScore | null {
  if (input.recharges.length < 2) return null;
  const base = {
    initialOdometerKm: input.initialOdometerKm,
    recharges: input.recharges,
    expenses: [],
  };
  const recent = computeSummary({
    ...base,
    range: { from: addDays(input.today, -29), to: input.today },
  });
  const all = computeSummary(base);

  // Consumption: equal to the average is half the points; 15% better is all of them.
  const consumption =
    recent.consumptionKwhPer100Km && all.consumptionKwhPer100Km
      ? clamp((all.consumptionKwhPer100Km / recent.consumptionKwhPer100Km - 0.85) / 0.3)
      : 0.5;

  // Price: paying what the cheapest place charges is all the points.
  const byLocation = new Map<string, { kwh: number; cents: number }>();
  for (const recharge of input.recharges) {
    if (!recharge.location || recharge.location === 'free' || recharge.energyKwh <= 0) continue;
    const totals = byLocation.get(recharge.location) ?? { kwh: 0, cents: 0 };
    totals.kwh += recharge.energyKwh;
    totals.cents += recharge.costCents;
    byLocation.set(recharge.location, totals);
  }
  const cheapest = Math.min(...[...byLocation.values()].map((totals) => totals.cents / totals.kwh));
  const price =
    recent.averagePricePerKwhCents && Number.isFinite(cheapest) && cheapest > 0
      ? clamp((cheapest / recent.averagePricePerKwhCents - 0.4) / 0.6)
      : recent.averagePricePerKwhCents === null && recent.rechargeCount > 0
        ? 1
        : 0.5;

  // Data: share of the last five recharges with battery % and panel data.
  const latest = [...input.recharges]
    .sort((a, b) => b.date.localeCompare(a.date) || b.odometerKm - a.odometerKm)
    .slice(0, 5);
  const data =
    latest.filter(
      (recharge) =>
        recharge.startPercent !== undefined &&
        recharge.endPercent !== undefined &&
        !!recharge.panelDistanceKm &&
        recharge.panelConsumptionKwhPer100Km !== undefined,
    ).length / latest.length;

  // Up to date: a recharge in the last two weeks and the service on track.
  const lastDate = latest[0]?.date ?? input.today;
  const upToDate =
    (daysBetween(lastDate, input.today) <= 14 ? 0.5 : 0) + (input.serviceOnTrack ? 0.5 : 0);

  const parts = [
    { part: 'consumption' as const, points: Math.round(consumption * 40), max: 40 },
    { part: 'price' as const, points: Math.round(price * 30), max: 30 },
    { part: 'data' as const, points: Math.round(data * 20), max: 20 },
    { part: 'upToDate' as const, points: Math.round(upToDate * 10), max: 10 },
  ];
  const weakest = [...parts].sort((a, b) => b.max - b.points - (a.max - a.points))[0]!.part;
  return { total: parts.reduce((sum, part) => sum + part.points, 0), parts, weakest };
}
