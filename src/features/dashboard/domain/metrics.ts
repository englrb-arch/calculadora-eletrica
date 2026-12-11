// Only the fields the calculations need, so the dashboard doesn't depend on other features' models.
import { daysInclusive, inRange, type DateRange } from './periods';

export const usageKinds = ['city', 'highway', 'mixed'] as const;
export type UsageKind = (typeof usageKinds)[number];

export type RechargeEntry = {
  date: string;
  odometerKm: number;
  energyKwh: number;
  costCents: number;
  /** 'free' recharges don't count towards the average price paid. */
  location?: string;
  /** How the car was used since the previous recharge. */
  usage?: UsageKind;
  /** The car's own trip screen since the previous recharge. */
  panelDistanceKm?: number;
  panelConsumptionKwhPer100Km?: number;
  /** Battery level before and after, when informed. */
  startPercent?: number;
  endPercent?: number;
  /** Name of the station, when informed. */
  stationName?: string;
  /** The charging session, when informed. */
  chargerType?: 'ac' | 'dc';
  durationMinutes?: number;
};

export type ExpenseEntry = {
  date: string;
  amountCents: number;
};

export type MetricsInput = {
  initialOdometerKm: number;
  recharges: readonly RechargeEntry[];
  expenses: readonly ExpenseEntry[];
  /** Only records dated within it count; omit for everything. */
  range?: DateRange | null;
};

export type Totals = {
  distanceKm: number;
  energyKwh: number;
  energyCostCents: number;
  otherExpensesCents: number;
  totalCostCents: number;
};

export type Summary = Totals & {
  /** null when no distance was driven yet. */
  consumptionKwhPer100Km: number | null;
  energyCostPerKmCents: number | null;
  totalCostPerKmCents: number | null;
  rechargeCount: number;
  /** Average price paid per kWh, leaving out free recharges; null if nothing was paid for. */
  averagePricePerKwhCents: number | null;
};

export type MonthlyTotals = Totals & {
  /** YYYY-MM */
  month: string;
};

export type Segment = RechargeEntry & {
  distanceKm: number;
  /**
   * The first recharge made at the initial odometer: it refills energy used before tracking
   * started, so it is a starting point only. Its cost counts as money spent, but not per km.
   */
  baseline: boolean;
};

/**
 * Pairs each recharge with the distance driven since the previous reading. This follows the
 * "fill-to-fill" method: the energy put in at a recharge replaces what was used since the last one.
 * It is exact when the battery returns to the same level and averages out over many recharges.
 */
export function toSegments(
  initialOdometerKm: number,
  recharges: readonly RechargeEntry[],
): Segment[] {
  const sorted = [...recharges].sort(
    (a, b) => a.date.localeCompare(b.date) || a.odometerKm - b.odometerKm,
  );

  let previousKm = initialOdometerKm;
  return sorted.map((recharge, index) => {
    // A backwards reading is a data-entry error; it must not produce negative distance.
    const distanceKm = Math.max(0, recharge.odometerKm - previousKm);
    previousKm = Math.max(previousKm, recharge.odometerKm);
    return { ...recharge, distanceKm, baseline: index === 0 && distanceKm === 0 };
  });
}

function emptyTotals(): Totals {
  return {
    distanceKm: 0,
    energyKwh: 0,
    energyCostCents: 0,
    otherExpensesCents: 0,
    totalCostCents: 0,
  };
}

function addSegment(totals: Totals, segment: Segment): void {
  totals.distanceKm += segment.distanceKm;
  totals.energyKwh += segment.energyKwh;
  totals.energyCostCents += segment.costCents;
  totals.totalCostCents += segment.costCents;
}

function addExpense(totals: Totals, expense: ExpenseEntry): void {
  totals.otherExpensesCents += expense.amountCents;
  totals.totalCostCents += expense.amountCents;
}

function perKm(value: number, distanceKm: number): number | null {
  return distanceKm > 0 ? value / distanceKm : null;
}

export function computeSummary({
  initialOdometerKm,
  recharges,
  expenses,
  range,
}: MetricsInput): Summary {
  const totals = emptyTotals();
  // Segments are built from every recharge, so a period's first one still knows the km before it.
  const segments = toSegments(initialOdometerKm, recharges).filter((segment) =>
    inRange(segment.date, range),
  );
  segments.forEach((segment) => addSegment(totals, segment));
  expenses
    .filter((expense) => inRange(expense.date, range))
    .forEach((expense) => addExpense(totals, expense));

  // The baseline recharge is money spent, but no km were driven on it in the records.
  const baseline = segments.filter((segment) => segment.baseline);
  const baselineKwh = baseline.reduce((sum, segment) => sum + segment.energyKwh, 0);
  const baselineCents = baseline.reduce((sum, segment) => sum + segment.costCents, 0);

  const paid = segments.filter((segment) => segment.location !== 'free');
  const paidKwh = paid.reduce((sum, segment) => sum + segment.energyKwh, 0);
  const paidCents = paid.reduce((sum, segment) => sum + segment.costCents, 0);

  return {
    ...totals,
    consumptionKwhPer100Km: perKm((totals.energyKwh - baselineKwh) * 100, totals.distanceKm),
    energyCostPerKmCents: perKm(totals.energyCostCents - baselineCents, totals.distanceKm),
    totalCostPerKmCents: perKm(totals.totalCostCents - baselineCents, totals.distanceKm),
    rechargeCount: segments.length,
    averagePricePerKwhCents: paidKwh > 0 ? paidCents / paidKwh : null,
  };
}

export type PeriodRates = {
  days: number;
  kmPerDay: number;
  costPerDayCents: number;
  /** Total cost per average month; null for periods shorter than a month. */
  monthlyAverageCents: number | null;
};

const daysPerMonth = 365.25 / 12;

/**
 * Per-day and per-month figures over the calendar days of a period: from its start (or the first
 * record, if later) to its end. Days without driving count too.
 */
export function computePeriodRates({
  summary,
  range,
  firstRecordDate,
  today,
}: {
  summary: Pick<Summary, 'distanceKm' | 'totalCostCents'>;
  range: DateRange | null;
  firstRecordDate: string | null;
  today: string;
}): PeriodRates | null {
  if (firstRecordDate === null) return null;
  const from = range && range.from > firstRecordDate ? range.from : firstRecordDate;
  const to = range?.to ?? today;
  if (from > to) return null;
  const days = daysInclusive(from, to);
  return {
    days,
    kmPerDay: summary.distanceKm / days,
    costPerDayCents: summary.totalCostCents / days,
    monthlyAverageCents: days >= 28 ? (summary.totalCostCents / days) * daysPerMonth : null,
  };
}

export function computeMonthlyBreakdown({
  initialOdometerKm,
  recharges,
  expenses,
}: MetricsInput): MonthlyTotals[] {
  const byMonth = new Map<string, Totals>();
  const totalsFor = (date: string): Totals => {
    const month = date.slice(0, 7);
    const existing = byMonth.get(month);
    if (existing) return existing;
    const created = emptyTotals();
    byMonth.set(month, created);
    return created;
  };

  toSegments(initialOdometerKm, recharges).forEach((segment) =>
    addSegment(totalsFor(segment.date), segment),
  );
  expenses.forEach((expense) => addExpense(totalsFor(expense.date), expense));

  return [...byMonth.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, totals]) => ({ month, ...totals }));
}

export type UsageTotals = {
  usage: UsageKind;
  distanceKm: number;
  energyKwh: number;
  energyCostCents: number;
  consumptionKwhPer100Km: number;
  energyCostPerKmCents: number;
};

/**
 * Consumption and energy cost per kind of use (city, highway, mixed), from the recharges where the
 * use was informed. Kinds without distance are left out.
 */
export function computeUsageBreakdown({
  initialOdometerKm,
  recharges,
  range,
}: Pick<MetricsInput, 'initialOdometerKm' | 'recharges' | 'range'>): UsageTotals[] {
  const segments = toSegments(initialOdometerKm, recharges).filter((segment) =>
    inRange(segment.date, range),
  );
  return usageKinds.flatMap((usage) => {
    const totals = emptyTotals();
    segments
      .filter((segment) => segment.usage === usage && !segment.baseline)
      .forEach((segment) => addSegment(totals, segment));
    if (totals.distanceKm === 0) return [];
    return [
      {
        usage,
        distanceKm: totals.distanceKm,
        energyKwh: totals.energyKwh,
        energyCostCents: totals.energyCostCents,
        consumptionKwhPer100Km: (totals.energyKwh * 100) / totals.distanceKm,
        energyCostPerKmCents: totals.energyCostCents / totals.distanceKm,
      },
    ];
  });
}

/**
 * Average consumption reported by the car's trip screen, weighted by the distance of each trip.
 * It measures energy leaving the battery, so it is lower than the consumption from recharges,
 * which also pays for the energy lost while charging.
 */
export function computeCarReportedConsumption(
  recharges: readonly RechargeEntry[],
  range?: DateRange | null,
): { consumptionKwhPer100Km: number; distanceKm: number } | null {
  let distanceKm = 0;
  let energyKwh = 0;
  for (const { date, panelDistanceKm, panelConsumptionKwhPer100Km } of recharges) {
    if (!inRange(date, range)) continue;
    if (panelDistanceKm && panelConsumptionKwhPer100Km !== undefined) {
      distanceKm += panelDistanceKm;
      energyKwh += (panelDistanceKm * panelConsumptionKwhPer100Km) / 100;
    }
  }
  return distanceKm > 0
    ? { consumptionKwhPer100Km: (energyKwh * 100) / distanceKm, distanceKm }
    : null;
}
