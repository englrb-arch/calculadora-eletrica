import { toSegments, type RechargeEntry, type Segment } from './metrics';
import { addDays, inRange, type DateRange } from './periods';

export type AutonomyInput = {
  initialOdometerKm: number;
  recharges: readonly RechargeEntry[];
  capacityKwh: number;
  /** Used when the car panel consumption wasn't informed, to discount charging losses. */
  chargingLossPercent: number;
};

export type AutonomyBasis = 'panel' | 'recharges' | 'mixed';

export type Autonomy = {
  /** Distance on a full battery at the consumption observed. */
  autonomyKm: number;
  /** Energy taken from the battery per 100 km. */
  batteryKwhPer100Km: number;
  distanceKm: number;
  /** Where the battery energy came from: the car's trip screen, the recharges, or both. */
  basis: AutonomyBasis;
};

/**
 * Battery energy used over a segment. The car panel measures it directly; otherwise it is the
 * energy paid for at the recharge minus what was lost while charging.
 */
function batteryEnergy(segment: Segment, chargingLossPercent: number) {
  if (segment.panelConsumptionKwhPer100Km !== undefined) {
    return {
      kwh: (segment.distanceKm * segment.panelConsumptionKwhPer100Km) / 100,
      fromPanel: true,
    };
  }
  return { kwh: segment.energyKwh * (1 - chargingLossPercent / 100), fromPanel: false };
}

function autonomyOf(segments: readonly Segment[], input: AutonomyInput): Autonomy | null {
  let distanceKm = 0;
  let kwh = 0;
  let panel = 0;
  for (const segment of segments) {
    if (segment.distanceKm <= 0) continue;
    const energy = batteryEnergy(segment, input.chargingLossPercent);
    distanceKm += segment.distanceKm;
    kwh += energy.kwh;
    if (energy.fromPanel) panel += 1;
  }
  if (distanceKm <= 0 || kwh <= 0) return null;

  const counted = segments.filter((segment) => segment.distanceKm > 0).length;
  const batteryKwhPer100Km = (kwh * 100) / distanceKm;
  return {
    autonomyKm: (input.capacityKwh * 100) / batteryKwhPer100Km,
    batteryKwhPer100Km,
    distanceKm,
    basis: panel === counted ? 'panel' : panel === 0 ? 'recharges' : 'mixed',
  };
}

function segmentsIn(input: AutonomyInput, range?: DateRange | null) {
  return toSegments(input.initialOdometerKm, input.recharges).filter((segment) =>
    inRange(segment.date, range),
  );
}

export function computeAutonomy(input: AutonomyInput, range?: DateRange | null): Autonomy | null {
  return autonomyOf(segmentsIn(input, range), input);
}

/** Autonomy from the recharges marked with one kind of use (city, highway or mixed). */
export function computeAutonomyForUsage(
  input: AutonomyInput,
  usage: 'city' | 'highway' | 'mixed',
): Autonomy | null {
  return autonomyOf(
    segmentsIn(input).filter((segment) => segment.usage === usage),
    input,
  );
}

export function computeAutonomyByMonth(
  input: AutonomyInput,
): { month: string; autonomyKm: number; distanceKm: number }[] {
  const byMonth = new Map<string, Segment[]>();
  for (const segment of segmentsIn(input)) {
    const month = segment.date.slice(0, 7);
    byMonth.set(month, [...(byMonth.get(month) ?? []), segment]);
  }
  return [...byMonth.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([month, segments]) => {
      const autonomy = autonomyOf(segments, input);
      return autonomy
        ? [{ month, autonomyKm: autonomy.autonomyKm, distanceKm: autonomy.distanceKm }]
        : [];
    });
}

/** Driving needed in each window for the comparison to mean something. */
export const minTrendDistanceKm = 200;

/** Autonomy over the last `days` compared with the `days` before them. */
export function computeAutonomyTrend(
  input: AutonomyInput,
  today: string,
  days = 90,
): { recentKm: number; previousKm: number; changePercent: number } | null {
  const recentFrom = addDays(today, -(days - 1));
  const recent = computeAutonomy(input, { from: recentFrom, to: today });
  const previous = computeAutonomy(input, {
    from: addDays(recentFrom, -days),
    to: addDays(recentFrom, -1),
  });
  if (
    !recent ||
    !previous ||
    recent.distanceKm < minTrendDistanceKm ||
    previous.distanceKm < minTrendDistanceKm
  ) {
    return null;
  }
  return {
    recentKm: recent.autonomyKm,
    previousKm: previous.autonomyKm,
    changePercent: (recent.autonomyKm / previous.autonomyKm - 1) * 100,
  };
}

/** What charging an empty battery to 100% costs at the average price paid. */
export function fullChargeCostCents({
  capacityKwh,
  chargingLossPercent,
  averagePricePerKwhCents,
}: {
  capacityKwh: number;
  chargingLossPercent: number;
  averagePricePerKwhCents: number;
}): number {
  return Math.round((capacityKwh / (1 - chargingLossPercent / 100)) * averagePricePerKwhCents);
}
