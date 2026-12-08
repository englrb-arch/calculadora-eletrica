import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { formatCurrency, formatMonth, formatNumber } from '@/shared/lib/format';
import { AppText, Card, ColumnChart, colors, spacing } from '@/shared/ui';

import type { MonthlyTotals } from '../domain/metrics';

export type MonthlyCostChartProps = {
  /** Chronological; only the most recent `maxMonths` are shown. */
  months: readonly MonthlyTotals[];
  maxMonths?: number;
};

/** Stacked columns of energy and other expenses per month, each labelled with its total. */
export function MonthlyCostChart({ months, maxMonths = 6 }: MonthlyCostChartProps) {
  const { t } = useTranslation();
  const shown = months.slice(-maxMonths);
  if (shown.length === 0) return null;
  const average = shown.reduce((sum, month) => sum + month.totalCostCents, 0) / shown.length;

  return (
    <Card>
      <View style={styles.header}>
        <AppText variant="subtitle" accessibilityRole="header">
          {t('dashboard.monthlyTitle')}
        </AppText>
        <AppText variant="caption" color="textMuted">
          {t('dashboard.monthlyAverageShort', { value: formatCurrency(average) })}
        </AppText>
      </View>
      <View style={styles.legend}>
        <LegendItem color={colors.series1} label={t('dashboard.legendEnergy')} />
        <LegendItem color={colors.series2} label={t('dashboard.legendOther')} />
      </View>
      <ColumnChart
        columns={shown.map((month, index) => ({
          key: month.month,
          label: shortMonth(month.month),
          valueLabel: compactMoney(month.totalCostCents),
          highlight: index === shown.length - 1,
          segments: [
            { value: month.energyCostCents, color: colors.series1 },
            { value: month.otherExpensesCents, color: colors.series2 },
          ],
          accessibilityLabel: t('dashboard.monthlyRow', {
            month: formatMonth(month.month),
            total: formatCurrency(month.totalCostCents),
            energy: formatCurrency(month.energyCostCents),
            other: formatCurrency(month.otherExpensesCents),
            km: formatNumber(month.distanceKm),
          }),
        }))}
      />
    </Card>
  );
}

/** "2026-11" → "nov". */
export function shortMonth(month: string): string {
  return formatMonth(month).split('/')[0] ?? month;
}

/** Whole reais, e.g. "R$ 89", to fit above a column. */
function compactMoney(cents: number): string {
  return `R$ ${formatNumber(Math.round(cents / 100))}`;
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.swatch, { backgroundColor: color }]} />
      <AppText variant="caption">{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  swatch: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
});
