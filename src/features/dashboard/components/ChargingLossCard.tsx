import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import {
  chargeLocations,
  minPercentGainForLoss,
  plausibleLossRange,
  type ChargingLossReport,
  type LossMeasurement,
} from '@/features/recharges';
import { formatCurrency, formatNumber } from '@/shared/lib/format';
import { AppText, Card, colors, spacing } from '@/shared/ui';

export type ChargingLossCardProps = {
  report: ChargingLossReport;
};

const isPlausible = ({ lossPercent }: LossMeasurement) =>
  lossPercent >= plausibleLossRange.min && lossPercent <= plausibleLossRange.max;

/** How much of the energy paid for is lost while charging, per location. */
export function ChargingLossCard({ report }: ChargingLossCardProps) {
  const { t } = useTranslation();
  const rows: { key: string; label: string; measurement: LossMeasurement }[] =
    chargeLocations.flatMap((location) => {
      const measurement = report.byLocation[location];
      return measurement
        ? [{ key: location, label: t(`recharges.locations.${location}`), measurement }]
        : [];
    });
  if (report.overall && rows.length > 1) {
    rows.push({ key: 'overall', label: t('dashboard.lossOverall'), measurement: report.overall });
  }
  const anyImplausible = rows.some((row) => !isPlausible(row.measurement));

  return (
    <Card>
      <AppText variant="subtitle" accessibilityRole="header">
        {t('dashboard.lossTitle')}
      </AppText>
      {rows.length === 0 ? (
        <AppText color="textMuted">
          {t('dashboard.lossEmpty', { min: minPercentGainForLoss })}
        </AppText>
      ) : (
        <>
          <View
            style={[styles.row, styles.headerRow]}
            importantForAccessibility="no-hide-descendants">
            <AppText variant="caption" color="textMuted" style={styles.label}>
              {t('dashboard.lossColumns.location')}
            </AppText>
            <AppText variant="caption" color="textMuted" style={styles.value}>
              {t('dashboard.lossColumns.loss')}
            </AppText>
            <AppText variant="caption" color="textMuted" style={styles.value}>
              {t('dashboard.lossColumns.samples')}
            </AppText>
            <AppText variant="caption" color="textMuted" style={styles.value}>
              {t('dashboard.lossColumns.lostCost')}
            </AppText>
          </View>
          {rows.map(({ key, label, measurement }) => {
            const loss = `${formatNumber(measurement.lossPercent, 1)}%`;
            const lostCost = formatCurrency(measurement.lostCostCents);
            return (
              <View
                key={key}
                accessible
                accessibilityLabel={t('dashboard.lossRow', {
                  location: label,
                  loss,
                  count: measurement.samples,
                  cost: lostCost,
                })}
                style={styles.row}>
                <AppText style={styles.label}>{label}</AppText>
                <AppText style={styles.value} color={isPlausible(measurement) ? 'text' : 'warning'}>
                  {loss}
                </AppText>
                <AppText style={styles.value}>{measurement.samples}</AppText>
                <AppText style={styles.value}>{lostCost}</AppText>
              </View>
            );
          })}
          {anyImplausible && (
            <AppText variant="caption" color="warning">
              {t('dashboard.lossImplausible')}
            </AppText>
          )}
          <AppText variant="caption" color="textMuted">
            {t('dashboard.lossNote', { min: minPercentGainForLoss })}
          </AppText>
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  headerRow: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  label: {
    flex: 1.2,
  },
  value: {
    flex: 1,
    textAlign: 'right',
  },
});
