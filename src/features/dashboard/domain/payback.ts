const daysPerMonth = 365.25 / 12;

export type Payback = {
  /** Recorded savings plus the estimate for the km before the app. */
  savedCents: number;
  /** Savings measured on the km recorded in the app. */
  trackedCents: number;
  /** Estimate for the km driven before the app: those km × the savings per km measured. */
  estimatedCents: number;
  /** Km driven between buying the car and the app's initial odometer. */
  preAppKm: number;
  /** Savings per km measured in the app, used for the estimate. */
  savingsPerKmCents: number | null;
  differenceCents: number;
  /** Saved so far as a share of the price difference, 0 to 1 (can pass 1). */
  progress: number;
  /** At the pace measured in the app. */
  monthlySavingsCents: number;
  /** Months still needed at the current pace; 0 when already paid off; null if not saving. */
  monthsLeft: number | null;
};

/**
 * How far the energy savings have paid back the extra price of the electric car. The km driven
 * before the app count too, estimated with the savings per km measured since.
 */
export function computePayback({
  trackedCents,
  trackedKm,
  days,
  differenceCents,
  preAppKm = 0,
}: {
  trackedCents: number;
  trackedKm: number;
  /** Days covered by the records. */
  days: number;
  differenceCents: number;
  preAppKm?: number;
}): Payback {
  const savingsPerKmCents = trackedKm > 0 ? trackedCents / trackedKm : null;
  const estimatedCents =
    savingsPerKmCents !== null && savingsPerKmCents > 0 && preAppKm > 0
      ? Math.round(preAppKm * savingsPerKmCents)
      : 0;
  const savedCents = trackedCents + estimatedCents;
  const monthlySavingsCents = days > 0 ? (trackedCents / days) * daysPerMonth : 0;
  const remaining = differenceCents - savedCents;
  return {
    savedCents,
    trackedCents,
    estimatedCents,
    preAppKm: Math.max(0, preAppKm),
    savingsPerKmCents,
    differenceCents,
    progress: differenceCents > 0 ? savedCents / differenceCents : 0,
    monthlySavingsCents,
    monthsLeft:
      remaining <= 0 ? 0 : monthlySavingsCents > 0 ? remaining / monthlySavingsCents : null,
  };
}
