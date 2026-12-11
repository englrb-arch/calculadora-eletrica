import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { formatNumber } from '@/shared/lib/format';
import { AppText, Card, colors, Disclosure, Ring, spacing } from '@/shared/ui';

import { minDropPercent, type BatteryHealth } from '../domain/batteryHealth';

/** Usable capacity estimated from the car panel, compared with the nominal one. */
export function BatteryHealthCard({
  health,
  nominalKwh,
}: {
  health: BatteryHealth | null;
  nominalKwh: number;
}) {
  const { t } = useTranslation();
  const note = (
    <Disclosure label={t('dashboard.howCalculated')}>
      <AppText variant="caption" color="textMuted">
        {t('dashboard.health.note', { min: minDropPercent })}
      </AppText>
    </Disclosure>
  );

  if (!health) {
    return (
      <Card>
        <AppText variant="subtitle" accessibilityRole="header">
          {t('dashboard.health.title')}
        </AppText>
        <AppText color="textMuted">{t('dashboard.health.empty', { min: minDropPercent })}</AppText>
      </Card>
    );
  }

  const percent = Math.min(100, Math.round(health.healthPercent));
  const good = percent >= 90;
  return (
    <Card>
      <AppText variant="subtitle" accessibilityRole="header">
        {t('dashboard.health.title')}
      </AppText>
      <View style={styles.row}>
        <View accessible accessibilityLabel={t('dashboard.health.ringLabel', { percent })}>
          <Ring progress={percent / 100} color={good ? colors.success : colors.warning} size={88}>
            <AppText style={styles.ringValue} color={good ? 'success' : 'warning'}>
              {`${percent}%`}
            </AppText>
          </Ring>
        </View>
        <View style={styles.texts}>
          <AppText style={styles.headline}>
            {t('dashboard.health.capacity', {
              value: formatNumber(health.capacityKwh, 1),
              nominal: formatNumber(nominalKwh, 1),
            })}
          </AppText>
          <AppText variant="caption" color="textMuted" style={styles.regular}>
            {t('dashboard.health.samples', { count: health.samples.length })}
          </AppText>
        </View>
      </View>
      {note}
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
    fontWeight: '600',
  },
  regular: {
    fontWeight: '400',
  },
});
