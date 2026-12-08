import { z } from 'zod';

import { decimalField, moneyField, optionalDecimalField } from '@/shared/lib/forms/fields';
import { formatDecimalInput, formatMoneyInput } from '@/shared/lib/forms/numberInput';

import { combustionReferenceSchema, type CombustionReference } from './combustion';

export const combustionReferenceFormSchema = z
  .object({
    fuelPricePerLiter: moneyField(),
    kmPerLiterCity: optionalDecimalField({ max: 100 }).refine(
      (value) => value === undefined || value > 0,
      { message: 'validation.invalidNumber' },
    ),
    kmPerLiter: decimalField({ max: 100 }),
  })
  .transform(({ fuelPricePerLiter, kmPerLiterCity, kmPerLiter }) =>
    combustionReferenceSchema.parse({
      fuelPriceCentsPerLiter: fuelPricePerLiter,
      kmPerLiter,
      ...(kmPerLiterCity !== undefined && { kmPerLiterCity }),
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
  };
}
