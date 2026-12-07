import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { formatMonth, formatNumber } from '@/shared/lib/format';
import { AppText, Card, spacing } from '@/shared/ui';

export type AutonomyByMonthCardProps = {
  /** Chronological; the most recent `maxMonths` are shown, newest first. */
  months: readonly { month: string; autonomyKm: number; distanceKm: number }[];
  maxMonths?: number;
};

export function AutonomyByMonthCard({ months, maxMonths = 6 }: AutonomyByMonthCardProps) {
  const { t } = useTranslation();
  if (months.length === 0) return null;
  const shown = months.slice(-maxMonths).reverse();

  return (
    <Card>
      <AppText variant="subtitle" accessibilityRole="header">
        {t('dashboard.autonomyByMonth')}
      </AppText>
      {shown.map((row) => {
        const month = formatMonth(row.month);
        const km = formatNumber(row.autonomyKm);
        const distance = formatNumber(row.distanceKm);
        return (
          <View
            key={row.month}
            accessible
            accessibilityLabel={t('dashboard.autonomyMonthRow', { month, km, distance })}
            style={styles.row}>
            <AppText>{month}</AppText>
            <AppText variant="caption" color="textMuted" style={styles.distance}>
              {t('dashboard.km', { value: distance })}
            </AppText>
            <AppText variant="subtitle">{t('dashboard.km', { value: km })}</AppText>
          </View>
        );
      })}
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
  distance: {
    flex: 1,
  },
});
