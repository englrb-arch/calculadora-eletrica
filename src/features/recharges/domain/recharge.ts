import { z } from 'zod';

import { chargerTypes } from './session';
import { rechargeUsages } from './usage';

export const chargeLocations = ['home', 'public', 'work', 'free'] as const;
export type ChargeLocation = (typeof chargeLocations)[number];

const percentSchema = z.number().int().min(0).max(100);

/** Where the energy figure came from; absent means the charger's reading. */
export const energySources = ['charger', 'batteryEstimate'] as const;
export type EnergySource = (typeof energySources)[number];

export const rechargeSchema = z
  .object({
    id: z.string().min(1),
    vehicleId: z.string().min(1),
    date: z.iso.date(),
    location: z.enum(chargeLocations),
    energyKwh: z.number().positive().max(300),
    costCents: z.number().int().nonnegative(),
    odometerKm: z.number().int().nonnegative(),
    startPercent: percentSchema.optional(),
    endPercent: percentSchema.optional(),
    energySource: z.enum(energySources).optional(),
    usage: z.enum(rechargeUsages).optional(),
    // What the car's own trip screen showed since the previous recharge, when informed.
    panelDistanceKm: z.number().nonnegative().max(2000).optional(),
    panelConsumptionKwhPer100Km: z.number().nonnegative().max(100).optional(),
    panelAverageSpeedKmh: z.number().nonnegative().max(200).optional(),
    panelAcPercent: z.number().int().min(0).max(100).optional(),
    // The charging session, when informed.
    durationMinutes: z.number().int().positive().max(4320).optional(),
    chargerType: z.enum(chargerTypes).optional(),
    /** Name of the station or charger, to compare prices between places. */
    stationName: z.string().trim().min(1).max(40).optional(),
  })
  .refine((recharge) => recharge.location !== 'free' || recharge.costCents === 0, {
    path: ['costCents'],
    message: 'A free recharge must cost nothing',
  })
  .refine(
    ({ startPercent, endPercent }) =>
      startPercent === undefined || endPercent === undefined || endPercent > startPercent,
    { path: ['endPercent'], message: 'End percentage must be above the start' },
  );

export type Recharge = z.infer<typeof rechargeSchema>;

/** Total cost of a recharge when only the price per kWh is known. */
export function costCentsFromUnitPrice(priceCentsPerKwh: number, energyKwh: number): number {
  return Math.round(priceCentsPerKwh * energyKwh);
}
