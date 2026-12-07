import { energyFromBatteryPercent } from './batteryEnergy';

describe('energyFromBatteryPercent', () => {
  it('converts the battery percentage gained into kWh in the battery and from the outlet', () => {
    // 39,4 kWh × (50% − 36%) = 5,52 kWh; with 10% lost while charging, 5,52 ÷ 0,9 = 6,13 kWh.
    expect(
      energyFromBatteryPercent({
        capacityKwh: 39.4,
        startPercent: 36,
        endPercent: 50,
        chargingLossPercent: 10,
      }),
    ).toEqual({ batteryKwh: 5.52, gridKwh: 6.13 });
  });

  it('uses the battery energy as is when no loss is assumed', () => {
    expect(
      energyFromBatteryPercent({
        capacityKwh: 40,
        startPercent: 20,
        endPercent: 100,
        chargingLossPercent: 0,
      }),
    ).toEqual({ batteryKwh: 32, gridKwh: 32 });
  });
});
