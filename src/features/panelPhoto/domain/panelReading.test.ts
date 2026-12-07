import { panelReadingSchema, toPanelFormValues } from './panelReading';

describe('panelReadingSchema', () => {
  it('accepts what the photo reader returns', () => {
    const reading = {
      isTripScreen: true,
      distanceKm: 199,
      consumptionKwhPer100Km: 13.5,
      averageSpeedKmh: 56,
      acPercent: null,
    };
    expect(panelReadingSchema.parse(reading)).toEqual(reading);
  });

  it('rejects anything else', () => {
    expect(panelReadingSchema.safeParse({ isTripScreen: true }).success).toBe(false);
  });
});

describe('toPanelFormValues', () => {
  it('turns the figures read into form text, skipping what was not read', () => {
    expect(
      toPanelFormValues({
        isTripScreen: true,
        distanceKm: 199,
        consumptionKwhPer100Km: 13.5,
        averageSpeedKmh: 56,
        acPercent: null,
      }),
    ).toEqual({
      panelDistanceKm: '199',
      panelConsumptionKwhPer100Km: '13,5',
      panelAverageSpeedKmh: '56',
    });
  });

  it('rounds the A/C share to a whole percentage', () => {
    expect(
      toPanelFormValues({
        isTripScreen: true,
        distanceKm: null,
        consumptionKwhPer100Km: null,
        averageSpeedKmh: null,
        acPercent: 1.4,
      }),
    ).toEqual({ panelAcPercent: '1' });
  });
});
