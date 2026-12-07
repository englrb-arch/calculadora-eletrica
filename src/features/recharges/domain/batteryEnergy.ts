const roundTo2 = (value: number) => Math.round(value * 100) / 100;

/**
 * Energy of a recharge estimated from the battery percentage gained, for chargers that don't
 * show kWh. `gridKwh` is what came out of the outlet (and was paid for): the energy that reached
 * the battery plus what was lost while charging.
 */
export function energyFromBatteryPercent({
  capacityKwh,
  startPercent,
  endPercent,
  chargingLossPercent,
}: {
  capacityKwh: number;
  startPercent: number;
  endPercent: number;
  chargingLossPercent: number;
}): { batteryKwh: number; gridKwh: number } {
  const batteryKwh = (capacityKwh * (endPercent - startPercent)) / 100;
  const gridKwh = batteryKwh / (1 - chargingLossPercent / 100);
  return { batteryKwh: roundTo2(batteryKwh), gridKwh: roundTo2(gridKwh) };
}
