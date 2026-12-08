import {
  combustionReferenceFormSchema,
  toCombustionReferenceFormInput,
} from './combustionReferenceForm';

describe('combustionReferenceFormSchema', () => {
  it('parses the fuel price into cents per liter and the efficiency into km/L', () => {
    expect(
      combustionReferenceFormSchema.parse({
        fuelPricePerLiter: '6,29',
        kmPerLiterCity: '',
        kmPerLiter: '10,5',
      }),
    ).toEqual({ fuelPriceCentsPerLiter: 629, kmPerLiter: 10.5 });
  });

  it('keeps the optional city efficiency', () => {
    expect(
      combustionReferenceFormSchema.parse({
        fuelPricePerLiter: '6,29',
        kmPerLiterCity: '9,2',
        kmPerLiter: '12,8',
      }),
    ).toEqual({ fuelPriceCentsPerLiter: 629, kmPerLiter: 12.8, kmPerLiterCity: 9.2 });
  });

  it('rejects a city efficiency of zero', () => {
    const result = combustionReferenceFormSchema.safeParse({
      fuelPricePerLiter: '6,29',
      kmPerLiterCity: '0',
      kmPerLiter: '12,8',
    });
    expect(result.error?.issues.map((issue) => issue.message)).toEqual([
      'validation.invalidNumber',
    ]);
  });

  it('requires both values', () => {
    const result = combustionReferenceFormSchema.safeParse({
      fuelPricePerLiter: '',
      kmPerLiterCity: '',
      kmPerLiter: '',
    });
    expect(result.error?.issues.map((issue) => issue.message)).toEqual([
      'validation.required',
      'validation.required',
    ]);
  });
});

describe('toCombustionReferenceFormInput', () => {
  it('starts empty', () => {
    expect(toCombustionReferenceFormInput(null)).toEqual({
      fuelPricePerLiter: '',
      kmPerLiterCity: '',
      kmPerLiter: '',
    });
  });

  it('fills the saved reference', () => {
    expect(
      toCombustionReferenceFormInput({ fuelPriceCentsPerLiter: 629, kmPerLiter: 10.5 }),
    ).toEqual({ fuelPricePerLiter: '6,29', kmPerLiterCity: '', kmPerLiter: '10,5' });
    expect(
      toCombustionReferenceFormInput({
        fuelPriceCentsPerLiter: 629,
        kmPerLiter: 12.8,
        kmPerLiterCity: 9.2,
      }),
    ).toEqual({ fuelPricePerLiter: '6,29', kmPerLiterCity: '9,2', kmPerLiter: '12,8' });
  });
});
