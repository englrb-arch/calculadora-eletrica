import { z } from 'zod';

import {
  decimalField,
  integerField,
  optionalDecimalField,
  requiredText,
} from '@/shared/lib/forms/fields';
import {
  formatDecimalInput,
  formatMoneyInput,
  parseMoneyInput,
} from '@/shared/lib/forms/numberInput';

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
  monthlyBudget: z
    .string()
    .trim()
    .transform((text, ctx) => {
      if (text === '') return undefined;
      const cents = parseMoneyInput(text);
      if (cents === null || cents <= 0) {
        ctx.addIssue({ code: 'custom', message: 'validation.invalidNumber' });
        return z.NEVER;
      }
      return cents;
    }),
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
    monthlyBudget: vehicle?.monthlyBudgetCents ? formatMoneyInput(vehicle.monthlyBudgetCents) : '',
  };
}

export function toVehicle(
  { homePricePerKwh, monthlyBudget, ...values }: VehicleFormValues,
  id: string,
): Vehicle {
  return vehicleSchema.parse({
    id,
    ...values,
    ...(monthlyBudget !== undefined && { monthlyBudgetCents: monthlyBudget }),
    ...(homePricePerKwh !== undefined && {
      homePriceCentsPerKwh: Number((homePricePerKwh * 100).toFixed(2)),
    }),
  });
}
