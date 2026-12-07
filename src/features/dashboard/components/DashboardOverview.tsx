import { Children, cloneElement, isValidElement, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useExpenses } from '@/features/expenses';
import { measureChargingLoss, overallLossPercent, useRecharges } from '@/features/recharges';
import { chargingLossOf, useVehicle, VehicleRequiredState } from '@/features/vehicle';
import { formatCurrency, formatNumber } from '@/shared/lib/format';
import { todayIsoDate } from '@/shared/lib/forms/dateInput';
import {
  AppText,
  Button,
  Card,
  ChoiceChips,
  EmptyState,
  ErrorState,
  LoadingState,
  spacing,
  StatTile,
  type ChoiceOption,
} from '@/shared/ui';

import {
  computeAutonomy,
  computeAutonomyByMonth,
  computeAutonomyTrend,
  fullChargeCostCents,
  minTrendDistanceKm,
} from '../domain/autonomy';
import {
  computeCarReportedConsumption,
  computeMonthlyBreakdown,
  computePeriodRates,
  computeSummary,
  computeUsageBreakdown,
} from '../domain/metrics';
import { periodRange, periods, type Period } from '../domain/periods';
import { useCombustionReference } from '../hooks/useCombustionReference';
import { AutonomyByMonthCard } from './AutonomyByMonthCard';
import { ChargingLossCard } from './ChargingLossCard';
import { CombustionComparisonCard } from './CombustionComparisonCard';
import { MonthlyCostChart } from './MonthlyCostChart';
import { UsageComparisonCard } from './UsageComparisonCard';

export type DashboardOverviewProps = {
  onAddRecharge: () => void;
  onSetupVehicle: () => void;
  onOpenSettings: () => void;
};

/** Costs, consumption and autonomy for a chosen period, plus the all-time charts and losses. */
export function DashboardOverview({
  onAddRecharge,
  onSetupVehicle,
  onOpenSettings,
}: DashboardOverviewProps) {
  const { t } = useTranslation();
  const [period, setPeriod] = useState<Period>('all');
  const vehicle = useVehicle();
  const recharges = useRecharges();
  const expenses = useExpenses();
  const reference = useCombustionReference();
  const queries = [vehicle, recharges, expenses, reference];

  if (queries.some((query) => query.isPending)) return <LoadingState />;
  if (
    vehicle.isError ||
    recharges.isError ||
    expenses.isError ||
    reference.isError ||
    vehicle.data === undefined ||
    recharges.data === undefined ||
    expenses.data === undefined ||
    reference.data === undefined
  ) {
    return (
      <ErrorState
        error={vehicle.error ?? recharges.error ?? expenses.error ?? reference.error}
        onRetry={() => queries.forEach((query) => void query.refetch())}
      />
    );
  }
  if (vehicle.data === null) return <VehicleRequiredState onSetupVehicle={onSetupVehicle} />;
  if (recharges.data.length === 0) {
    return (
      <EmptyState
        title={t('dashboard.emptyTitle')}
        message={t('dashboard.emptyMessage')}
        action={<Button label={t('dashboard.addRecharge')} onPress={onAddRecharge} />}
      />
    );
  }

  const today = todayIsoDate();
  const range = periodRange(period, today);
  const capacityKwh = vehicle.data.batteryCapacityKwh;
  const chargingLoss = measureChargingLoss(recharges.data, capacityKwh);
  const lossPercent = overallLossPercent(chargingLoss, chargingLossOf(vehicle.data));

  const input = {
    initialOdometerKm: vehicle.data.initialOdometerKm,
    recharges: recharges.data,
    expenses: expenses.data,
  };
  const autonomyInput = { ...input, capacityKwh, chargingLossPercent: lossPercent };
  const summary = computeSummary({ ...input, range });
  const firstRecordDate =
    [...recharges.data, ...expenses.data].map((record) => record.date).sort()[0] ?? null;
  const rates = computePeriodRates({ summary, range, firstRecordDate, today });
  const carConsumption = computeCarReportedConsumption(recharges.data, range);
  const autonomy = computeAutonomy(autonomyInput, range);
  const autonomyThisMonth = computeAutonomy(autonomyInput, periodRange('month', today));
  const trend = computeAutonomyTrend(autonomyInput, today);
  const hasData = summary.rechargeCount > 0 || summary.totalCostCents > 0;

  const periodOptions: ChoiceOption<Period>[] = periods.map((value) => ({
    value,
    label: t(`dashboard.periods.${value}`),
  }));
  const notAvailable = t('dashboard.notAvailable');
  const perKm = (cents: number | null) =>
    cents === null ? notAvailable : t('dashboard.perKm', { value: formatCurrency(cents) });
  const kwhPer100 = (value: number | null | undefined) =>
    value == null ? notAvailable : t('dashboard.kwhPer100Km', { value: formatNumber(value, 1) });
  const km = (value: number | null | undefined) =>
    value == null ? notAvailable : t('dashboard.km', { value: formatNumber(value) });

  return (
    <View style={styles.container}>
      <ChoiceChips
        label={t('dashboard.periodLabel')}
        options={periodOptions}
        value={period}
        onChange={setPeriod}
      />

      {!hasData ? (
        <Card>
          <AppText color="textMuted">{t('dashboard.noDataInPeriod')}</AppText>
        </Card>
      ) : (
        <>
          <StatTile
            hero
            label={t('dashboard.totalCostPerKm')}
            value={perKm(summary.totalCostPerKmCents)}
            caption={
              summary.distanceKm === 0
                ? t('dashboard.notEnoughData')
                : t('dashboard.totalCostPerKmCaption')
            }
          />
          <TileRow>
            <StatTile
              label={t('dashboard.energyCostPerKm')}
              value={perKm(summary.energyCostPerKmCents)}
            />
            <StatTile
              label={t('dashboard.costPer100Km')}
              value={
                summary.totalCostPerKmCents === null
                  ? notAvailable
                  : formatCurrency(summary.totalCostPerKmCents * 100)
              }
            />
          </TileRow>
          <TileRow>
            <StatTile
              label={t('dashboard.consumption')}
              value={kwhPer100(summary.consumptionKwhPer100Km)}
              caption={
                carConsumption
                  ? t('dashboard.consumptionCarCaption', {
                      value: formatNumber(carConsumption.consumptionKwhPer100Km, 1),
                    })
                  : t('dashboard.consumptionCaption')
              }
            />
            <StatTile label={t('dashboard.distance')} value={km(summary.distanceKm)} />
          </TileRow>
          {rates && (
            <TileRow>
              <StatTile
                label={t('dashboard.kmPerDay')}
                value={t('dashboard.km', { value: formatNumber(rates.kmPerDay, 1) })}
                caption={t('dashboard.perDayCaption', { count: rates.days })}
              />
              <StatTile
                label={t('dashboard.costPerDay')}
                value={formatCurrency(rates.costPerDayCents)}
                caption={t('dashboard.perDayCaption', { count: rates.days })}
              />
            </TileRow>
          )}
          <TileRow>
            <StatTile
              label={t('dashboard.rechargeTotal')}
              value={formatCurrency(summary.energyCostCents)}
              caption={t('dashboard.rechargeCount', { count: summary.rechargeCount })}
            />
            <StatTile
              label={t('dashboard.totalCost')}
              value={formatCurrency(summary.totalCostCents)}
              caption={t('dashboard.totalCostCaption', {
                energy: formatCurrency(summary.energyCostCents),
                other: formatCurrency(summary.otherExpensesCents),
              })}
            />
          </TileRow>
          <TileRow>
            {rates?.monthlyAverageCents != null && (
              <StatTile
                label={t('dashboard.monthlyAverage')}
                value={formatCurrency(rates.monthlyAverageCents)}
                caption={t('dashboard.monthlyAverageCaption')}
              />
            )}
            {summary.averagePricePerKwhCents !== null && (
              <StatTile
                label={t('dashboard.fullCharge')}
                value={formatCurrency(
                  fullChargeCostCents({
                    capacityKwh,
                    chargingLossPercent: lossPercent,
                    averagePricePerKwhCents: summary.averagePricePerKwhCents,
                  }),
                )}
                caption={t('dashboard.fullChargeCaption', {
                  price: formatCurrency(summary.averagePricePerKwhCents),
                  loss: formatNumber(lossPercent),
                })}
              />
            )}
          </TileRow>

          <AppText variant="subtitle" accessibilityRole="header" style={styles.section}>
            {t('dashboard.autonomyTitle')}
          </AppText>
          <TileRow>
            <StatTile
              label={t('dashboard.autonomyAverage')}
              value={km(autonomy?.autonomyKm)}
              caption={autonomy ? t(`dashboard.autonomyBasis.${autonomy.basis}`) : undefined}
            />
            <StatTile
              label={t('dashboard.autonomyThisMonth')}
              value={km(autonomyThisMonth?.autonomyKm)}
              caption={
                autonomyThisMonth
                  ? kwhPer100(autonomyThisMonth.batteryKwhPer100Km)
                  : t('dashboard.notEnoughData')
              }
            />
          </TileRow>
          <TileRow>
            <StatTile
              label={t('dashboard.trend')}
              value={
                trend
                  ? `${trend.changePercent < 0 ? '↓' : '↑'} ${trend.changePercent > 0 ? '+' : ''}${formatNumber(trend.changePercent)}%`
                  : notAvailable
              }
              caption={
                trend
                  ? t('dashboard.trendCaption', {
                      recent: formatNumber(trend.recentKm),
                      previous: formatNumber(trend.previousKm),
                    })
                  : t('dashboard.trendUnavailable', { km: minTrendDistanceKm })
              }
            />
            <StatTile
              label={t('dashboard.batteryConsumption')}
              value={kwhPer100(autonomy?.batteryKwhPer100Km)}
              caption={autonomy ? t(`dashboard.autonomyBasis.${autonomy.basis}`) : undefined}
            />
          </TileRow>

          <CombustionComparisonCard
            distanceKm={summary.distanceKm}
            electricCostCents={summary.energyCostCents}
            reference={reference.data}
            onConfigure={onOpenSettings}
          />
          <UsageComparisonCard rows={computeUsageBreakdown({ ...input, range })} />
        </>
      )}

      <AutonomyByMonthCard months={computeAutonomyByMonth(autonomyInput)} />
      <ChargingLossCard report={chargingLoss} />
      <MonthlyCostChart months={computeMonthlyBreakdown(input)} />

      <AppText variant="caption" color="textMuted">
        {t('dashboard.methodNote')}
      </AppText>
    </View>
  );
}

/** Tiles side by side with equal width and height; a lone tile keeps half the width. */
function TileRow({ children }: { children: ReactNode }) {
  const tiles = Children.toArray(children).filter(isValidElement<{ style?: unknown }>);
  if (tiles.length === 0) return null;
  return (
    <View style={styles.row}>
      {tiles.map((tile) => cloneElement(tile, { style: styles.tile }))}
      {tiles.length < 2 && <View style={styles.tile} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  tile: {
    flex: 1,
  },
  section: {
    marginTop: spacing.sm,
  },
});
