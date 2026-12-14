import { z } from 'zod';

import { decimalField, moneyField, optionalDecimalField } from '@/shared/lib/forms/fields';
import {
  formatDecimalInput,
  formatMoneyInput,
  parseIntegerInput,
  parseMoneyInput,
} from '@/shared/lib/forms/numberInput';

import { combustionReferenceSchema, type CombustionReference } from './combustion';

export const combustionReferenceFormSchema = z
  .object({
    fuelPricePerLiter: moneyField(),
    kmPerLiterCity: optionalDecimalField({ max: 100 }).refine(
      (value) => value === undefined || value > 0,
      { message: 'validation.invalidNumber' },
    ),
    kmPerLiter: decimalField({ max: 100 }),
    carPriceDifference: z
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
    purchaseOdometer: z
      .string()
      .trim()
      .transform((text, ctx) => {
        if (text === '') return undefined;
        const km = parseIntegerInput(text);
        if (km === null) {
          ctx.addIssue({ code: 'custom', message: 'validation.invalidWholeNumber' });
          return z.NEVER;
        }
        return km;
      }),
  })
  .transform(
    ({ fuelPricePerLiter, kmPerLiterCity, kmPerLiter, carPriceDifference, purchaseOdometer }) =>
      combustionReferenceSchema.parse({
        fuelPriceCentsPerLiter: fuelPricePerLiter,
        kmPerLiter,
        ...(kmPerLiterCity !== undefined && { kmPerLiterCity }),
        ...(carPriceDifference !== undefined && { carPriceDifferenceCents: carPriceDifference }),
        ...(purchaseOdometer !== undefined && { purchaseOdometerKm: purchaseOdometer }),
      }),
  );

export type CombustionReferenceFormInput = z.input<typeof combustionReferenceFormSchema>;

export function toCombustionReferenceFormInput(
  reference: CombustionReference | null,
): CombustionReferenceFormInput {
  return {
    fuelPricePerLiter: reference ? formatMoneyInput(reference.fuelPriceCentsPerLiter) : '',
    kmPerLiterCity: reference?.kmPerLiterCity ? formatDecimalInput(reference.kmPerLiterCity) : '',
    kmPerLiter: reference ? formatDecimalInput(reference.kmPerLiter) : '',
    carPriceDifference: reference?.carPriceDifferenceCents
      ? formatMoneyInput(reference.carPriceDifferenceCents)
      : '',
    purchaseOdometer: reference?.purchaseOdometerKm?.toString() ?? '',
  };
}
