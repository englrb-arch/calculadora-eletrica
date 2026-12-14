import { useState, type ReactNode } from 'react';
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
  Disclosure,
  EmptyState,
  ErrorState,
  IconTile,
  LoadingState,
  spacing,
  StatList,
  StatRow,
  SegmentedControl,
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
import { co2AvoidedKg, compareWithCombustion } from '../domain/combustion';
import { estimateBatteryHealth } from '../domain/batteryHealth';
import { computeChargeSpeed } from '../domain/chargeSpeed';
import { computeInsights } from '../domain/insights';
import { computePayback } from '../domain/payback';
import { computeStationPrices } from '../domain/stations';
import {
  daysInclusive,
  daysLeftInMonth,
  periodRange,
  periods,
  type Period,
} from '../domain/periods';
import { useCombustionReference } from '../hooks/useCombustionReference';
import { AutonomyByMonthCard } from './AutonomyByMonthCard';
import { BatteryHealthCard } from './BatteryHealthCard';
import { BudgetCard } from './BudgetCard';
import { ChargeSpeedCard } from './ChargeSpeedCard';
import { ChargingLossCard } from './ChargingLossCard';
import { CostHeroCard } from './CostHeroCard';
import { CombustionComparisonCard } from './CombustionComparisonCard';
import { MonthlyCostChart } from './MonthlyCostChart';
import { PaybackCard } from './PaybackCard';
import { StationsCard } from './StationsCard';
import { SummaryHeaderCard } from './SummaryHeaderCard';
import { UsageComparisonCard } from './UsageComparisonCard';

export type DashboardOverviewProps = {
  onAddRecharge: () => void;
  onSetupVehicle: () => void;
  onOpenSettings: () => void;
  /** Shown under the summary, e.g. reminders that are due. */
  alerts?: ReactNode;
};

/** Costs, consumption and autonomy for a chosen period, plus the all-time charts and losses. */
export function DashboardOverview({
  onAddRecharge,
  onSetupVehicle,
  onOpenSettings,
  alerts,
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
  const usageRows = computeUsageBreakdown({ ...input, range });
  const usageKm = (usage: 'city' | 'highway') =>
    usageRows.find((row) => row.usage === usage)?.distanceKm ?? 0;
  const drivenKm = {
    distanceKm: summary.distanceKm,
    cityKm: usageKm('city'),
    highwayKm: usageKm('highway'),
  };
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

  const comparison =
    reference.data && summary.distanceKm > 0
      ? compareWithCombustion({
          ...drivenKm,
          electricCostCents: summary.energyCostCents,
          reference: reference.data,
        })
      : null;
  const dash = (value: number | null | undefined, digits = 0) =>
    value == null ? notAvailable : formatNumber(value, digits);

  const lastRecharge =
    [...recharges.data].sort(
      (a, b) => b.date.localeCompare(a.date) || b.odometerKm - a.odometerKm,
    )[0] ?? null;
  const insights = computeInsights({
    initialOdometerKm: vehicle.data.initialOdometerKm,
    recharges: recharges.data,
    expenses: expenses.data,
    reference: reference.data,
    autonomyTrendPercent: trend?.changePercent ?? null,
    today,
  });

  const monthSummary = computeSummary({ ...input, range: periodRange('month', today) });

  // The payback looks at everything recorded, whatever the period chosen.
  const difference = reference.data?.carPriceDifferenceCents;
  const allSummary = computeSummary(input);
  const allUsage = computeUsageBreakdown(input);
  const allKm = (kind: 'city' | 'highway') =>
    allUsage.find((row) => row.usage === kind)?.distanceKm ?? 0;
  const payback =
    difference && reference.data && firstRecordDate && allSummary.distanceKm > 0
      ? computePayback({
          trackedCents: compareWithCombustion({
            distanceKm: allSummary.distanceKm,
            cityKm: allKm('city'),
            highwayKm: allKm('highway'),
            // Energy of the km driven (the starting-point recharge isn't one of them).
            electricCostCents: (allSummary.energyCostPerKmCents ?? 0) * allSummary.distanceKm,
            reference: reference.data,
          }).savingsCents,
          trackedKm: allSummary.distanceKm,
          differenceCents: difference,
          days: daysInclusive(firstRecordDate, today),
          preAppKm: Math.max(
            0,
            vehicle.data.initialOdometerKm - (reference.data.purchaseOdometerKm ?? 0),
          ),
        })
      : null;

  return (
    <View style={styles.container}>
      <SummaryHeaderCard
        vehicleName={vehicle.data.name}
        lastRecharge={lastRecharge}
        insights={insights}
        today={today}
      />
      {alerts}
      {vehicle.data.monthlyBudgetCents !== undefined && (
        <BudgetCard
          spentCents={monthSummary.totalCostCents}
          budgetCents={vehicle.data.monthlyBudgetCents}
          daysLeft={daysLeftInMonth(today)}
        />
      )}
      <SegmentedControl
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
          <CostHeroCard
            label={t('dashboard.totalCostPerKm')}
            costPerKmCents={summary.totalCostPerKmCents}
            caption={
              summary.distanceKm === 0
                ? t('dashboard.notEnoughData')
                : t('dashboard.totalCostPerKmCaption')
            }
            energyCostPerKmCents={summary.energyCostPerKmCents}
            comparison={comparison}
            co2Kg={
              comparison
                ? co2AvoidedKg({ liters: comparison.liters, gridKwh: summary.energyKwh })
                : null
            }
            onConfigureComparison={onOpenSettings}
          />
          <Button label={t('dashboard.addRecharge')} onPress={onAddRecharge} />

          <View style={styles.grid}>
            <IconTile
              icon="map-marker-distance"
              tint="primary"
              label={t('dashboard.kpi.distance')}
              value={dash(summary.distanceKm)}
              count={{ value: summary.distanceKm, format: (km) => formatNumber(km) }}
              unit="km"
              caption={
                rates
                  ? t('dashboard.kpi.perDay', { value: formatNumber(rates.kmPerDay, 1) })
                  : undefined
              }
              style={styles.tile}
            />
            <IconTile
              icon="cash"
              tint="success"
              label={t('dashboard.kpi.spent')}
              value={formatCurrency(summary.totalCostCents)}
              count={{ value: summary.totalCostCents, format: formatCurrency }}
              caption={t('dashboard.kpi.recharges', { count: summary.rechargeCount })}
              style={styles.tile}
            />
            <IconTile
              icon="lightning-bolt"
              tint="warning"
              label={t('dashboard.kpi.consumption')}
              value={dash(summary.consumptionKwhPer100Km, 1)}
              count={
                summary.consumptionKwhPer100Km === null
                  ? undefined
                  : { value: summary.consumptionKwhPer100Km, format: (v) => formatNumber(v, 1) }
              }
              unit="kWh/100km"
              style={styles.tile}
            />
            <IconTile
              icon="battery-high"
              tint="accent"
              label={t('dashboard.kpi.autonomy')}
              value={dash(autonomy?.autonomyKm)}
              count={
                autonomy
                  ? { value: autonomy.autonomyKm, format: (km) => formatNumber(km) }
                  : undefined
              }
              unit="km"
              caption={t('dashboard.kpi.fullBattery')}
              style={styles.tile}
            />
          </View>

          <UsageComparisonCard rows={usageRows} />
        </>
      )}

      <MonthlyCostChart months={computeMonthlyBreakdown(input)} />
      <AutonomyByMonthCard
        months={computeAutonomyByMonth(autonomyInput)}
        trendPercent={trend?.changePercent ?? null}
      />
      {payback && <PaybackCard payback={payback} />}
      <BatteryHealthCard
        health={estimateBatteryHealth(recharges.data, capacityKwh)}
        nominalKwh={capacityKwh}
      />
      <ChargingLossCard report={chargingLoss} />
      <ChargeSpeedCard speeds={computeChargeSpeed(recharges.data)} />
      <StationsCard stations={computeStationPrices(recharges.data)} />

      {hasData && (
        <Disclosure
          variant="section"
          label={t('dashboard.showDetails')}
          openLabel={t('dashboard.hideDetails')}>
          <AppText variant="subtitle" accessibilityRole="header" style={styles.section}>
            {t('dashboard.summaryTitle')}
          </AppText>
          <StatList>
            <StatRow
              label={t('dashboard.energyCostPerKm')}
              value={perKm(summary.energyCostPerKmCents)}
            />
            <StatRow
              label={t('dashboard.costPer100Km')}
              value={
                summary.totalCostPerKmCents === null
                  ? notAvailable
                  : formatCurrency(summary.totalCostPerKmCents * 100)
              }
            />
            <StatRow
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
            <StatRow label={t('dashboard.distance')} value={km(summary.distanceKm)} />
            {rates && (
              <StatRow
                label={t('dashboard.kmPerDay')}
                value={t('dashboard.km', { value: formatNumber(rates.kmPerDay, 1) })}
                caption={t('dashboard.perDayCaption', { count: rates.days })}
              />
            )}
            {rates && (
              <StatRow
                label={t('dashboard.costPerDay')}
                value={formatCurrency(rates.costPerDayCents)}
                caption={t('dashboard.perDayCaption', { count: rates.days })}
              />
            )}
            <StatRow
              label={t('dashboard.rechargeTotal')}
              value={formatCurrency(summary.energyCostCents)}
              caption={t('dashboard.rechargeCount', { count: summary.rechargeCount })}
            />
            <StatRow
              label={t('dashboard.totalCost')}
              value={formatCurrency(summary.totalCostCents)}
              caption={t('dashboard.totalCostCaption', {
                energy: formatCurrency(summary.energyCostCents),
                other: formatCurrency(summary.otherExpensesCents),
              })}
            />
            {rates?.monthlyAverageCents != null && (
              <StatRow
                label={t('dashboard.monthlyAverage')}
                value={formatCurrency(rates.monthlyAverageCents)}
                caption={t('dashboard.monthlyAverageCaption')}
              />
            )}
            {summary.averagePricePerKwhCents !== null && (
              <StatRow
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
          </StatList>

          <AppText variant="subtitle" accessibilityRole="header" style={styles.section}>
            {t('dashboard.autonomyTitle')}
          </AppText>
          <StatList>
            <StatRow
              label={t('dashboard.autonomyAverage')}
              value={km(autonomy?.autonomyKm)}
              caption={autonomy ? t(`dashboard.autonomyBasis.${autonomy.basis}`) : undefined}
            />
            <StatRow
              label={t('dashboard.autonomyThisMonth')}
              value={km(autonomyThisMonth?.autonomyKm)}
              caption={
                autonomyThisMonth
                  ? kwhPer100(autonomyThisMonth.batteryKwhPer100Km)
                  : t('dashboard.notEnoughData')
              }
            />
            <StatRow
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
            <StatRow
              label={t('dashboard.batteryConsumption')}
              value={kwhPer100(autonomy?.batteryKwhPer100Km)}
              caption={autonomy ? t(`dashboard.autonomyBasis.${autonomy.basis}`) : undefined}
            />
          </StatList>

          <CombustionComparisonCard
            {...drivenKm}
            electricCostCents={summary.energyCostCents}
            reference={reference.data}
            onConfigure={onOpenSettings}
          />
        </Disclosure>
      )}

      <Disclosure label={t('dashboard.howCalculated')}>
        <AppText variant="caption" color="textMuted">
          {t('dashboard.methodNote')}
        </AppText>
      </Disclosure>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  tile: {
    flexBasis: '45%',
    flexGrow: 1,
  },
  section: {
    marginTop: spacing.sm,
  },
});
