import type { ScoredRecharge } from './xp';

export type RechargeResult = {
  /** Energy cost per km of the driving this recharge paid for; null without distance. */
  costPerKmCents: number | null;
  distanceKm: number;
  /** Position among the recharges of the last 30 days, cheapest per km first. */
  rank: number | null;
  rankedCount: number;
};

/** How a recharge compares: its cost per km since the previous one, ranked in the last 30 days. */
export function rankRecharge(
  recharge: ScoredRecharge,
  all: readonly ScoredRecharge[],
  initialOdometerKm: number,
  today: string,
): RechargeResult {
  const sorted = [...all].sort(
    (a, b) => a.date.localeCompare(b.date) || a.odometerKm - b.odometerKm,
  );
  let previousKm = initialOdometerKm;
  const perKm = new Map<string, { cost: number; distance: number; date: string }>();
  for (const item of sorted) {
    const distance = Math.max(0, item.odometerKm - previousKm);
    previousKm = Math.max(previousKm, item.odometerKm);
    if (distance > 0)
      perKm.set(item.id, { cost: item.costCents / distance, distance, date: item.date });
  }
  const own = perKm.get(recharge.id);
  if (!own) return { costPerKmCents: null, distanceKm: 0, rank: null, rankedCount: 0 };
  const from = new Date(Date.parse(`${today}T00:00:00Z`) - 29 * 86_400_000)
    .toISOString()
    .slice(0, 10);
  const recent = [...perKm.values()].filter((item) => item.date >= from);
  const ranked = recent.some((item) => item === own) ? recent : [...recent, own];
  const rank = ranked.filter((item) => item.cost < own.cost).length + 1;
  return { costPerKmCents: own.cost, distanceKm: own.distance, rank, rankedCount: ranked.length };
}
