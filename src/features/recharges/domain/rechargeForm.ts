import { z } from 'zod';

import { formatDate } from '@/shared/lib/format';
import {
  dateField,
  decimalField,
  integerField,
  optionalDecimalField,
  optionalPercentField,
} from '@/shared/lib/forms/fields';
import {
  formatDecimalInput,
  formatMoneyInput,
  parseDecimalInput,
  parseMoneyInput,
} from '@/shared/lib/forms/numberInput';

import { energyFromBatteryPercent } from './batteryEnergy';
import { lossFor, type ChargingLossReport } from './chargingLoss';
import {
  chargeLocations,
  costCentsFromUnitPrice,
  rechargeSchema,
  type ChargeLocation,
  type Recharge,
} from './recharge';
import type { RechargeHabits } from './habits';
import { chargerTypes, formatDuration, parseDurationInput } from './session';
import { rechargeUsages } from './usage';

/** How the user informs the cost: the amount paid, or the price per kWh. */
export const costModes = ['total', 'perKwh'] as const;
export type CostMode = (typeof costModes)[number];

/** How the user informs the energy: the charger's kWh, or the battery % gained. */
export const energyModes = ['charger', 'battery'] as const;
export type EnergyMode = (typeof energyModes)[number];

/** What the battery-% estimate needs: the vehicle's battery and the charging losses. */
export type BatteryInfo = {
  capacityKwh: number;
  /** The user's assumed loss, used until one is measured at the location. */
  chargingLossPercent: number;
  measuredLoss?: ChargingLossReport['byLocation'];
};

/** The loss applied to a battery-% recharge at a location. */
export function batteryLossFor(battery: BatteryInfo, location: ChargeLocation) {
  return lossFor(location, {
    measured: battery.measuredLoss ?? {},
    assumedPercent: battery.chargingLossPercent,
  });
}

const chargerEnergyField = decimalField({ max: 300 });

export function createRechargeFormSchema(battery: BatteryInfo) {
  return z
    .object({
      date: dateField(),
      location: z.enum(chargeLocations),
      energyMode: z.enum(energyModes),
      energyKwh: z.string(),
      costMode: z.enum(costModes),
      cost: z.string(),
      odometerKm: integerField(),
      startPercent: optionalPercentField(),
      endPercent: optionalPercentField(),
      // Empty means "not informed"; the chips can also be cleared.
      usage: z
        .union([z.literal(''), z.enum(rechargeUsages)])
        .transform((value) => value || undefined),
      panelDistanceKm: optionalDecimalField({ max: 2000 }),
      panelConsumptionKwhPer100Km: optionalDecimalField({ max: 100 }),
      panelAverageSpeedKmh: optionalDecimalField({ max: 200 }),
      panelAcPercent: optionalPercentField(),
      stationName: z
        .string()
        .trim()
        .max(40, { error: 'validation.tooLong' })
        .transform((value) => value || undefined),
      chargerType: z
        .union([z.literal(''), z.enum(chargerTypes)])
        .transform((value) => value || undefined),
      durationMinutes: z.string().transform((text, ctx) => {
        if (text.trim() === '') return undefined;
        const minutes = parseDurationInput(text);
        if (minutes === null || minutes === 0) {
          ctx.addIssue({ code: 'custom', message: 'validation.invalidDuration' });
          return z.NEVER;
        }
        if (minutes > 4320) {
          ctx.addIssue({ code: 'custom', message: 'validation.tooLarge' });
          return z.NEVER;
        }
        return minutes;
      }),
    })
    .transform(({ cost, costMode, energyMode, energyKwh, ...values }, ctx) => {
      let costCents = 0;
      let valid = true;
      const { startPercent, endPercent } = values;

      let energy = 0;
      if (energyMode === 'charger') {
        const parsed = chargerEnergyField.safeParse(energyKwh);
        if (parsed.success) energy = parsed.data;
        else {
          const message = parsed.error.issues[0]?.message ?? 'validation.invalidNumber';
          ctx.addIssue({ code: 'custom', path: ['energyKwh'], message });
          valid = false;
        }
      } else {
        for (const field of ['startPercent', 'endPercent'] as const) {
          if (values[field] === undefined) {
            ctx.addIssue({ code: 'custom', path: [field], message: 'validation.required' });
            valid = false;
          }
        }
        if (startPercent !== undefined && endPercent !== undefined && endPercent > startPercent) {
          energy = energyFromBatteryPercent({
            capacityKwh: battery.capacityKwh,
            chargingLossPercent: batteryLossFor(battery, values.location).percent,
            startPercent,
            endPercent,
          }).gridKwh;
        }
      }

      if (values.location !== 'free') {
        let costValid = true;
        if (costMode === 'total') {
          const total = parseMoneyInput(cost);
          if (total !== null) costCents = total;
          else costValid = false;
        } else {
          // The price per kWh can have more than two decimals (e.g. R$ 0,8935), so it isn't rounded.
          const price = parseDecimalInput(cost.replace(/R\$/i, ''));
          if (price !== null) costCents = costCentsFromUnitPrice(price * 100, energy);
          else costValid = false;
        }
        if (!costValid) {
          const message = cost.trim() === '' ? 'validation.required' : 'validation.invalidNumber';
          ctx.addIssue({ code: 'custom', path: ['cost'], message });
          valid = false;
        }
      }

      if (startPercent !== undefined && endPercent !== undefined && endPercent <= startPercent) {
        ctx.addIssue({
          code: 'custom',
          path: ['endPercent'],
          message: 'validation.endNotAboveStart',
        });
        valid = false;
      }

      return valid
        ? {
            ...values,
            energyKwh: energy,
            energySource: energyMode === 'battery' ? ('batteryEstimate' as const) : undefined,
            costCents,
          }
        : z.NEVER;
    });
}

type RechargeFormSchema = ReturnType<typeof createRechargeFormSchema>;
/** What the inputs hold (text and choices). */
export type RechargeFormInput = z.input<RechargeFormSchema>;
/** What a valid form produces. */
export type RechargeFormValues = z.output<RechargeFormSchema>;

/**
 * Form values for an existing recharge, or the defaults for a new one: today, at home, and the
 * same way of informing energy as the last recharge (the user's charger rarely changes).
 */
export function toRechargeFormInput(
  recharge: Recharge | null,
  today: string,
  lastEnergyMode: EnergyMode = 'charger',
  homePriceCentsPerKwh?: number,
  /** Starts a new recharge at the last known odometer, ready to be updated. */
  lastOdometerKm?: number,
  /** What the user usually does, to fill the new recharge with it. */
  habits?: RechargeHabits,
): RechargeFormInput {
  if (recharge === null) {
    // Where the user charged last (a free recharge isn't assumed again).
    const location =
      habits?.lastLocation && habits.lastLocation !== 'free' ? habits.lastLocation : 'home';
    // With the home tariff known, a home recharge only needs the energy.
    const tariff =
      location === 'home' && homePriceCentsPerKwh !== undefined
        ? formatUnitPrice(homePriceCentsPerKwh)
        : '';
    return {
      date: formatDate(today),
      location,
      energyMode: lastEnergyMode,
      energyKwh: '',
      costMode: tariff || lastEnergyMode === 'battery' ? 'perKwh' : 'total',
      cost: tariff,
      odometerKm: lastOdometerKm === undefined ? '' : String(lastOdometerKm),
      startPercent: '',
      // Charging by battery %, the target is usually the same as last time.
      endPercent:
        lastEnergyMode === 'battery' && habits?.lastEndPercent !== undefined
          ? String(habits.lastEndPercent)
          : '',
      usage: '',
      panelDistanceKm: '',
      panelConsumptionKwhPer100Km: '',
      panelAverageSpeedKmh: '',
      panelAcPercent: '',
      chargerType: habits?.chargerTypeByLocation[location] ?? '',
      durationMinutes: '',
      stationName: '',
    };
  }
  const estimated = recharge.energySource === 'batteryEstimate';
  return {
    date: formatDate(recharge.date),
    location: recharge.location,
    energyMode: estimated ? 'battery' : 'charger',
    energyKwh: estimated ? '' : formatDecimalInput(recharge.energyKwh),
    costMode: 'total',
    cost: recharge.location === 'free' ? '' : formatMoneyInput(recharge.costCents),
    odometerKm: String(recharge.odometerKm),
    startPercent: recharge.startPercent?.toString() ?? '',
    endPercent: recharge.endPercent?.toString() ?? '',
    usage: recharge.usage ?? '',
    panelDistanceKm: optionalDecimalText(recharge.panelDistanceKm),
    panelConsumptionKwhPer100Km: optionalDecimalText(recharge.panelConsumptionKwhPer100Km),
    panelAverageSpeedKmh: optionalDecimalText(recharge.panelAverageSpeedKmh),
    panelAcPercent: recharge.panelAcPercent?.toString() ?? '',
    chargerType: recharge.chargerType ?? '',
    stationName: recharge.stationName ?? '',
    durationMinutes:
      recharge.durationMinutes === undefined ? '' : formatDuration(recharge.durationMinutes),
  };
}

/** A price per kWh in cents as the per-kWh field shows it, e.g. 89.35 → "0,8935". */
export function formatUnitPrice(centsPerKwh: number): string {
  return formatDecimalInput(Number((centsPerKwh / 100).toFixed(4)));
}

function optionalDecimalText(value: number | undefined): string {
  return value === undefined ? '' : formatDecimalInput(value);
}

export function toRecharge(
  values: RechargeFormValues,
  ids: { id: string; vehicleId: string },
): Recharge {
  return rechargeSchema.parse({ ...ids, ...values });
}

/** Most recent first; same-day recharges ordered by the higher odometer reading. */
export function sortNewestFirst<T extends { date: string; odometerKm: number }>(
  items: readonly T[],
): T[] {
  return [...items].sort((a, b) => b.date.localeCompare(a.date) || b.odometerKm - a.odometerKm);
}

export function energyModeOf(recharge: Pick<Recharge, 'energySource'>): EnergyMode {
  return recharge.energySource === 'batteryEstimate' ? 'battery' : 'charger';
}
