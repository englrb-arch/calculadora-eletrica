/** Battery level DC chargers are usually left at on a trip: past it, charging slows down a lot. */
export const stopChargeToPercent = 80;

export type TripInput = {
  distanceKm: number;
  roundTrip: boolean;
  currentPercent: number;
  /** The least the user wants to arrive with. */
  reservePercent: number;
  capacityKwh: number;
  /** Energy taken from the battery per 100 km, for the kind of driving planned. */
  batteryKwhPer100Km: number;
};

export type TripPlan = {
  totalKm: number;
  batteryKwh: number;
  /** Battery percentage the trip uses. */
  usesPercent: number;
  /** Battery left at the end without stopping; negative means it would run out. */
  arrivalPercent: number;
  /** True when it arrives with at least the reserve without charging. */
  reachesWithReserve: boolean;
  /** Percentage to add before leaving (or along the way) to arrive with the reserve. */
  missingPercent: number;
  /** DC stops charging up to 80%, when the battery alone can't do it even full. */
  stops: number;
  /** Km that can be driven now, down to the reserve. */
  rangeNowKm: number;
};

export function planTrip(input: TripInput): TripPlan {
  const totalKm = input.distanceKm * (input.roundTrip ? 2 : 1);
  const batteryKwh = (totalKm * input.batteryKwhPer100Km) / 100;
  const usesPercent = (batteryKwh / input.capacityKwh) * 100;
  const arrivalPercent = input.currentPercent - usesPercent;
  const missingPercent = Math.max(0, input.reservePercent - arrivalPercent);
  // Leaving at 100% covers part of what's missing; beyond that, stops charge from the reserve to 80%.
  const beyondFull = Math.max(0, usesPercent - (100 - input.reservePercent));
  const perStop = stopChargeToPercent - input.reservePercent;
  const kmPerPercent = input.capacityKwh / input.batteryKwhPer100Km;
  return {
    totalKm,
    batteryKwh,
    usesPercent,
    arrivalPercent,
    reachesWithReserve: arrivalPercent >= input.reservePercent,
    missingPercent,
    stops: beyondFull > 0 && perStop > 0 ? Math.ceil(beyondFull / perStop) : 0,
    rangeNowKm: Math.max(0, (input.currentPercent - input.reservePercent) * kmPerPercent),
  };
}

/** What the energy for a trip costs, paying for the charging losses too. */
export function tripCostCents({
  batteryKwh,
  chargingLossPercent,
  priceCentsPerKwh,
}: {
  batteryKwh: number;
  chargingLossPercent: number;
  priceCentsPerKwh: number;
}): number {
  return Math.round((batteryKwh / (1 - chargingLossPercent / 100)) * priceCentsPerKwh);
}
