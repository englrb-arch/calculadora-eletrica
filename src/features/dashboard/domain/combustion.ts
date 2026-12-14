import { z } from 'zod';

export const combustionReferenceSchema = z.object({
  fuelPriceCentsPerLiter: z.number().int().positive(),
  /** Highway efficiency; also used for everything when the city figure is not set. */
  kmPerLiter: z.number().positive().max(100),
  /** City efficiency, optional (references saved before it existed have only one figure). */
  kmPerLiterCity: z.number().positive().max(100).optional(),
  /** How much more the electric car cost than an equivalent combustion one, for the payback. */
  carPriceDifferenceCents: z.number().int().positive().optional(),
  /** Odometer when the car was bought (0 for a new car); the km up to the app are estimated. */
  purchaseOdometerKm: z.number().int().nonnegative().optional(),
});

export type CombustionReference = z.infer<typeof combustionReferenceSchema>;

export type CombustionEfficiency = {
  cityKmPerLiter: number;
  highwayKmPerLiter: number;
  /** For mixed or unmarked driving: half the distance in the city, half on the highway. */
  mixedKmPerLiter: number;
};

export function efficiencyOf(reference: CombustionReference): CombustionEfficiency {
  const city = reference.kmPerLiterCity ?? reference.kmPerLiter;
  const highway = reference.kmPerLiter;
  return {
    cityKmPerLiter: city,
    highwayKmPerLiter: highway,
    mixedKmPerLiter: 2 / (1 / city + 1 / highway),
  };
}

/** Approximate CO₂ from burning a liter of Brazilian regular gasoline (with ethanol). */
export const gasolineKgCo2PerLiter = 2.0;
/** Approximate CO₂ per kWh of the Brazilian grid, which is mostly hydro, wind and solar. */
export const gridKgCo2PerKwh = 0.05;

/** CO₂ a combustion car would emit over the same driving, minus the grid's share for charging. */
export function co2AvoidedKg({ liters, gridKwh }: { liters: number; gridKwh: number }): number {
  return liters * gasolineKgCo2PerLiter - gridKwh * gridKgCo2PerKwh;
}

export type CombustionComparison = {
  /** Fuel the combustion car would burn. */
  liters: number;
  combustionCostCents: number;
  combustionCostPerKmCents: number;
  /** Positive when the electric car was cheaper. */
  savingsCents: number;
};

/**
 * What the same driving would cost in a combustion car. City and highway km use their own
 * efficiency; the rest (mixed or unmarked recharges) uses the mixed efficiency.
 */
export function compareWithCombustion({
  distanceKm,
  cityKm = 0,
  highwayKm = 0,
  electricCostCents,
  reference,
}: {
  distanceKm: number;
  cityKm?: number;
  highwayKm?: number;
  electricCostCents: number;
  reference: CombustionReference;
}): CombustionComparison {
  const efficiency = efficiencyOf(reference);
  const price = reference.fuelPriceCentsPerLiter;
  const otherKm = Math.max(0, distanceKm - cityKm - highwayKm);
  const liters =
    cityKm / efficiency.cityKmPerLiter +
    highwayKm / efficiency.highwayKmPerLiter +
    otherKm / efficiency.mixedKmPerLiter;
  const combustionCostCents = Math.round(liters * price);
  const combustionCostPerKmCents =
    distanceKm > 0 ? (liters * price) / distanceKm : price / efficiency.mixedKmPerLiter;

  return {
    liters,
    combustionCostCents,
    combustionCostPerKmCents,
    savingsCents: combustionCostCents - electricCostCents,
  };
}
