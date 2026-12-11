import { z } from 'zod';

import {
  decimalField,
  integerField,
  optionalDecimalField,
  requiredText,
} from '@/shared/lib/forms/fields';
import { formatDecimalInput } from '@/shared/lib/forms/numberInput';

import { chargingLossOf, vehicleSchema, type Vehicle } from './vehicle';

export const vehicleNameMaxLength = 60;

export const vehicleFormSchema = z.object({
  name: requiredText.pipe(z.string().max(vehicleNameMaxLength, { error: 'validation.tooLong' })),
  batteryCapacityKwh: decimalField({ max: 300 }),
  initialOdometerKm: integerField(),
  chargingLossPercent: integerField().pipe(z.number().max(50, { error: 'validation.tooLarge' })),
  homePricePerKwh: optionalDecimalField({ max: 10 }).refine(
    (value) => value === undefined || value > 0,
    { message: 'validation.invalidNumber' },
  ),
});

/** What the inputs hold (text). */
export type VehicleFormInput = z.input<typeof vehicleFormSchema>;
/** What a valid form produces (numbers). */
export type VehicleFormValues = z.output<typeof vehicleFormSchema>;

export function toVehicleFormInput(vehicle: Vehicle | null): VehicleFormInput {
  return {
    name: vehicle?.name ?? '',
    batteryCapacityKwh: vehicle ? formatDecimalInput(vehicle.batteryCapacityKwh) : '',
    initialOdometerKm: vehicle ? String(vehicle.initialOdometerKm) : '',
    chargingLossPercent: String(chargingLossOf(vehicle ?? {})),
    homePricePerKwh:
      vehicle?.homePriceCentsPerKwh === undefined
        ? ''
        : formatDecimalInput(Number((vehicle.homePriceCentsPerKwh / 100).toFixed(4))),
  };
}

export function toVehicle({ homePricePerKwh, ...values }: VehicleFormValues, id: string): Vehicle {
  return vehicleSchema.parse({
    id,
    ...values,
    ...(homePricePerKwh !== undefined && {
      homePriceCentsPerKwh: Number((homePricePerKwh * 100).toFixed(2)),
    }),
  });
}
