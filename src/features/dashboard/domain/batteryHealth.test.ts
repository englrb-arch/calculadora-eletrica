import { estimateBatteryHealth } from './batteryHealth';
import type { RechargeEntry } from './metrics';

const recharge = (entry: Partial<RechargeEntry> & { date: string }): RechargeEntry => ({
  odometerKm: 0,
  energyKwh: 30,
  costCents: 2700,
  ...entry,
});

describe('estimateBatteryHealth', () => {
  it('derives the capacity from the car panel energy and the battery drop', () => {
    const health = estimateBatteryHealth(
      [
        recharge({ date: '2026-11-01', endPercent: 100 }),
        // 250 km at 12 kWh/100 km = 30 kWh used for an 80% drop: 37,5 kWh.
        recharge({
          date: '2026-11-08',
          startPercent: 20,
          endPercent: 90,
          panelDistanceKm: 250,
          panelConsumptionKwhPer100Km: 12,
        }),
      ],
      39.4,
    );

    expect(health?.samples).toEqual([{ date: '2026-11-08', capacityKwh: 37.5, dropPercent: 80 }]);
    expect(health?.healthPercent).toBeCloseTo(95.2, 1);
  });

  it('ignores small drops and readings that cannot be a battery', () => {
    expect(
      estimateBatteryHealth(
        [
          recharge({ date: '2026-11-01', endPercent: 80 }),
          recharge({
            date: '2026-11-02',
            startPercent: 60,
            endPercent: 100,
            panelDistanceKm: 60,
            panelConsumptionKwhPer100Km: 12,
          }),
          recharge({
            date: '2026-11-09',
            startPercent: 20,
            panelDistanceKm: 900,
            panelConsumptionKwhPer100Km: 12,
          }),
        ],
        39.4,
      ),
    ).toBeNull();
  });

  it('averages the latest three estimates', () => {
    const entries = [recharge({ date: '2026-01-01', endPercent: 100 })];
    [36, 37, 38, 39].forEach((kwh, index) => {
      entries.push(
        recharge({
          date: `2026-0${index + 2}-01`,
          startPercent: 0,
          endPercent: 100,
          panelDistanceKm: kwh * 10,
          panelConsumptionKwhPer100Km: 10,
        }),
      );
    });
    expect(estimateBatteryHealth(entries, 40)?.capacityKwh).toBeCloseTo(38);
  });
});
