import { toVehicle, toVehicleFormInput, vehicleFormSchema } from './vehicleForm';

describe('vehicleFormSchema', () => {
  it('parses Brazilian-formatted text into numbers', () => {
    const result = vehicleFormSchema.parse({
      name: ' Geely EX2 ',
      batteryCapacityKwh: '39,4',
      initialOdometerKm: '15.200',
      chargingLossPercent: '12',
      homePricePerKwh: '',
      monthlyBudget: '',
    });

    expect(result).toEqual({
      name: 'Geely EX2',
      batteryCapacityKwh: 39.4,
      initialOdometerKm: 15200,
      chargingLossPercent: 12,
    });
  });

  it('reports each problem with an i18n key', () => {
    const result = vehicleFormSchema.safeParse({
      name: '',
      batteryCapacityKwh: 'abc',
      initialOdometerKm: '15,5',
      chargingLossPercent: '10',
      homePricePerKwh: '',
      monthlyBudget: '',
    });

    expect(result.success).toBe(false);
    const messages = Object.fromEntries(
      (result.error?.issues ?? []).map((issue) => [issue.path[0], issue.message]),
    );
    expect(messages).toEqual({
      name: 'validation.required',
      batteryCapacityKwh: 'validation.invalidNumber',
      initialOdometerKm: 'validation.invalidWholeNumber',
    });
  });

  it('rejects an implausibly large battery', () => {
    const result = vehicleFormSchema.safeParse({
      name: 'EX2',
      batteryCapacityKwh: '3940',
      initialOdometerKm: '0',
      chargingLossPercent: '10',
      homePricePerKwh: '',
      monthlyBudget: '',
    });

    expect(result.error?.issues[0]?.message).toBe('validation.tooLarge');
  });

  it('rejects an implausible charging loss', () => {
    const result = vehicleFormSchema.safeParse({
      name: 'EX2',
      batteryCapacityKwh: '39,4',
      initialOdometerKm: '0',
      chargingLossPercent: '60',
      homePricePerKwh: '',
      monthlyBudget: '',
    });

    expect(result.error?.issues[0]?.message).toBe('validation.tooLarge');
  });
});

describe('toVehicleFormInput', () => {
  it('starts empty, with the default charging loss, when there is no vehicle', () => {
    expect(toVehicleFormInput(null)).toEqual({
      name: '',
      batteryCapacityKwh: '',
      initialOdometerKm: '',
      chargingLossPercent: '10',
      homePricePerKwh: '',
      monthlyBudget: '',
    });
  });

  it('fills the form with an existing vehicle, using a decimal comma', () => {
    const input = toVehicleFormInput({
      id: 'v1',
      name: 'EX2',
      batteryCapacityKwh: 39.4,
      initialOdometerKm: 15200,
    });

    expect(input).toEqual({
      name: 'EX2',
      batteryCapacityKwh: '39,4',
      initialOdometerKm: '15200',
      chargingLossPercent: '10',
      homePricePerKwh: '',
      monthlyBudget: '',
    });
  });
});

describe('toVehicle', () => {
  it('combines the form values with the id', () => {
    const values = {
      name: 'EX2',
      batteryCapacityKwh: 39.4,
      initialOdometerKm: 15200,
      chargingLossPercent: 12,
    };
    expect(
      toVehicle({ ...values, homePricePerKwh: undefined, monthlyBudget: undefined }, 'v1'),
    ).toEqual({
      id: 'v1',
      ...values,
    });
  });

  it('keeps the home tariff in cents per kWh', () => {
    const vehicle = toVehicle(
      {
        name: 'EX2',
        batteryCapacityKwh: 39.4,
        initialOdometerKm: 0,
        chargingLossPercent: 10,
        homePricePerKwh: 0.8935,
        monthlyBudget: 30000,
      },
      'v1',
    );
    expect(vehicle.homePriceCentsPerKwh).toBe(89.35);
    expect(vehicle.monthlyBudgetCents).toBe(30000);
    expect(toVehicleFormInput(vehicle)).toMatchObject({
      homePricePerKwh: '0,8935',
      monthlyBudget: '300,00',
    });
  });
});
