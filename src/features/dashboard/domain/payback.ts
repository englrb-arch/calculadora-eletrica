const daysPerMonth = 365.25 / 12;

export type Payback = {
  savedCents: number;
  differenceCents: number;
  /** Saved so far as a share of the price difference, 0 to 1 (can pass 1). */
  progress: number;
  monthlySavingsCents: number;
  /** Months still needed at the current pace; 0 when already paid off; null if not saving. */
  monthsLeft: number | null;
};

/** How far the savings on energy have paid back the extra price of the electric car. */
export function computePayback({
  savedCents,
  differenceCents,
  days,
}: {
  savedCents: number;
  differenceCents: number;
  /** Days covered by the records. */
  days: number;
}): Payback {
  const monthlySavingsCents = days > 0 ? (savedCents / days) * daysPerMonth : 0;
  const remaining = differenceCents - savedCents;
  return {
    savedCents,
    differenceCents,
    progress: differenceCents > 0 ? savedCents / differenceCents : 0,
    monthlySavingsCents,
    monthsLeft:
      remaining <= 0 ? 0 : monthlySavingsCents > 0 ? remaining / monthlySavingsCents : null,
  };
}
