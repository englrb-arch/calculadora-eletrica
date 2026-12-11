import {
  computeCarReportedConsumption,
  computePeriodRates,
  computeMonthlyBreakdown,
  computeSummary,
  computeUsageBreakdown,
} from './metrics';

const initialOdometerKm = 1000;

describe('computeSummary', () => {
  it('returns zeros and no per-km figures when there is no data', () => {
    expect(computeSummary({ initialOdometerKm, recharges: [], expenses: [] })).toEqual({
      distanceKm: 0,
      energyKwh: 0,
      energyCostCents: 0,
      otherExpensesCents: 0,
      totalCostCents: 0,
      consumptionKwhPer100Km: null,
      energyCostPerKmCents: null,
      totalCostPerKmCents: null,
      rechargeCount: 0,
      averagePricePerKwhCents: null,
    });
  });

  it('treats a first recharge at the initial odometer as the starting point', () => {
    // Recharged at 1000 km (the initial odometer), then drove 300 km and recharged 30 kWh.
    const summary = computeSummary({
      initialOdometerKm,
      recharges: [
        { date: '2026-01-01', odometerKm: 1000, energyKwh: 20, costCents: 4000 },
        { date: '2026-01-10', odometerKm: 1300, energyKwh: 30, costCents: 2700 },
      ],
      expenses: [],
    });

    // The first R$ 40,00 is money spent, but no recorded km used it.
    expect(summary.energyCostCents).toBe(6700);
    expect(summary.totalCostCents).toBe(6700);
    expect(summary.energyCostPerKmCents).toBe(9);
    expect(summary.totalCostPerKmCents).toBe(9);
    expect(summary.consumptionKwhPer100Km).toBe(10);
  });

  it('computes distance, consumption and cost per km from recharges and expenses', () => {
    const summary = computeSummary({
      initialOdometerKm,
      // Given out of order on purpose: the calculation must not depend on input order.
      recharges: [
        { date: '2026-01-20', odometerKm: 1500, energyKwh: 36, costCents: 3240 },
        { date: '2026-01-10', odometerKm: 1200, energyKwh: 24, costCents: 2160 },
      ],
      expenses: [{ date: '2026-01-15', amountCents: 5000 }],
    });

    expect(summary).toEqual({
      distanceKm: 500,
      energyKwh: 60,
      energyCostCents: 5400,
      otherExpensesCents: 5000,
      totalCostCents: 10400,
      consumptionKwhPer100Km: 12,
      energyCostPerKmCents: 10.8,
      totalCostPerKmCents: 20.8,
      rechargeCount: 2,
      averagePricePerKwhCents: 90,
    });
  });

  it('has no per-km figures when only expenses were recorded', () => {
    const summary = computeSummary({
      initialOdometerKm,
      recharges: [],
      expenses: [{ date: '2026-01-15', amountCents: 5000 }],
    });

    expect(summary.totalCostCents).toBe(5000);
    expect(summary.totalCostPerKmCents).toBeNull();
  });

  it('never counts negative distance from a backwards odometer reading', () => {
    const summary = computeSummary({
      initialOdometerKm,
      recharges: [
        { date: '2026-01-10', odometerKm: 1200, energyKwh: 10, costCents: 900 },
        { date: '2026-01-20', odometerKm: 1100, energyKwh: 10, costCents: 900 },
      ],
      expenses: [],
    });

    expect(summary.distanceKm).toBe(200);
  });
});

describe('computeMonthlyBreakdown', () => {
  it('groups figures by month in chronological order', () => {
    const months = computeMonthlyBreakdown({
      initialOdometerKm,
      recharges: [
        { date: '2026-02-05', odometerKm: 1500, energyKwh: 36, costCents: 3240 },
        { date: '2026-01-10', odometerKm: 1200, energyKwh: 24, costCents: 2160 },
        { date: '2026-01-25', odometerKm: 1300, energyKwh: 12, costCents: 0 },
      ],
      expenses: [
        { date: '2026-03-01', amountCents: 250000 },
        { date: '2026-01-15', amountCents: 5000 },
      ],
    });

    expect(months).toEqual([
      {
        month: '2026-01',
        distanceKm: 300,
        energyKwh: 36,
        energyCostCents: 2160,
        otherExpensesCents: 5000,
        totalCostCents: 7160,
      },
      {
        month: '2026-02',
        distanceKm: 200,
        energyKwh: 36,
        energyCostCents: 3240,
        otherExpensesCents: 0,
        totalCostCents: 3240,
      },
      {
        month: '2026-03',
        distanceKm: 0,
        energyKwh: 0,
        energyCostCents: 0,
        otherExpensesCents: 250000,
        totalCostCents: 250000,
      },
    ]);
  });

  it('returns no months when there is no data', () => {
    expect(computeMonthlyBreakdown({ initialOdometerKm, recharges: [], expenses: [] })).toEqual([]);
  });
});

describe('computeUsageBreakdown', () => {
  it('splits consumption and cost per km by the kind of use informed', () => {
    const breakdown = computeUsageBreakdown({
      initialOdometerKm,
      recharges: [
        // 200 km in town: 24 kWh, R$ 21,60.
        { date: '2026-01-10', odometerKm: 1200, energyKwh: 24, costCents: 2160, usage: 'city' },
        // 300 km on the highway: 48 kWh, R$ 43,20.
        { date: '2026-01-20', odometerKm: 1500, energyKwh: 48, costCents: 4320, usage: 'highway' },
        // Not informed: left out.
        { date: '2026-01-30', odometerKm: 1700, energyKwh: 30, costCents: 2700 },
        // Another 100 km in town: 10 kWh, R$ 9,00.
        { date: '2026-02-05', odometerKm: 1800, energyKwh: 10, costCents: 900, usage: 'city' },
      ],
    });

    expect(breakdown).toEqual([
      {
        usage: 'city',
        distanceKm: 300,
        energyKwh: 34,
        energyCostCents: 3060,
        consumptionKwhPer100Km: (34 * 100) / 300,
        energyCostPerKmCents: 10.2,
      },
      {
        usage: 'highway',
        distanceKm: 300,
        energyKwh: 48,
        energyCostCents: 4320,
        consumptionKwhPer100Km: 16,
        energyCostPerKmCents: 14.4,
      },
    ]);
  });

  it('is empty when no recharge says how the car was used', () => {
    expect(
      computeUsageBreakdown({
        initialOdometerKm,
        recharges: [{ date: '2026-01-10', odometerKm: 1200, energyKwh: 24, costCents: 2160 }],
      }),
    ).toEqual([]);
  });
});

describe('computeCarReportedConsumption', () => {
  it('averages the trip screen consumption weighted by each trip distance', () => {
    const result = computeCarReportedConsumption([
      {
        date: '2026-01-10',
        odometerKm: 1200,
        energyKwh: 24,
        costCents: 0,
        panelDistanceKm: 200,
        panelConsumptionKwhPer100Km: 12,
      },
      {
        date: '2026-01-20',
        odometerKm: 1300,
        energyKwh: 18,
        costCents: 0,
        panelDistanceKm: 100,
        panelConsumptionKwhPer100Km: 15,
      },
      // Missing the consumption: ignored.
      { date: '2026-01-30', odometerKm: 1400, energyKwh: 18, costCents: 0, panelDistanceKm: 100 },
    ]);

    // (200 × 12 + 100 × 15) ÷ 300 = 13 kWh/100 km.
    expect(result).toEqual({ consumptionKwhPer100Km: 13, distanceKm: 300 });
  });

  it('is null when the car panel was never informed', () => {
    expect(
      computeCarReportedConsumption([
        { date: '2026-01-10', odometerKm: 1200, energyKwh: 24, costCents: 0 },
      ]),
    ).toBeNull();
  });
});

describe('computeSummary for a period', () => {
  const recharges = [
    { date: '2026-11-10', odometerKm: 1200, energyKwh: 24, costCents: 2160, location: 'home' },
    { date: '2026-12-02', odometerKm: 1500, energyKwh: 36, costCents: 8604, location: 'public' },
    { date: '2026-12-05', odometerKm: 1600, energyKwh: 12, costCents: 0, location: 'free' },
  ];

  it('counts only records in the period, keeping the km since the previous reading', () => {
    const summary = computeSummary({
      initialOdometerKm,
      recharges,
      expenses: [
        { date: '2026-11-15', amountCents: 9999 },
        { date: '2026-12-03', amountCents: 5000 },
      ],
      range: { from: '2026-12-01', to: '2026-12-07' },
    });

    expect(summary).toMatchObject({
      distanceKm: 400,
      energyKwh: 48,
      energyCostCents: 8604,
      otherExpensesCents: 5000,
      rechargeCount: 2,
    });
  });

  it('averages the price paid per kWh without free recharges', () => {
    const summary = computeSummary({ initialOdometerKm, recharges, expenses: [] });
    // (R$ 21,60 + R$ 86,04) ÷ (24 + 36) kWh = R$ 1,794/kWh.
    expect(summary.averagePricePerKwhCents).toBeCloseTo(179.4);
  });
});

describe('computePeriodRates', () => {
  const summary = { distanceKm: 1320, totalCostCents: 11820 };

  it('spreads distance and cost over the calendar days since the first record', () => {
    expect(
      computePeriodRates({
        summary,
        range: null,
        firstRecordDate: '2026-11-08',
        today: '2026-12-07',
      }),
    ).toEqual({
      days: 30,
      kmPerDay: 44,
      costPerDayCents: 394,
      monthlyAverageCents: 394 * (365.25 / 12),
    });
  });

  it('starts a period at the first record when the data is newer than the period', () => {
    const rates = computePeriodRates({
      summary,
      range: { from: '2026-01-01', to: '2026-12-07' },
      firstRecordDate: '2026-11-08',
      today: '2026-12-07',
    });
    expect(rates?.days).toBe(30);
  });

  it('has no monthly average for periods shorter than a month', () => {
    const rates = computePeriodRates({
      summary,
      range: { from: '2026-12-01', to: '2026-12-07' },
      firstRecordDate: '2026-11-08',
      today: '2026-12-07',
    });
    expect(rates).toMatchObject({ days: 7, monthlyAverageCents: null });
  });

  it('is null without any record', () => {
    expect(
      computePeriodRates({ summary, range: null, firstRecordDate: null, today: '2026-12-07' }),
    ).toBeNull();
  });
});
