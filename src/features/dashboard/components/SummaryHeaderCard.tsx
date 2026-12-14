import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { chargeLocations, type ChargeLocation } from '@/features/recharges';
import { formatCurrency, formatNumber } from '@/shared/lib/format';
import { AppText, Card, colors, spacing } from '@/shared/ui';

import type { Insight } from '../domain/insights';
import { daysInclusive } from '../domain/periods';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];
type Tone = 'good' | 'attention' | 'info';

const toneColors: Record<Tone, { icon: string; background: string }> = {
  good: { icon: colors.success, background: colors.successSoft },
  attention: { icon: colors.warning, background: colors.warningSoft },
  info: { icon: colors.primary, background: colors.primarySoft },
};

export type SummaryHeaderCardProps = {
  vehicleName: string;
  lastRecharge: { date: string; location: string; endPercent?: number } | null;
  insights: readonly Insight[];
  today: string;
};

/** The car, its last recharge and a few automatic observations, readable at a glance. */
export function SummaryHeaderCard({
  vehicleName,
  lastRecharge,
  insights,
  today,
}: SummaryHeaderCardProps) {
  const { t } = useTranslation();

  return (
    <Card>
      <View style={styles.vehicle}>
        <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
          <MaterialCommunityIcons name="car-electric" size={26} color={colors.onPrimary} />
        </View>
        <View style={styles.vehicleText}>
          <AppText variant="subtitle" accessibilityRole="header">
            {vehicleName}
          </AppText>
          {lastRecharge && (
            <AppText variant="caption" color="textMuted" style={styles.regular}>
              {t('dashboard.header.lastRecharge', {
                when: whenLabel(t, lastRecharge.date, today),
                location: locationLabel(t, lastRecharge.location),
              })}
            </AppText>
          )}
        </View>
        {lastRecharge?.endPercent !== undefined && (
          <View
            accessible
            accessibilityLabel={t('dashboard.header.battery', { percent: lastRecharge.endPercent })}
            style={styles.battery}>
            <MaterialCommunityIcons
              name={batteryIcon(lastRecharge.endPercent)}
              size={20}
              color={lastRecharge.endPercent >= 20 ? colors.success : colors.warning}
            />
            <AppText style={styles.batteryText}>{`${lastRecharge.endPercent}%`}</AppText>
          </View>
        )}
      </View>

      {insights.length > 0 && (
        <View style={styles.insights}>
          {insights.map((insight) => {
            const { icon, tone, text } = describe(insight, t);
            return (
              <View key={insight.kind} accessible accessibilityLabel={text} style={styles.insight}>
                <View
                  style={[styles.insightIcon, { backgroundColor: toneColors[tone].background }]}>
                  <MaterialCommunityIcons name={icon} size={18} color={toneColors[tone].icon} />
                </View>
                <AppText style={styles.insightText}>{text}</AppText>
              </View>
            );
          })}
        </View>
      )}
    </Card>
  );
}

type Translate = TFunction;

function locationLabel(t: Translate, location: string): string {
  if (!isChargeLocation(location)) return location;
  // Literal keys keep the translation types shallow.
  const labels: Record<ChargeLocation, string> = {
    home: t('recharges.locations.home'),
    public: t('recharges.locations.public'),
    work: t('recharges.locations.work'),
    free: t('recharges.locations.free'),
  };
  return labels[location];
}

function isChargeLocation(location: string): location is ChargeLocation {
  return (chargeLocations as readonly string[]).includes(location);
}

function whenLabel(t: Translate, date: string, today: string): string {
  const days = daysInclusive(date, today) - 1;
  if (days <= 0) return t('dashboard.header.today');
  if (days === 1) return t('dashboard.header.yesterday');
  return t('dashboard.header.daysAgo', { count: days });
}

function batteryIcon(percent: number): IconName {
  const tens = Math.floor(percent / 10) * 10;
  if (tens >= 100) return 'battery';
  if (tens < 10) return 'battery-outline';
  return `battery-${tens}` as IconName;
}

function describe(insight: Insight, t: Translate): { icon: IconName; tone: Tone; text: string } {
  switch (insight.kind) {
    case 'costPerKm': {
      const params = {
        value: formatCurrency(insight.currentCents),
        percent: formatNumber(insight.changePercent),
      };
      if (insight.direction === 'lower') {
        return {
          icon: 'trending-down',
          tone: 'good',
          text: t('dashboard.insights.costLower', params),
        };
      }
      if (insight.direction === 'higher') {
        return {
          icon: 'trending-up',
          tone: 'attention',
          text: t('dashboard.insights.costHigher', params),
        };
      }
      return { icon: 'equal', tone: 'info', text: t('dashboard.insights.costSame', params) };
    }
    case 'savings':
      return {
        icon: 'piggy-bank-outline',
        tone: 'good',
        text: t('dashboard.insights.savings', { value: formatCurrency(insight.savingsCents) }),
      };
    case 'cheapestLocation':
      return {
        icon: 'lightbulb-on-outline',
        tone: 'info',
        text: t('dashboard.insights.cheapest', {
          cheapest: locationLabel(t, insight.cheapest),
          pricier: locationLabel(t, insight.pricier),
          percent: formatNumber(insight.cheaperPercent),
          cheapestPrice: formatCurrency(insight.cheapestPriceCents),
          pricierPrice: formatCurrency(insight.pricierPriceCents),
        }),
      };
    case 'autonomyTrend':
      return insight.direction === 'up'
        ? {
            icon: 'battery-arrow-up',
            tone: 'good',
            text: t('dashboard.insights.autonomyUp', { percent: insight.changePercent }),
          }
        : {
            icon: 'battery-arrow-down',
            tone: 'attention',
            text: t('dashboard.insights.autonomyDown', { percent: insight.changePercent }),
          };
  }
}

const styles = StyleSheet.create({
  vehicle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vehicleText: {
    flex: 1,
    gap: 2,
  },
  regular: {
    fontWeight: '400',
  },
  battery: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  batteryText: {
    fontWeight: '700',
  },
  insights: {
    gap: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  insight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  insightIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  insightText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 20,
  },
});
