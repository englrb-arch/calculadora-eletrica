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
        carPriceDifference: '',
        purchaseOdometer: '',
      }),
    ).toEqual({ fuelPriceCentsPerLiter: 629, kmPerLiter: 10.5 });
  });

  it('keeps the optional city efficiency', () => {
    expect(
      combustionReferenceFormSchema.parse({
        fuelPricePerLiter: '6,29',
        kmPerLiterCity: '9,2',
        kmPerLiter: '12,8',
        carPriceDifference: '',
        purchaseOdometer: '',
      }),
    ).toEqual({ fuelPriceCentsPerLiter: 629, kmPerLiter: 12.8, kmPerLiterCity: 9.2 });
  });

  it('rejects a city efficiency of zero', () => {
    const result = combustionReferenceFormSchema.safeParse({
      fuelPricePerLiter: '6,29',
      kmPerLiterCity: '0',
      kmPerLiter: '12,8',
      carPriceDifference: '',
      purchaseOdometer: '',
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
      carPriceDifference: '',
      purchaseOdometer: '',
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
      carPriceDifference: '',
      purchaseOdometer: '',
    });
  });

  it('fills the saved reference', () => {
    expect(
      toCombustionReferenceFormInput({ fuelPriceCentsPerLiter: 629, kmPerLiter: 10.5 }),
    ).toEqual({
      fuelPricePerLiter: '6,29',
      kmPerLiterCity: '',
      kmPerLiter: '10,5',
      carPriceDifference: '',
      purchaseOdometer: '',
    });
    expect(
      toCombustionReferenceFormInput({
        fuelPriceCentsPerLiter: 629,
        kmPerLiter: 12.8,
        kmPerLiterCity: 9.2,
      }),
    ).toEqual({
      fuelPricePerLiter: '6,29',
      kmPerLiterCity: '9,2',
      kmPerLiter: '12,8',
      carPriceDifference: '',
      purchaseOdometer: '',
    });
  });
});

describe('combustionReferenceFormSchema, payback', () => {
  it('keeps the price difference of the cars in cents', () => {
    expect(
      combustionReferenceFormSchema.parse({
        fuelPricePerLiter: '6,29',
        kmPerLiterCity: '',
        kmPerLiter: '12',
        carPriceDifference: '15.000,00',
        purchaseOdometer: '',
      }),
    ).toEqual({ fuelPriceCentsPerLiter: 629, kmPerLiter: 12, carPriceDifferenceCents: 1_500_000 });
  });
});
