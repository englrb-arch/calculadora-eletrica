import type { RechargeEntry } from './metrics';

/** Smallest battery drop between recharges for an estimate; smaller ones amplify rounding. */
export const minDropPercent = 30;

export type CapacitySample = {
  date: string;
  /** Usable capacity estimated from this stretch of driving. */
  capacityKwh: number;
  dropPercent: number;
};

export type BatteryHealth = {
  samples: CapacitySample[];
  /** Average of the latest samples (up to 3). */
  capacityKwh: number;
  /** Estimated capacity as a share of the nominal one, in %. */
  healthPercent: number;
};

/**
 * Estimates the usable battery capacity without depending on charging losses: between two
 * recharges, the car's trip screen says how much energy left the battery (km × kWh/100 km) and the
 * battery levels say what share of the battery that was (end % of the previous recharge − start %
 * of this one).
 */
export function estimateBatteryHealth(
  recharges: readonly RechargeEntry[],
  nominalCapacityKwh: number,
): BatteryHealth | null {
  const sorted = [...recharges].sort(
    (a, b) => a.date.localeCompare(b.date) || a.odometerKm - b.odometerKm,
  );
  const samples: CapacitySample[] = [];
  for (let index = 1; index < sorted.length; index += 1) {
    const previous = sorted[index - 1]!;
    const current = sorted[index]!;
    if (
      previous.endPercent === undefined ||
      current.startPercent === undefined ||
      !current.panelDistanceKm ||
      !current.panelConsumptionKwhPer100Km
    ) {
      continue;
    }
    const dropPercent = previous.endPercent - current.startPercent;
    if (dropPercent < minDropPercent) continue;
    const usedKwh = (current.panelDistanceKm * current.panelConsumptionKwhPer100Km) / 100;
    const capacityKwh = usedKwh / (dropPercent / 100);
    // Readings far from the nominal capacity are typos, not batteries.
    if (capacityKwh < nominalCapacityKwh * 0.5 || capacityKwh > nominalCapacityKwh * 1.3) continue;
    samples.push({ date: current.date, capacityKwh, dropPercent });
  }
  if (samples.length === 0) return null;
  const latest = samples.slice(-3);
  const capacityKwh = latest.reduce((sum, sample) => sum + sample.capacityKwh, 0) / latest.length;
  return { samples, capacityKwh, healthPercent: (capacityKwh / nominalCapacityKwh) * 100 };
}
