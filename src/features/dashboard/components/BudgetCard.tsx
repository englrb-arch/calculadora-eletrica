import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { formatCurrency } from '@/shared/lib/format';
import { AppText, Card, colors, Ring, spacing } from '@/shared/ui';

export type BudgetCardProps = {
  spentCents: number;
  budgetCents: number;
  /** Days left in the month, today included. */
  daysLeft: number;
};

/** This month's spending against the monthly budget. */
export function BudgetCard({ spentCents, budgetCents, daysLeft }: BudgetCardProps) {
  const { t } = useTranslation();
  const share = spentCents / budgetCents;
  const percent = Math.round(share * 100);
  const over = spentCents > budgetCents;
  const color = over ? colors.warning : share >= 0.8 ? colors.warning : colors.success;
  const remaining = budgetCents - spentCents;

  return (
    <Card>
      <View style={styles.row}>
        <View accessible accessibilityLabel={t('dashboard.budget.ringLabel', { percent })}>
          <Ring progress={share} color={color} size={72} strokeWidth={9}>
            <AppText style={styles.ringValue}>{`${percent}%`}</AppText>
          </Ring>
        </View>
        <View style={styles.texts}>
          <AppText variant="subtitle" accessibilityRole="header">
            {t('dashboard.budget.title')}
          </AppText>
          <AppText style={styles.regular}>
            {t('dashboard.budget.spent', {
              spent: formatCurrency(spentCents),
              budget: formatCurrency(budgetCents),
            })}
          </AppText>
          <AppText variant="caption" color={over ? 'warning' : 'textMuted'}>
            {over
              ? t('dashboard.budget.over', { value: formatCurrency(-remaining) })
              : t('dashboard.budget.left', { value: formatCurrency(remaining), count: daysLeft })}
          </AppText>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  texts: {
    flex: 1,
    gap: 2,
  },
  ringValue: {
    fontSize: 16,
    fontWeight: '800',
  },
  regular: {
    fontWeight: '500',
  },
});
