import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { formatMonth, formatNumber } from '@/shared/lib/format';
import { AppText, Card, ColumnChart, colors, spacing } from '@/shared/ui';

import { shortMonth } from './MonthlyCostChart';

export type AutonomyByMonthCardProps = {
  /** Chronological; the most recent `maxMonths` are shown. */
  months: readonly { month: string; autonomyKm: number; distanceKm: number }[];
  maxMonths?: number;
  /** Change of autonomy in the last 90 days, when known. */
  trendPercent?: number | null;
};

export function AutonomyByMonthCard({
  months,
  maxMonths = 6,
  trendPercent = null,
}: AutonomyByMonthCardProps) {
  const { t } = useTranslation();
  if (months.length === 0) return null;
  const shown = months.slice(-maxMonths);

  return (
    <Card>
      <View style={styles.header}>
        <AppText variant="subtitle" accessibilityRole="header" style={styles.title}>
          {t('dashboard.autonomyByMonth')}
        </AppText>
        {trendPercent !== null && <TrendChip percent={trendPercent} />}
      </View>
      <AppText variant="caption" color="textMuted" style={styles.subtitle}>
        {t('dashboard.autonomyByMonthSubtitle')}
      </AppText>
      <ColumnChart
        columns={shown.map((row, index) => ({
          key: row.month,
          label: shortMonth(row.month),
          valueLabel: formatNumber(row.autonomyKm),
          highlight: index === shown.length - 1,
          segments: [{ value: row.autonomyKm, color: colors.series1 }],
          accessibilityLabel: t('dashboard.autonomyMonthRow', {
            month: formatMonth(row.month),
            km: formatNumber(row.autonomyKm),
            distance: formatNumber(row.distanceKm),
          }),
        }))}
      />
    </Card>
  );
}

/** Up is good for autonomy: green with an up arrow, orange with a down arrow. */
function TrendChip({ percent }: { percent: number }) {
  const { t } = useTranslation();
  const rounded = Math.round(percent);
  if (rounded === 0) {
    return (
      <View style={[styles.chip, { backgroundColor: colors.primarySoft }]}>
        <MaterialCommunityIcons name="equal" size={14} color={colors.primary} />
        <AppText variant="caption" color="primary">
          {t('dashboard.trendSteady')}
        </AppText>
      </View>
    );
  }
  const up = rounded > 0;
  const color = up ? colors.success : colors.warning;
  return (
    <View
      accessible
      accessibilityLabel={t('dashboard.trendChip', {
        value: `${up ? '+' : ''}${formatNumber(percent)}`,
      })}
      style={[styles.chip, { backgroundColor: up ? colors.successSoft : colors.warningSoft }]}>
      <MaterialCommunityIcons name={up ? 'arrow-up' : 'arrow-down'} size={14} color={color} />
      <AppText variant="caption" color={up ? 'success' : 'warning'}>
        {t('dashboard.trendChip', { value: `${up ? '+' : ''}${formatNumber(percent)}` })}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  title: {
    flex: 1,
  },
  subtitle: {
    marginTop: -spacing.sm,
    fontWeight: '400',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 999,
  },
});
