import { z } from 'zod';

export const combustionReferenceSchema = z.object({
  fuelPriceCentsPerLiter: z.number().int().positive(),
  /** Highway efficiency; also used for everything when the city figure is not set. */
  kmPerLiter: z.number().positive().max(100),
  /** City efficiency, optional (references saved before it existed have only one figure). */
  kmPerLiterCity: z.number().positive().max(100).optional(),
  /** How much more the electric car cost than an equivalent combustion one, for the payback. */
  carPriceDifferenceCents: z.number().int().positive().optional(),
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

export type CombustionComparison = {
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
    combustionCostCents,
    combustionCostPerKmCents,
    savingsCents: combustionCostCents - electricCostCents,
  };
}
