import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { formatCurrency, formatDate, formatNumber } from '@/shared/lib/format';
import { AppText, Card, colors, spacing } from '@/shared/ui';

import type { ChargeLocation, Recharge } from '../domain/recharge';
import { averagePowerKw, formatDuration } from '../domain/session';

export type RechargeListItemProps = {
  recharge: Recharge;
  onPress: (id: string) => void;
};

const locationIcons: Record<ChargeLocation, ComponentProps<typeof MaterialCommunityIcons>['name']> =
  {
    home: 'home-lightning-bolt-outline',
    public: 'ev-station',
    work: 'office-building-outline',
    free: 'gift-outline',
  };

export function RechargeListItem({ recharge, onPress }: RechargeListItemProps) {
  const { t } = useTranslation();
  const date = formatDate(recharge.date);
  const location = recharge.stationName ?? t(`recharges.locations.${recharge.location}`);
  const kwh = formatNumber(recharge.energyKwh, 1);
  const energy =
    recharge.energySource === 'batteryEstimate'
      ? t('recharges.item.energyEstimated', { kwh })
      : t('recharges.item.energy', { kwh });
  const odometerKm = t('recharges.item.odometer', { km: formatNumber(recharge.odometerKm) });
  const odometer = recharge.usage
    ? `${odometerKm} · ${t(`recharges.usages.${recharge.usage}`)}`
    : odometerKm;
  const isFree = recharge.location === 'free';
  const cost = isFree ? t('recharges.item.free') : formatCurrency(recharge.costCents);
  const pricePerKwh = isFree
    ? null
    : t('recharges.item.pricePerKwh', {
        price: formatCurrency(Math.round(recharge.costCents / recharge.energyKwh)),
      });

  const session = [
    recharge.chargerType && t(`recharges.chargerTypes.${recharge.chargerType}`),
    recharge.durationMinutes && formatDuration(recharge.durationMinutes),
    recharge.durationMinutes &&
      t('recharges.item.power', {
        kw: formatNumber(averagePowerKw(recharge.energyKwh, recharge.durationMinutes), 1),
      }),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[date, location, energy, cost, odometer].join(', ')}
      onPress={() => onPress(recharge.id)}
      style={({ pressed }) => pressed && styles.pressed}>
      <Card style={styles.card}>
        <View style={styles.main}>
          <View style={styles.icon}>
            <MaterialCommunityIcons
              name={locationIcons[recharge.location]}
              size={22}
              color={colors.primary}
            />
          </View>
          <View style={styles.texts}>
            <View style={styles.row}>
              <AppText variant="subtitle">{date}</AppText>
              <AppText variant="subtitle" color={isFree ? 'success' : 'text'}>
                {cost}
              </AppText>
            </View>
            <View style={styles.row}>
              <AppText color="textMuted" style={styles.shrink}>
                {location} · {energy}
              </AppText>
              {pricePerKwh !== null && (
                <AppText variant="caption" color="textMuted">
                  {pricePerKwh}
                </AppText>
              )}
            </View>
            <AppText variant="caption" color="textMuted" style={styles.light}>
              {odometer}
            </AppText>
            {session !== '' && (
              <AppText variant="caption" color="textMuted" style={styles.light}>
                {session}
              </AppText>
            )}
          </View>
        </View>
        {recharge.startPercent !== undefined && recharge.endPercent !== undefined && (
          <BatteryGain start={recharge.startPercent} end={recharge.endPercent} />
        )}
      </Card>
    </Pressable>
  );
}

/** The battery level before and after, as a filled stretch of a 0–100% bar. */
function BatteryGain({ start, end }: { start: number; end: number }) {
  return (
    <View style={styles.battery} importantForAccessibility="no-hide-descendants">
      <AppText variant="caption" color="textMuted" style={styles.percent}>
        {`${start}%`}
      </AppText>
      <View style={styles.track}>
        <View style={[styles.before, { width: `${start}%` }]} />
        <View style={[styles.gain, { width: `${end - start}%` }]} />
      </View>
      <AppText variant="caption" style={styles.percent}>
        {`${end}%`}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
  },
  main: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  texts: {
    flex: 1,
    gap: 2,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: spacing.sm,
  },
  shrink: {
    flexShrink: 1,
  },
  light: {
    fontWeight: '400',
  },
  battery: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingLeft: 40 + spacing.md,
  },
  percent: {
    width: 36,
    textAlign: 'center',
  },
  track: {
    flex: 1,
    flexDirection: 'row',
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.track,
    overflow: 'hidden',
  },
  before: {
    height: 8,
    backgroundColor: colors.border,
  },
  gain: {
    height: 8,
    backgroundColor: colors.success,
  },
  pressed: {
    opacity: 0.7,
    transform: [{ scale: 0.98 }],
  },
});
