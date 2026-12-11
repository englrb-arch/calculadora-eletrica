import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useRecharges } from '@/features/recharges';
import { chargingLossOf, useVehicle, VehicleRequiredState } from '@/features/vehicle';
import { formatCurrency, formatNumber } from '@/shared/lib/format';
import { parseDecimalInput, parseIntegerInput } from '@/shared/lib/forms/numberInput';
import {
  AppText,
  Card,
  colors,
  ErrorState,
  LoadingState,
  SegmentedControl,
  spacing,
  StatList,
  StatRow,
  TextField,
} from '@/shared/ui';

import { computeAutonomy, computeAutonomyForUsage } from '../domain/autonomy';
import { compareWithCombustion } from '../domain/combustion';
import { computeSummary } from '../domain/metrics';
import { planTrip, stopChargeToPercent, tripCostCents, type TripPlan } from '../domain/trip';
import { useCombustionReference } from '../hooks/useCombustionReference';

type Usage = 'highway' | 'city' | 'mixed';

export type TripPlannerProps = {
  onSetupVehicle: () => void;
  /** Finds the distance by destination (e.g. a maps search); it calls `setDistanceKm`. */
  renderRouteFinder?: (setDistanceKm: (km: number) => void) => ReactNode;
};

export function TripPlanner({ onSetupVehicle, renderRouteFinder }: TripPlannerProps) {
  const { t } = useTranslation();
  const vehicle = useVehicle();
  const recharges = useRecharges();
  const reference = useCombustionReference();
  const lastPercent = [...(recharges.data ?? [])]
    .sort((a, b) => b.date.localeCompare(a.date) || b.odometerKm - a.odometerKm)
    .find((recharge) => recharge.endPercent !== undefined)?.endPercent;

  const [distance, setDistance] = useState('');
  const [current, setCurrent] = useState<string | null>(null);
  const [reserve, setReserve] = useState('10');
  const [usage, setUsage] = useState<Usage>('highway');
  const [roundTrip, setRoundTrip] = useState<'oneWay' | 'roundTrip'>('oneWay');

  if (vehicle.isPending || recharges.isPending || reference.isPending) return <LoadingState />;
  if (vehicle.isError || recharges.isError || reference.isError) {
    return <ErrorState error={vehicle.error ?? recharges.error ?? reference.error} />;
  }
  if (vehicle.data === null) return <VehicleRequiredState onSetupVehicle={onSetupVehicle} />;

  const currentText = current ?? lastPercent?.toString() ?? '';
  const lossPercent = chargingLossOf(vehicle.data);
  const autonomyInput = {
    initialOdometerKm: vehicle.data.initialOdometerKm,
    recharges: recharges.data,
    capacityKwh: vehicle.data.batteryCapacityKwh,
    chargingLossPercent: lossPercent,
  };
  const byUsage = computeAutonomyForUsage(autonomyInput, usage);
  const overall = computeAutonomy(autonomyInput);
  const consumption = byUsage ?? overall;
  const summary = computeSummary({
    initialOdometerKm: vehicle.data.initialOdometerKm,
    recharges: recharges.data,
    expenses: [],
  });
  const priceCents = summary.averagePricePerKwhCents ?? vehicle.data.homePriceCentsPerKwh ?? null;

  const distanceKm = parseDecimalInput(distance);
  const currentPercent = parseIntegerInput(currentText);
  const reservePercent = parseIntegerInput(reserve);
  const ready =
    consumption !== null &&
    distanceKm !== null &&
    distanceKm > 0 &&
    currentPercent !== null &&
    currentPercent <= 100 &&
    reservePercent !== null &&
    reservePercent < 80;
  const plan = ready
    ? planTrip({
        distanceKm,
        roundTrip: roundTrip === 'roundTrip',
        currentPercent,
        reservePercent,
        capacityKwh: vehicle.data.batteryCapacityKwh,
        batteryKwhPer100Km: consumption.batteryKwhPer100Km,
      })
    : null;

  return (
    <View style={styles.container}>
      <Card>
        {renderRouteFinder?.((km) => setDistance(String(Math.round(km))))}
        <TextField
          label={t('trip.distance')}
          placeholder={t('trip.distancePlaceholder')}
          inputMode="decimal"
          value={distance}
          onChangeText={setDistance}
        />
        <SegmentedControl
          label={t('trip.direction')}
          options={[
            { value: 'oneWay', label: t('trip.oneWay') },
            { value: 'roundTrip', label: t('trip.roundTrip') },
          ]}
          value={roundTrip}
          onChange={setRoundTrip}
        />
        <View style={styles.row}>
          <View style={styles.rowItem}>
            <TextField
              label={t('trip.current')}
              hint={
                current === null && lastPercent !== undefined ? t('trip.currentHint') : undefined
              }
              inputMode="numeric"
              value={currentText}
              onChangeText={setCurrent}
            />
          </View>
          <View style={styles.rowItem}>
            <TextField
              label={t('trip.reserve')}
              inputMode="numeric"
              value={reserve}
              onChangeText={setReserve}
            />
          </View>
        </View>
        <SegmentedControl
          label={t('trip.usage')}
          options={(['highway', 'city', 'mixed'] as const).map((value) => ({
            value,
            label: t(`dashboard.usages.${value}`),
          }))}
          value={usage}
          onChange={setUsage}
        />
        <AppText variant="caption" color="textMuted" style={styles.regular}>
          {consumption === null
            ? t('trip.noConsumption')
            : t(byUsage ? 'trip.basisUsage' : 'trip.basisOverall', {
                value: formatNumber(consumption.batteryKwhPer100Km, 1),
                usage: t(`dashboard.usages.${usage}`).toLowerCase(),
                km: formatNumber(consumption.distanceKm),
              })}
        </AppText>
      </Card>

      {plan && (
        <TripResult
          plan={plan}
          currentPercent={currentPercent ?? 0}
          reservePercent={reservePercent ?? 0}
          costCents={
            priceCents === null
              ? null
              : tripCostCents({
                  batteryKwh: plan.batteryKwh,
                  chargingLossPercent: lossPercent,
                  priceCentsPerKwh: priceCents,
                })
          }
          priceCents={priceCents}
          combustionCents={
            reference.data
              ? compareWithCombustion({
                  distanceKm: plan.totalKm,
                  cityKm: usage === 'city' ? plan.totalKm : 0,
                  highwayKm: usage === 'highway' ? plan.totalKm : 0,
                  electricCostCents: 0,
                  reference: reference.data,
                }).combustionCostCents
              : null
          }
        />
      )}
    </View>
  );
}

function TripResult({
  plan,
  currentPercent,
  reservePercent,
  costCents,
  priceCents,
  combustionCents,
}: {
  plan: TripPlan;
  currentPercent: number;
  reservePercent: number;
  costCents: number | null;
  priceCents: number | null;
  combustionCents: number | null;
}) {
  const { t } = useTranslation();
  const arrival = Math.round(plan.arrivalPercent);
  const ok = plan.reachesWithReserve;
  const status = ok
    ? t('trip.statusOk')
    : plan.stops > 0
      ? t('trip.statusStops', { count: plan.stops, to: stopChargeToPercent })
      : t('trip.statusCharge', {
          percent: Math.ceil(plan.missingPercent),
          target: Math.min(100, Math.ceil(currentPercent + plan.missingPercent)),
        });

  return (
    <Card>
      <View accessible accessibilityLabel={`${t('trip.arrival', { percent: arrival })}. ${status}`}>
        <AppText variant="caption" color="textMuted">
          {t('trip.arrivalLabel')}
        </AppText>
        <AppText variant="display" color={ok ? 'success' : 'warning'}>
          {arrival < 0 ? t('trip.runsOut') : `${arrival}%`}
        </AppText>
      </View>
      <BatteryTrip
        current={currentPercent}
        arrival={plan.arrivalPercent}
        reserve={reservePercent}
      />
      <View
        style={[styles.pill, { backgroundColor: ok ? colors.successSoft : colors.warningSoft }]}>
        <MaterialCommunityIcons
          name={ok ? 'check-circle-outline' : 'ev-station'}
          size={18}
          color={ok ? colors.success : colors.warning}
        />
        <AppText color={ok ? 'success' : 'warning'} style={styles.pillText}>
          {status}
        </AppText>
      </View>
      <StatList>
        <StatRow
          label={t('trip.totalKm')}
          value={t('dashboard.km', { value: formatNumber(plan.totalKm) })}
        />
        <StatRow
          label={t('trip.energy')}
          value={t('trip.kwh', { value: formatNumber(plan.batteryKwh, 1) })}
          caption={t('trip.usesPercent', { percent: formatNumber(plan.usesPercent) })}
        />
        {costCents !== null && priceCents !== null && (
          <StatRow
            label={t('trip.cost')}
            value={formatCurrency(costCents)}
            caption={t('trip.costCaption', { price: formatCurrency(priceCents) })}
          />
        )}
        {combustionCents !== null && (
          <StatRow label={t('trip.combustion')} value={formatCurrency(combustionCents)} />
        )}
        <StatRow
          label={t('trip.rangeNow')}
          value={t('dashboard.km', { value: formatNumber(plan.rangeNowKm) })}
          caption={t('trip.rangeNowCaption', { reserve: reservePercent })}
        />
      </StatList>
    </Card>
  );
}

/** 0–100% bar: battery now, what the trip uses, and the reserve line. */
function BatteryTrip({
  current,
  arrival,
  reserve,
}: {
  current: number;
  arrival: number;
  reserve: number;
}) {
  const left = Math.max(0, Math.min(current, arrival));
  const used = Math.max(0, current - left);
  return (
    <View style={styles.track} importantForAccessibility="no-hide-descendants">
      <View
        style={[
          styles.fill,
          {
            width: `${left}%`,
            backgroundColor: arrival >= reserve ? colors.success : colors.warning,
          },
        ]}
      />
      <View style={[styles.fill, { width: `${used}%`, backgroundColor: colors.primarySoft }]} />
      <View style={[styles.reserve, { left: `${reserve}%` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  rowItem: {
    flex: 1,
  },
  regular: {
    fontWeight: '400',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: 12,
  },
  pillText: {
    flex: 1,
    fontWeight: '700',
  },
  track: {
    flexDirection: 'row',
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.track,
    overflow: 'hidden',
  },
  fill: {
    height: 14,
  },
  reserve: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: colors.text,
  },
});
