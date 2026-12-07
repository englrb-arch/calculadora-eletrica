import {
  computeAutonomy,
  computeAutonomyByMonth,
  computeAutonomyTrend,
  fullChargeCostCents,
  type AutonomyInput,
} from './autonomy';

const base = { initialOdometerKm: 1000, capacityKwh: 40, chargingLossPercent: 10 };

describe('computeAutonomy', () => {
  it('uses the car panel consumption when informed', () => {
    const input: AutonomyInput = {
      ...base,
      recharges: [
        // 200 km at 12,5 kWh/100 km per the car: 25 kWh out of the battery.
        {
          date: '2026-11-10',
          odometerKm: 1200,
          energyKwh: 30,
          costCents: 0,
          panelConsumptionKwhPer100Km: 12.5,
        },
      ],
    };
    // 40 kWh ÷ 12,5 kWh/100 km = 320 km.
    expect(computeAutonomy(input)).toEqual({
      autonomyKm: 320,
      batteryKwhPer100Km: 12.5,
      distanceKm: 200,
      basis: 'panel',
    });
  });

  it('otherwise discounts the charging loss from the energy paid for', () => {
    const input: AutonomyInput = {
      ...base,
      // 300 km; 40 kWh from the charger, 36 kWh into the battery: 12 kWh/100 km.
      recharges: [{ date: '2026-11-10', odometerKm: 1300, energyKwh: 40, costCents: 0 }],
    };
    expect(computeAutonomy(input)).toMatchObject({
      autonomyKm: expect.closeTo(333.33, 2),
      batteryKwhPer100Km: expect.closeTo(12, 10),
      basis: 'recharges',
    });
  });

  it('says when it mixed both sources, and honours the period', () => {
    const input: AutonomyInput = {
      ...base,
      recharges: [
        {
          date: '2026-11-10',
          odometerKm: 1200,
          energyKwh: 30,
          costCents: 0,
          panelConsumptionKwhPer100Km: 12.5,
        },
        { date: '2026-12-02', odometerKm: 1500, energyKwh: 40, costCents: 0 },
      ],
    };
    expect(computeAutonomy(input)?.basis).toBe('mixed');
    expect(computeAutonomy(input, { from: '2026-12-01', to: '2026-12-31' })).toMatchObject({
      distanceKm: 300,
      basis: 'recharges',
    });
  });

  it('is null without distance', () => {
    expect(computeAutonomy({ ...base, recharges: [] })).toBeNull();
  });
});

describe('computeAutonomyByMonth', () => {
  it('lists the autonomy of each month with driving', () => {
    const months = computeAutonomyByMonth({
      ...base,
      recharges: [
        {
          date: '2026-11-10',
          odometerKm: 1200,
          energyKwh: 30,
          costCents: 0,
          panelConsumptionKwhPer100Km: 12.5,
        },
        {
          date: '2026-12-02',
          odometerKm: 1500,
          energyKwh: 30,
          costCents: 0,
          panelConsumptionKwhPer100Km: 16,
        },
      ],
    });
    expect(months).toEqual([
      { month: '2026-11', autonomyKm: 320, distanceKm: 200 },
      { month: '2026-12', autonomyKm: 250, distanceKm: 300 },
    ]);
  });
});

describe('computeAutonomyTrend', () => {
  const recharges = [
    // Previous 90 days: 12,5 kWh/100 km (320 km).
    {
      date: '2026-07-01',
      odometerKm: 1400,
      energyKwh: 50,
      costCents: 0,
      panelConsumptionKwhPer100Km: 12.5,
    },
    // Last 90 days: 16 kWh/100 km (250 km).
    {
      date: '2026-11-01',
      odometerKm: 1800,
      energyKwh: 64,
      costCents: 0,
      panelConsumptionKwhPer100Km: 16,
    },
  ];

  it('compares the last 90 days with the 90 before', () => {
    expect(computeAutonomyTrend({ ...base, recharges }, '2026-12-07')).toEqual({
      recentKm: 250,
      previousKm: 320,
      changePercent: (250 / 320 - 1) * 100,
    });
  });

  it('needs enough driving in both windows', () => {
    expect(
      computeAutonomyTrend({ ...base, recharges: recharges.slice(1) }, '2026-12-07'),
    ).toBeNull();
  });
});

describe('fullChargeCostCents', () => {
  it('prices a full battery, including what is lost while charging', () => {
    // 40 kWh ÷ 0,9 = 44,4 kWh from the outlet × R$ 1,73.
    expect(
      fullChargeCostCents({
        capacityKwh: 40,
        chargingLossPercent: 10,
        averagePricePerKwhCents: 173,
      }),
    ).toBe(Math.round((40 / 0.9) * 173));
  });
});
