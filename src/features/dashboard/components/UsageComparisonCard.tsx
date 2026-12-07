import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { formatCurrency, formatNumber } from '@/shared/lib/format';
import { AppText, Card, colors, spacing } from '@/shared/ui';

import type { UsageTotals } from '../domain/metrics';

export type UsageComparisonCardProps = {
  rows: readonly UsageTotals[];
};

/** Consumption and energy cost per km in town, on the highway and mixed. */
export function UsageComparisonCard({ rows }: UsageComparisonCardProps) {
  const { t } = useTranslation();

  return (
    <Card>
      <AppText variant="subtitle" accessibilityRole="header">
        {t('dashboard.usageTitle')}
      </AppText>
      {rows.length === 0 ? (
        <AppText color="textMuted">{t('dashboard.usageEmpty')}</AppText>
      ) : (
        <>
          <View
            style={[styles.row, styles.headerRow]}
            importantForAccessibility="no-hide-descendants">
            <AppText variant="caption" color="textMuted" style={styles.usage}>
              {t('dashboard.usageColumns.usage')}
            </AppText>
            <AppText variant="caption" color="textMuted" style={styles.value}>
              {t('dashboard.usageColumns.consumption')}
            </AppText>
            <AppText variant="caption" color="textMuted" style={styles.value}>
              {t('dashboard.usageColumns.costPerKm')}
            </AppText>
            <AppText variant="caption" color="textMuted" style={styles.value}>
              {t('dashboard.usageColumns.distance')}
            </AppText>
          </View>
          {rows.map((row) => {
            const usage = t(`dashboard.usages.${row.usage}`);
            const consumption = formatNumber(row.consumptionKwhPer100Km, 1);
            const costPerKm = formatCurrency(row.energyCostPerKmCents);
            const km = formatNumber(row.distanceKm);
            return (
              <View
                key={row.usage}
                accessible
                accessibilityLabel={t('dashboard.usageRow', { usage, consumption, costPerKm, km })}
                style={styles.row}>
                <AppText style={styles.usage}>{usage}</AppText>
                <AppText style={styles.value}>{consumption}</AppText>
                <AppText style={styles.value}>{costPerKm}</AppText>
                <AppText style={styles.value}>{km}</AppText>
              </View>
            );
          })}
          <AppText variant="caption" color="textMuted">
            {t('dashboard.usageNote')}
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
  usage: {
    flex: 1.2,
  },
  value: {
    flex: 1,
    textAlign: 'right',
  },
});
