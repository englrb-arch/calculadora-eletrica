import { z } from 'zod';

import { formatDecimalInput } from '@/shared/lib/forms/numberInput';

/** What the photo reader (the Cloudflare Worker in /worker) returns. Null: not read. */
export const panelReadingSchema = z.object({
  isTripScreen: z.boolean(),
  distanceKm: z.number().nonnegative().nullable(),
  consumptionKwhPer100Km: z.number().nonnegative().nullable(),
  averageSpeedKmh: z.number().nonnegative().nullable(),
  acPercent: z.number().min(0).max(100).nullable(),
});

export type PanelReading = z.infer<typeof panelReadingSchema>;

/** The recharge form fields a reading fills in, as text; figures not read are left out. */
export type PanelFormValues = Partial<{
  panelDistanceKm: string;
  panelConsumptionKwhPer100Km: string;
  panelAverageSpeedKmh: string;
  panelAcPercent: string;
}>;

export function toPanelFormValues(reading: PanelReading): PanelFormValues {
  const values: PanelFormValues = {};
  if (reading.distanceKm !== null) values.panelDistanceKm = formatDecimalInput(reading.distanceKm);
  if (reading.consumptionKwhPer100Km !== null) {
    values.panelConsumptionKwhPer100Km = formatDecimalInput(reading.consumptionKwhPer100Km);
  }
  if (reading.averageSpeedKmh !== null) {
    values.panelAverageSpeedKmh = formatDecimalInput(reading.averageSpeedKmh);
  }
  if (reading.acPercent !== null) values.panelAcPercent = String(Math.round(reading.acPercent));
  return values;
}
