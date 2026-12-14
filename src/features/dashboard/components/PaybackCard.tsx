import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { formatCurrency, formatNumber } from '@/shared/lib/format';
import { AppText, Card, colors, Disclosure, Ring, spacing } from '@/shared/ui';

import type { Payback } from '../domain/payback';

/** How much of the extra price of the electric car the energy savings have paid back. */
export function PaybackCard({ payback }: { payback: Payback }) {
  const { t } = useTranslation();
  const percent = Math.round(payback.progress * 100);
  const paidOff = payback.monthsLeft === 0;
  const when =
    payback.monthsLeft === null
      ? t('dashboard.payback.unknown')
      : paidOff
        ? t('dashboard.payback.paidOff')
        : t('dashboard.payback.monthsLeft', { count: Math.ceil(payback.monthsLeft) });

  return (
    <Card>
      <AppText variant="subtitle" accessibilityRole="header">
        {t('dashboard.payback.title')}
      </AppText>
      <View style={styles.row}>
        <View accessible accessibilityLabel={t('dashboard.payback.ringLabel', { percent })}>
          <Ring progress={payback.progress} color={colors.success} size={88}>
            <AppText style={styles.ringValue} color="success">
              {`${Math.min(percent, 999)}%`}
            </AppText>
          </Ring>
        </View>
        <View style={styles.texts}>
          <AppText style={styles.headline}>{when}</AppText>
          <AppText variant="caption" color="textMuted" style={styles.regular}>
            {t('dashboard.payback.saved', {
              saved: formatCurrency(payback.savedCents),
              difference: formatCurrency(payback.differenceCents),
            })}
          </AppText>
          {payback.estimatedCents > 0 && payback.savingsPerKmCents !== null && (
            <>
              <AppText variant="caption" color="textMuted" style={styles.regular}>
                {t('dashboard.payback.tracked', { value: formatCurrency(payback.trackedCents) })}
              </AppText>
              <AppText variant="caption" color="textMuted" style={styles.regular}>
                {t('dashboard.payback.estimated', {
                  value: formatCurrency(payback.estimatedCents),
                  km: formatNumber(payback.preAppKm),
                  perKm: formatCurrency(payback.savingsPerKmCents),
                })}
              </AppText>
            </>
          )}
          <AppText variant="caption" color="textMuted" style={styles.regular}>
            {t('dashboard.payback.pace', {
              value: formatCurrency(payback.monthlySavingsCents),
            })}
          </AppText>
        </View>
      </View>
      <Disclosure label={t('dashboard.howCalculated')}>
        <AppText variant="caption" color="textMuted">
          {t('dashboard.payback.note', { months: formatNumber(payback.monthsLeft ?? 0) })}
        </AppText>
      </Disclosure>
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
    gap: spacing.xs,
  },
  ringValue: {
    fontSize: 20,
    fontWeight: '800',
  },
  headline: {
    fontWeight: '700',
    fontSize: 17,
  },
  regular: {
    fontWeight: '400',
  },
});
