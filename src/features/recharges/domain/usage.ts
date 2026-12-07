/** How the car was used between the previous recharge and this one. */
export const rechargeUsages = ['city', 'highway', 'mixed'] as const;
export type RechargeUsage = (typeof rechargeUsages)[number];

/** Average speeds (km/h) at or below which driving counts as city, and at or above as highway. */
export const cityMaxSpeedKmh = 50;
export const highwayMinSpeedKmh = 70;

/** Suggests the kind of use from the average speed shown by the car. */
export function suggestUsage(averageSpeedKmh: number): RechargeUsage {
  if (averageSpeedKmh <= cityMaxSpeedKmh) return 'city';
  if (averageSpeedKmh >= highwayMinSpeedKmh) return 'highway';
  return 'mixed';
}
