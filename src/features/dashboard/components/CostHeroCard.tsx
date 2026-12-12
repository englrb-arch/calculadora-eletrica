import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { formatCurrency, formatNumber } from '@/shared/lib/format';
import {
  AnimatedNumber,
  AppText,
  BarCompare,
  Card,
  colors,
  minTouchSize,
  Ring,
  spacing,
} from '@/shared/ui';

import type { CombustionComparison } from '../domain/combustion';

export type CostHeroCardProps = {
  label: string;
  /** Cost per km in cents, or null when there is not enough data. */
  costPerKmCents: number | null;
  caption: string;
  /** Energy-only cost per km of the electric car, for the comparison bars. */
  energyCostPerKmCents: number | null;
  comparison: CombustionComparison | null;
  /** CO₂ avoided against the combustion car, in kg. */
  co2Kg?: number | null;
  onConfigureComparison: () => void;
};

/** The screen's headline: cost per km, and how it compares with a combustion car. */
export function CostHeroCard({
  label,
  costPerKmCents,
  caption,
  energyCostPerKmCents,
  comparison,
  co2Kg = null,
  onConfigureComparison,
}: CostHeroCardProps) {
  const { t } = useTranslation();
  const value =
    costPerKmCents === null ? t('dashboard.notAvailable') : formatCurrency(costPerKmCents);
  const share =
    comparison && comparison.combustionCostCents > 0
      ? comparison.savingsCents / comparison.combustionCostCents
      : null;
  const cheaper = share !== null && share >= 0;

  return (
    <Card>
      <View style={styles.top}>
        <View
          accessible
          accessibilityLabel={[
            label,
            costPerKmCents === null ? value : t('dashboard.perKm', { value }),
            caption,
          ].join(', ')}
          style={styles.headline}>
          <AppText variant="caption" color="textMuted">
            {label}
          </AppText>
          {costPerKmCents === null ? (
            <AppText variant="display">{value}</AppText>
          ) : (
            <AnimatedNumber
              variant="display"
              numberOfLines={1}
              adjustsFontSizeToFit
              value={costPerKmCents}
              format={formatCurrency}>
              <AppText color="textMuted" style={styles.unit}>
                /km
              </AppText>
            </AnimatedNumber>
          )}
          <AppText variant="caption" color="textMuted" style={styles.caption}>
            {caption}
          </AppText>
        </View>
        {share !== null && (
          <View
            accessible
            accessibilityLabel={`${formatNumber(Math.abs(share) * 100)}% ${t(
              cheaper ? 'dashboard.hero.cheaper' : 'dashboard.hero.pricier',
            )}`}>
            <Ring progress={cheaper ? share : 0} color={colors.success} size={92}>
              <AppText style={styles.ringValue} color={cheaper ? 'success' : 'warning'}>
                {`${formatNumber(Math.abs(share) * 100)}%`}
              </AppText>
              <AppText variant="caption" color="textMuted" style={styles.ringLabel}>
                {t(cheaper ? 'dashboard.hero.cheaper' : 'dashboard.hero.pricier')}
              </AppText>
            </Ring>
          </View>
        )}
      </View>

      {comparison && energyCostPerKmCents !== null ? (
        <>
          <AppText variant="caption" color="textMuted">
            {t('dashboard.hero.vsCombustion')}
          </AppText>
          <BarCompare
            rows={[
              {
                key: 'electric',
                label: t('dashboard.hero.electric'),
                value: energyCostPerKmCents,
                valueLabel: t('dashboard.perKm', { value: formatCurrency(energyCostPerKmCents) }),
                color: colors.series1,
              },
              {
                key: 'combustion',
                label: t('dashboard.hero.combustion'),
                value: comparison.combustionCostPerKmCents,
                valueLabel: t('dashboard.perKm', {
                  value: formatCurrency(comparison.combustionCostPerKmCents),
                }),
                color: colors.series2,
              },
            ]}
          />
          <View style={styles.pills}>
            <SavingsPill savingsCents={comparison.savingsCents} />
            {co2Kg !== null && co2Kg > 0 && (
              <View
                accessible
                accessibilityLabel={t('dashboard.hero.co2', { value: formatNumber(co2Kg) })}
                style={[styles.pill, { backgroundColor: colors.successSoft }]}>
                <MaterialCommunityIcons name="leaf" size={18} color={colors.success} />
                <AppText color="success" style={styles.pillText}>
                  {t('dashboard.hero.co2', { value: formatNumber(co2Kg) })}
                </AppText>
              </View>
            )}
          </View>
        </>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('dashboard.hero.setup')}
          onPress={onConfigureComparison}
          style={({ pressed }) => [styles.setup, pressed && styles.pressed]}>
          <MaterialCommunityIcons name="gas-station-outline" size={18} color={colors.primary} />
          <AppText variant="caption" color="primary">
            {t('dashboard.hero.setup')}
          </AppText>
        </Pressable>
      )}
    </Card>
  );
}

function SavingsPill({ savingsCents }: { savingsCents: number }) {
  const { t } = useTranslation();
  const saved = savingsCents >= 0;
  const text = t(saved ? 'dashboard.hero.saved' : 'dashboard.hero.extra', {
    value: formatCurrency(Math.abs(savingsCents)),
  });
  return (
    <View
      accessible
      accessibilityLabel={text}
      style={[styles.pill, { backgroundColor: saved ? colors.successSoft : colors.warningSoft }]}>
      <MaterialCommunityIcons
        name={saved ? 'piggy-bank-outline' : 'alert-outline'}
        size={18}
        color={saved ? colors.success : colors.warning}
      />
      <AppText color={saved ? 'success' : 'warning'} style={styles.pillText}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  headline: {
    flex: 1,
    gap: 2,
  },
  unit: {
    fontSize: 18,
    fontWeight: '600',
  },
  caption: {
    fontWeight: '400',
  },
  ringValue: {
    fontSize: 20,
    fontWeight: '800',
  },
  ringLabel: {
    fontSize: 11,
  },
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 999,
  },
  pillText: {
    fontWeight: '700',
  },
  setup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: minTouchSize,
  },
  pressed: {
    opacity: 0.6,
  },
});
