import { z } from 'zod';

export const vehicleSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(60),
  batteryCapacityKwh: z.number().positive().max(300),
  /** Odometer when tracking started; distance is measured from here. */
  initialOdometerKm: z.number().int().nonnegative(),
  /** Share of the outlet energy lost while charging; estimates kWh from battery %. */
  chargingLossPercent: z.number().int().min(0).max(50).optional(),
  /** Price of a kWh at home (taxes included), in cents; fills the cost of home recharges. */
  homePriceCentsPerKwh: z.number().positive().max(1000).optional(),
  /** Monthly spending target (energy + other expenses), in cents. */
  monthlyBudgetCents: z.number().int().positive().optional(),
});

export type Vehicle = z.infer<typeof vehicleSchema>;

/** Used until the user sets their own estimate. */
export const defaultChargingLossPercent = 10;

export function chargingLossOf(vehicle: Pick<Vehicle, 'chargingLossPercent'>): number {
  return vehicle.chargingLossPercent ?? defaultChargingLossPercent;
}
