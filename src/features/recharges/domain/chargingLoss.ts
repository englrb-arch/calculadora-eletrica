import type { ChargeLocation, Recharge } from './recharge';

/**
 * Battery % gained below this is too imprecise: the car shows whole percentages, so on a small
 * recharge one point of rounding changes the measured loss a lot.
 */
export const minPercentGainForLoss = 20;
/** Measurements needed at a location before they replace the assumed loss. */
export const minSamplesToUseMeasuredLoss = 2;
/** Measured losses outside this range point to a data problem (e.g. a wrong battery capacity). */
export const plausibleLossRange = { min: 0, max: 40 } as const;

export type LossMeasurement = {
  /** Share of the charger's energy that didn't reach the battery. */
  lossPercent: number;
  /** Recharges that measured it. */
  samples: number;
  chargerKwh: number;
  batteryKwh: number;
  /** Energy and money lost over every recharge at the location, at this loss. */
  lostKwh: number;
  lostCostCents: number;
};

export type ChargingLossReport = {
  byLocation: Partial<Record<ChargeLocation, LossMeasurement>>;
  overall: LossMeasurement | null;
};

/** Recharges that carry both the charger's kWh and a large enough battery % gain. */
function measurable(recharge: Recharge): recharge is Recharge & {
  startPercent: number;
  endPercent: number;
} {
  return (
    recharge.energySource !== 'batteryEstimate' &&
    recharge.startPercent !== undefined &&
    recharge.endPercent !== undefined &&
    recharge.endPercent - recharge.startPercent >= minPercentGainForLoss
  );
}

function measure(recharges: readonly Recharge[], capacityKwh: number): LossMeasurement | null {
  const samples = recharges.filter(measurable);
  if (samples.length === 0) return null;

  let chargerKwh = 0;
  let batteryKwh = 0;
  for (const sample of samples) {
    chargerKwh += sample.energyKwh;
    batteryKwh += (capacityKwh * (sample.endPercent - sample.startPercent)) / 100;
  }
  const lossPercent = ((chargerKwh - batteryKwh) / chargerKwh) * 100;

  const allKwh = recharges.reduce((sum, recharge) => sum + recharge.energyKwh, 0);
  const allCostCents = recharges.reduce((sum, recharge) => sum + recharge.costCents, 0);
  return {
    lossPercent,
    samples: samples.length,
    chargerKwh,
    batteryKwh,
    lostKwh: (allKwh * lossPercent) / 100,
    lostCostCents: Math.round((allCostCents * lossPercent) / 100),
  };
}

/**
 * Measures how much energy is lost while charging, per location and overall, from recharges
 * where the charger's kWh and the battery % before and after were both informed.
 */
export function measureChargingLoss(
  recharges: readonly Recharge[],
  capacityKwh: number,
): ChargingLossReport {
  const byLocation: ChargingLossReport['byLocation'] = {};
  const locations = new Set(recharges.map((recharge) => recharge.location));
  for (const location of locations) {
    const measurement = measure(
      recharges.filter((recharge) => recharge.location === location),
      capacityKwh,
    );
    if (measurement) byLocation[location] = measurement;
  }
  return { byLocation, overall: measure(recharges, capacityKwh) };
}

/**
 * The loss to assume when estimating kWh from battery % at a location: the measured one once it
 * is reliable, otherwise the user's assumption.
 */
export function lossFor(
  location: ChargeLocation,
  {
    measured,
    assumedPercent,
  }: { measured: ChargingLossReport['byLocation']; assumedPercent: number },
): { percent: number; measured: boolean } {
  const measurement = measured[location];
  const reliable =
    measurement !== undefined &&
    measurement.samples >= minSamplesToUseMeasuredLoss &&
    measurement.lossPercent >= plausibleLossRange.min &&
    measurement.lossPercent <= plausibleLossRange.max;
  return reliable
    ? { percent: Math.round(measurement.lossPercent), measured: true }
    : { percent: assumedPercent, measured: false };
}

/** The loss to assume overall: the measured one when reliable, otherwise the user's assumption. */
export function overallLossPercent(report: ChargingLossReport, assumedPercent: number): number {
  const overall = report.overall;
  const reliable =
    overall !== null &&
    overall.samples >= minSamplesToUseMeasuredLoss &&
    overall.lossPercent >= plausibleLossRange.min &&
    overall.lossPercent <= plausibleLossRange.max;
  return reliable ? overall.lossPercent : assumedPercent;
}
