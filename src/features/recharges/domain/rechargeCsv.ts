import { formatDate } from '@/shared/lib/format';
import { formatDecimalInput, formatMoneyInput } from '@/shared/lib/forms/numberInput';

import type { ChargeLocation, EnergySource, Recharge } from './recharge';
import type { ChargerType } from './session';
import type { RechargeUsage } from './usage';
import { sortNewestFirst } from './rechargeForm';

export type RechargeCsvHeaders = {
  date: string;
  location: string;
  energy: string;
  cost: string;
  pricePerKwh: string;
  odometer: string;
  startPercent: string;
  endPercent: string;
  energySource: string;
  usage: string;
  panelDistance: string;
  panelConsumption: string;
  panelSpeed: string;
  panelAc: string;
  chargerType: string;
  duration: string;
  station: string;
};

/** Spreadsheet rows, oldest first, with numbers written as Brazilian spreadsheets read them. */
export function rechargesToCsvRows(
  recharges: readonly Recharge[],
  labels: {
    headers: RechargeCsvHeaders;
    locationLabel: (location: ChargeLocation) => string;
    energySourceLabel: (source: EnergySource) => string;
    usageLabel: (usage: RechargeUsage) => string;
    chargerTypeLabel?: (type: ChargerType) => string;
  },
): string[][] {
  const { headers, locationLabel, energySourceLabel, usageLabel } = labels;
  const chargerTypeLabel = labels.chargerTypeLabel ?? ((type: ChargerType) => type.toUpperCase());
  const optional = (value: number | undefined) =>
    value === undefined ? '' : formatDecimalInput(value);
  const rows = [...sortNewestFirst(recharges)]
    .reverse()
    .map((recharge) => [
      formatDate(recharge.date),
      locationLabel(recharge.location),
      formatDecimalInput(recharge.energyKwh),
      formatMoneyInput(recharge.costCents),
      formatMoneyInput(Math.round(recharge.costCents / recharge.energyKwh)),
      String(recharge.odometerKm),
      recharge.startPercent?.toString() ?? '',
      recharge.endPercent?.toString() ?? '',
      energySourceLabel(recharge.energySource ?? 'charger'),
      recharge.usage ? usageLabel(recharge.usage) : '',
      optional(recharge.panelDistanceKm),
      optional(recharge.panelConsumptionKwhPer100Km),
      optional(recharge.panelAverageSpeedKmh),
      optional(recharge.panelAcPercent),
      recharge.chargerType ? chargerTypeLabel(recharge.chargerType) : '',
      recharge.durationMinutes?.toString() ?? '',
      recharge.stationName ?? '',
    ]);
  return [
    [
      headers.date,
      headers.location,
      headers.energy,
      headers.cost,
      headers.pricePerKwh,
      headers.odometer,
      headers.startPercent,
      headers.endPercent,
      headers.energySource,
      headers.usage,
      headers.panelDistance,
      headers.panelConsumption,
      headers.panelSpeed,
      headers.panelAc,
      headers.chargerType,
      headers.duration,
      headers.station,
    ],
    ...rows,
  ];
}
