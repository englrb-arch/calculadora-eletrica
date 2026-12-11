import type { Recharge } from './recharge';
import {
  createRechargeFormSchema,
  energyModeOf,
  sortNewestFirst,
  toRecharge,
  toRechargeFormInput,
  type RechargeFormInput,
} from './rechargeForm';

// Geely EX2 battery, assuming 10% is lost while charging.
const rechargeFormSchema = createRechargeFormSchema({ capacityKwh: 39.4, chargingLossPercent: 10 });

const filled: RechargeFormInput = {
  date: '02/12/2026',
  location: 'home',
  energyMode: 'charger',
  energyKwh: '30,5',
  costMode: 'total',
  cost: '27,45',
  odometerKm: '15.200',
  startPercent: '',
  endPercent: '',
  usage: '',
  panelDistanceKm: '',
  panelConsumptionKwhPer100Km: '',
  panelAverageSpeedKmh: '',
  panelAcPercent: '',
  chargerType: '',
  durationMinutes: '',
  stationName: '',
};

function messagesOf(input: RechargeFormInput) {
  const result = rechargeFormSchema.safeParse(input);
  return Object.fromEntries(
    (result.error?.issues ?? []).map((issue) => [issue.path[0], issue.message]),
  );
}

describe('rechargeFormSchema', () => {
  it('parses a recharge paid by total amount', () => {
    expect(rechargeFormSchema.parse(filled)).toEqual({
      date: '2026-12-02',
      location: 'home',
      energyKwh: 30.5,
      costCents: 2745,
      odometerKm: 15200,
      startPercent: undefined,
      endPercent: undefined,
    });
  });

  it('computes the total from a price per kWh', () => {
    const values = rechargeFormSchema.parse({ ...filled, costMode: 'perKwh', cost: '0,90' });
    expect(values.costCents).toBe(2745);
  });

  it('accepts a cost typed with the currency symbol', () => {
    expect(rechargeFormSchema.parse({ ...filled, cost: 'R$ 27,45' }).costCents).toBe(2745);
  });

  it('ignores the cost of a free recharge', () => {
    expect(rechargeFormSchema.parse({ ...filled, location: 'free', cost: '' }).costCents).toBe(0);
  });

  it('requires a valid cost for a paid recharge', () => {
    expect(messagesOf({ ...filled, cost: '' })).toEqual({ cost: 'validation.required' });
    expect(messagesOf({ ...filled, cost: 'caro' })).toEqual({ cost: 'validation.invalidNumber' });
  });

  it('accepts optional battery percentages', () => {
    const values = rechargeFormSchema.parse({ ...filled, startPercent: '20', endPercent: '90' });
    expect(values).toMatchObject({ startPercent: 20, endPercent: 90 });
  });

  it('rejects an end percentage that is not above the start, and a bad cost, together', () => {
    expect(messagesOf({ ...filled, cost: '', startPercent: '80', endPercent: '50' })).toEqual({
      cost: 'validation.required',
      endPercent: 'validation.endNotAboveStart',
    });
  });

  it('requires the charger kWh when informing energy that way', () => {
    expect(messagesOf({ ...filled, energyKwh: '' })).toEqual({ energyKwh: 'validation.required' });
    expect(messagesOf({ ...filled, energyKwh: '0' })).toEqual({
      energyKwh: 'validation.mustBePositive',
    });
  });

  it('rejects an impossible date and a percentage above 100', () => {
    expect(messagesOf({ ...filled, date: '31/02/2026', endPercent: '120' })).toEqual({
      date: 'validation.invalidDate',
      endPercent: 'validation.invalidPercent',
    });
  });
});

const recharge: Recharge = {
  id: 'r1',
  vehicleId: 'v1',
  date: '2026-12-02',
  location: 'public',
  energyKwh: 30.5,
  costCents: 7290,
  odometerKm: 15200,
  startPercent: 20,
};

describe('rechargeFormSchema, by battery percentage', () => {
  const byPercent: RechargeFormInput = {
    ...filled,
    energyMode: 'battery',
    energyKwh: '',
    costMode: 'perKwh',
    cost: '0,90',
    startPercent: '36',
    endPercent: '50',
  };

  it('estimates the energy paid for from the % gained and marks it as an estimate', () => {
    // 39,4 kWh × 14% = 5,52 kWh in the battery; ÷ 0,9 = 6,13 kWh from the outlet.
    expect(rechargeFormSchema.parse(byPercent)).toMatchObject({
      energyKwh: 6.13,
      energySource: 'batteryEstimate',
      startPercent: 36,
      endPercent: 50,
      costCents: 552,
    });
  });

  it('uses the loss measured at the location once it is reliable', () => {
    const measuredAtHome = {
      lossPercent: 20,
      samples: 2,
      chargerKwh: 0,
      batteryKwh: 0,
      lostKwh: 0,
      lostCostCents: 0,
    };
    const schema = createRechargeFormSchema({
      capacityKwh: 39.4,
      chargingLossPercent: 10,
      measuredLoss: { home: measuredAtHome },
    });

    // 5,52 kWh ÷ 0,8 = 6,9 kWh at home; elsewhere the assumed 10% still applies.
    expect(schema.parse(byPercent).energyKwh).toBe(6.9);
    expect(schema.parse({ ...byPercent, location: 'public' }).energyKwh).toBe(6.13);
  });

  it('ignores any kWh typed while informing energy by percentage', () => {
    expect(rechargeFormSchema.parse({ ...byPercent, energyKwh: '99' }).energyKwh).toBe(6.13);
  });

  it('requires both percentages', () => {
    expect(messagesOf({ ...byPercent, startPercent: '', endPercent: '' })).toEqual({
      startPercent: 'validation.required',
      endPercent: 'validation.required',
    });
  });

  it('requires the battery to have gained charge', () => {
    expect(messagesOf({ ...byPercent, startPercent: '50', endPercent: '36' })).toEqual({
      endPercent: 'validation.endNotAboveStart',
    });
  });

  it('does not blame a valid cost for an energy problem', () => {
    expect(messagesOf({ ...byPercent, startPercent: '' })).toEqual({
      startPercent: 'validation.required',
    });
  });
});

describe('rechargeFormSchema, car panel and usage', () => {
  it('reads the trip screen figures typed the Brazilian way', () => {
    const values = rechargeFormSchema.parse({
      ...filled,
      usage: 'mixed',
      panelDistanceKm: '199,0',
      panelConsumptionKwhPer100Km: '13,5',
      panelAverageSpeedKmh: '57',
      panelAcPercent: '1',
    });
    expect(values).toMatchObject({
      usage: 'mixed',
      panelDistanceKm: 199,
      panelConsumptionKwhPer100Km: 13.5,
      panelAverageSpeedKmh: 57,
      panelAcPercent: 1,
    });
  });

  it('leaves them out when not informed', () => {
    expect(rechargeFormSchema.parse(filled)).toMatchObject({
      usage: undefined,
      panelDistanceKm: undefined,
      panelConsumptionKwhPer100Km: undefined,
    });
  });

  it('rejects implausible figures', () => {
    expect(
      messagesOf({ ...filled, panelConsumptionKwhPer100Km: '135', panelDistanceKm: 'muito' }),
    ).toEqual({
      panelConsumptionKwhPer100Km: 'validation.tooLarge',
      panelDistanceKm: 'validation.invalidNumber',
    });
  });
});

describe('toRechargeFormInput', () => {
  it('starts a new recharge today, at home, by total amount', () => {
    expect(toRechargeFormInput(null, '2026-12-03')).toEqual({
      date: '03/12/2026',
      location: 'home',
      energyMode: 'charger',
      energyKwh: '',
      costMode: 'total',
      cost: '',
      odometerKm: '',
      startPercent: '',
      endPercent: '',
      usage: '',
      panelDistanceKm: '',
      panelConsumptionKwhPer100Km: '',
      panelAverageSpeedKmh: '',
      panelAcPercent: '',
      chargerType: '',
      durationMinutes: '',
      stationName: '',
    });
  });

  it('repeats how energy was informed last time, priced per kWh when by percentage', () => {
    expect(toRechargeFormInput(null, '2026-12-03', 'battery')).toMatchObject({
      energyMode: 'battery',
      costMode: 'perKwh',
    });
  });

  it('fills the form with an existing recharge', () => {
    expect(toRechargeFormInput(recharge, '2026-12-03')).toEqual({
      date: '02/12/2026',
      location: 'public',
      energyMode: 'charger',
      energyKwh: '30,5',
      costMode: 'total',
      cost: '72,90',
      odometerKm: '15200',
      startPercent: '20',
      endPercent: '',
      usage: '',
      panelDistanceKm: '',
      panelConsumptionKwhPer100Km: '',
      panelAverageSpeedKmh: '',
      panelAcPercent: '',
      chargerType: '',
      durationMinutes: '',
      stationName: '',
    });
  });

  it('leaves the cost empty for a free recharge', () => {
    const input = toRechargeFormInput(
      { ...recharge, location: 'free', costCents: 0 },
      '2026-12-03',
    );
    expect(input.cost).toBe('');
  });
});

describe('toRecharge', () => {
  it('round-trips an existing recharge through the form', () => {
    const values = rechargeFormSchema.parse(toRechargeFormInput(recharge, '2026-12-03'));
    expect(toRecharge(values, { id: 'r1', vehicleId: 'v1' })).toEqual(recharge);
  });

  it('round-trips the car panel figures and the usage', () => {
    const withPanel: Recharge = {
      ...recharge,
      usage: 'highway',
      panelDistanceKm: 199,
      panelConsumptionKwhPer100Km: 13.5,
      panelAverageSpeedKmh: 72,
      panelAcPercent: 1,
    };
    const values = rechargeFormSchema.parse(toRechargeFormInput(withPanel, '2026-12-03'));
    expect(toRecharge(values, { id: 'r1', vehicleId: 'v1' })).toEqual(withPanel);
  });

  it('round-trips a recharge informed by battery percentage', () => {
    const estimated: Recharge = {
      ...recharge,
      location: 'home',
      energyKwh: 6.13,
      costCents: 552,
      startPercent: 36,
      endPercent: 50,
      energySource: 'batteryEstimate',
    };
    const input = toRechargeFormInput(estimated, '2026-12-03');
    expect(input).toMatchObject({ energyMode: 'battery', energyKwh: '' });
    const values = rechargeFormSchema.parse(input);
    expect(toRecharge(values, { id: 'r1', vehicleId: 'v1' })).toEqual(estimated);
  });
});

describe('energyModeOf', () => {
  it('tells how a recharge informed its energy', () => {
    expect(energyModeOf({ energySource: 'batteryEstimate' })).toBe('battery');
    expect(energyModeOf({})).toBe('charger');
  });
});

describe('sortNewestFirst', () => {
  it('orders by date, then by odometer, newest first', () => {
    const sorted = sortNewestFirst([
      { id: 'a', date: '2026-01-10', odometerKm: 100 },
      { id: 'b', date: '2026-02-01', odometerKm: 300 },
      { id: 'c', date: '2026-01-10', odometerKm: 200 },
    ]);
    expect(sorted.map((item) => item.id)).toEqual(['b', 'c', 'a']);
  });
});

describe('rechargeFormSchema, charging session', () => {
  it('reads the charger type and the charging time', () => {
    expect(
      rechargeFormSchema.parse({ ...filled, chargerType: 'dc', durationMinutes: '1h05' }),
    ).toMatchObject({ chargerType: 'dc', durationMinutes: 65 });
  });

  it('rejects a time it cannot read', () => {
    expect(messagesOf({ ...filled, durationMinutes: '1,5' })).toEqual({
      durationMinutes: 'validation.invalidDuration',
    });
  });
});

describe('toRechargeFormInput with the home tariff', () => {
  it('starts a new recharge at home priced by the tariff', () => {
    expect(toRechargeFormInput(null, '2026-12-11', 'charger', 89.35)).toMatchObject({
      location: 'home',
      costMode: 'perKwh',
      cost: '0,8935',
    });
  });

  it('shows the session of a saved recharge', () => {
    const input = toRechargeFormInput(
      {
        id: 'r1',
        vehicleId: 'v1',
        date: '2026-12-01',
        location: 'public',
        energyKwh: 30,
        costCents: 6000,
        odometerKm: 1000,
        chargerType: 'dc',
        durationMinutes: 50,
      },
      '2026-12-11',
    );
    expect(input).toMatchObject({ chargerType: 'dc', durationMinutes: '50 min' });
  });
});

describe('rechargeFormSchema, station', () => {
  it('keeps a trimmed station name and drops an empty one', () => {
    expect(
      rechargeFormSchema.parse({ ...filled, location: 'public', stationName: ' Eletroposto X ' }),
    ).toMatchObject({ stationName: 'Eletroposto X' });
    expect(rechargeFormSchema.parse(filled).stationName).toBeUndefined();
  });
});
