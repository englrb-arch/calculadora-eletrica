import { lossFor, measureChargingLoss, overallLossPercent } from './chargingLoss';
import type { Recharge } from './recharge';

const capacityKwh = 40;
let nextId = 0;
function recharge(fields: Partial<Recharge>): Recharge {
  nextId += 1;
  return {
    id: `r${nextId}`,
    vehicleId: 'v1',
    date: '2026-12-01',
    location: 'home',
    energyKwh: 10,
    costCents: 900,
    odometerKm: 1000 + nextId,
    ...fields,
  };
}

describe('measureChargingLoss', () => {
  it('compares the energy that reached the battery with what the charger delivered', () => {
    // 40 kWh × 45% = 18 kWh into the battery; the charger delivered 20 kWh: 10% lost.
    const home = recharge({ energyKwh: 20, costCents: 1800, startPercent: 30, endPercent: 75 });
    // 40 kWh × 50% = 20 kWh into the battery; the charger delivered 25 kWh: 20% lost.
    const publicCharger = recharge({
      location: 'public',
      energyKwh: 25,
      costCents: 5975,
      startPercent: 20,
      endPercent: 70,
    });

    const result = measureChargingLoss([home, publicCharger], capacityKwh);

    expect(result.byLocation.home).toEqual({
      lossPercent: 10,
      samples: 1,
      chargerKwh: 20,
      batteryKwh: 18,
      lostKwh: 2,
      lostCostCents: 180,
    });
    expect(result.byLocation.public?.lossPercent).toBe(20);
    // Overall: 38 kWh into the battery out of 45 kWh delivered.
    expect(result.overall?.lossPercent).toBeCloseTo((7 / 45) * 100);
  });

  it('weights each location by energy, not by number of recharges', () => {
    const small = recharge({ energyKwh: 10, startPercent: 20, endPercent: 42.5 }); // 9 kWh: 10%
    const large = recharge({ energyKwh: 30, startPercent: 10, endPercent: 70 }); // 24 kWh: 20%

    expect(measureChargingLoss([small, large], capacityKwh).byLocation.home?.lossPercent).toBe(
      17.5,
    );
  });

  it('ignores recharges that cannot measure the loss reliably', () => {
    const result = measureChargingLoss(
      [
        // Energy estimated from the battery %: it would only measure the assumed loss.
        recharge({ energySource: 'batteryEstimate', startPercent: 20, endPercent: 80 }),
        // Missing a percentage.
        recharge({ startPercent: 20 }),
        // Less than 20 points: one rounding point on the car's display would skew it.
        recharge({ startPercent: 36, endPercent: 50 }),
      ],
      capacityKwh,
    );

    expect(result).toEqual({ byLocation: {}, overall: null });
  });

  it('counts the lost cost of every recharge at a location, measured or not', () => {
    const measured = recharge({ energyKwh: 20, costCents: 1800, startPercent: 30, endPercent: 75 });
    const notMeasured = recharge({ energyKwh: 10, costCents: 1000 });

    const home = measureChargingLoss([measured, notMeasured], capacityKwh).byLocation.home;

    // 10% of R$ 28,00 paid at home; 10% of the 30 kWh delivered.
    expect(home).toMatchObject({ samples: 1, lostCostCents: 280, lostKwh: 3 });
  });
});

describe('lossFor', () => {
  const measured = {
    home: {
      lossPercent: 12.4,
      samples: 2,
      chargerKwh: 0,
      batteryKwh: 0,
      lostKwh: 0,
      lostCostCents: 0,
    },
    public: {
      lossPercent: 15,
      samples: 1,
      chargerKwh: 0,
      batteryKwh: 0,
      lostKwh: 0,
      lostCostCents: 0,
    },
    work: {
      lossPercent: 55,
      samples: 3,
      chargerKwh: 0,
      batteryKwh: 0,
      lostKwh: 0,
      lostCostCents: 0,
    },
  };

  it('uses the loss measured at the location once there are enough recharges', () => {
    expect(lossFor('home', { measured, assumedPercent: 10 })).toEqual({
      percent: 12,
      measured: true,
    });
  });

  it('keeps the assumed loss with too few measurements or an implausible result', () => {
    expect(lossFor('public', { measured, assumedPercent: 10 })).toEqual({
      percent: 10,
      measured: false,
    });
    expect(lossFor('work', { measured, assumedPercent: 10 })).toEqual({
      percent: 10,
      measured: false,
    });
    expect(lossFor('free', { measured, assumedPercent: 10 })).toEqual({
      percent: 10,
      measured: false,
    });
  });
});

describe('overallLossPercent', () => {
  const measurement = (lossPercent: number, samples: number) => ({
    lossPercent,
    samples,
    chargerKwh: 0,
    batteryKwh: 0,
    lostKwh: 0,
    lostCostCents: 0,
  });

  it('uses the overall measured loss once reliable', () => {
    expect(overallLossPercent({ byLocation: {}, overall: measurement(12.5, 2) }, 10)).toBe(12.5);
  });

  it('keeps the assumption otherwise', () => {
    expect(overallLossPercent({ byLocation: {}, overall: null }, 10)).toBe(10);
    expect(overallLossPercent({ byLocation: {}, overall: measurement(12.5, 1) }, 10)).toBe(10);
    expect(overallLossPercent({ byLocation: {}, overall: measurement(60, 5) }, 10)).toBe(10);
  });
});
