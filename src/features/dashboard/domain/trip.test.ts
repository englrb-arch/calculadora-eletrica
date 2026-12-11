import { planTrip, tripCostCents } from './trip';

// Geely EX2: 39,4 kWh; 15 kWh/100 km on the highway.
const base = {
  roundTrip: false,
  currentPercent: 90,
  reservePercent: 10,
  capacityKwh: 39.4,
  batteryKwhPer100Km: 15,
};

describe('planTrip', () => {
  it('arrives with room to spare on a short trip', () => {
    const plan = planTrip({ ...base, distanceKm: 100 });
    // 15 kWh = 38,1% of the battery.
    expect(plan.usesPercent).toBeCloseTo(38.07, 1);
    expect(plan.arrivalPercent).toBeCloseTo(51.93, 1);
    expect(plan).toMatchObject({ reachesWithReserve: true, missingPercent: 0, stops: 0 });
    // (90 − 10)% of 39,4 kWh at 15 kWh/100 km.
    expect(plan.rangeNowKm).toBeCloseTo(210.1, 0);
  });

  it('says how much to charge before leaving when it would arrive below the reserve', () => {
    const plan = planTrip({ ...base, distanceKm: 100, roundTrip: true, currentPercent: 70 });
    // 200 km use 76,1%: arriving at −6,1%, 16,1% short of the 10% reserve.
    expect(plan.totalKm).toBe(200);
    expect(plan.reachesWithReserve).toBe(false);
    expect(plan.missingPercent).toBeCloseTo(16.14, 1);
    expect(plan.stops).toBe(0);
  });

  it('counts DC stops when even a full battery is not enough', () => {
    // 500 km use 190,4%: 100% − 10% at the start, then stops adding 70% each (10% → 80%).
    expect(planTrip({ ...base, distanceKm: 500 }).stops).toBe(2);
  });
});

describe('tripCostCents', () => {
  it('pays for the energy lost while charging', () => {
    // 18 kWh into the battery with 10% loss = 20 kWh from the grid at R$ 0,90.
    expect(tripCostCents({ batteryKwh: 18, chargingLossPercent: 10, priceCentsPerKwh: 90 })).toBe(
      1800,
    );
  });
});
