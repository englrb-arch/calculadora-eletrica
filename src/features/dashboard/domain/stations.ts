import type { RechargeEntry } from './metrics';

export type StationPrice = {
  name: string;
  recharges: number;
  averagePriceCentsPerKwh: number;
};

/** Average price per kWh at each named station, cheapest first; free recharges are left out. */
export function computeStationPrices(recharges: readonly RechargeEntry[]): StationPrice[] {
  const byName = new Map<string, { name: string; kwh: number; cents: number; count: number }>();
  for (const recharge of recharges) {
    const name = recharge.stationName?.trim();
    if (!name || recharge.location === 'free' || recharge.energyKwh <= 0) continue;
    const key = name.toLocaleLowerCase('pt-BR');
    const totals = byName.get(key) ?? { name, kwh: 0, cents: 0, count: 0 };
    totals.kwh += recharge.energyKwh;
    totals.cents += recharge.costCents;
    totals.count += 1;
    byName.set(key, totals);
  }
  return [...byName.values()]
    .map((totals) => ({
      name: totals.name,
      recharges: totals.count,
      averagePriceCentsPerKwh: totals.cents / totals.kwh,
    }))
    .sort((a, b) => a.averagePriceCentsPerKwh - b.averagePriceCentsPerKwh);
}
