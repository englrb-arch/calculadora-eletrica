import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useRef } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { formatCurrency, formatNumber } from '@/shared/lib/format';
import { todayIsoDate } from '@/shared/lib/forms/dateInput';
import { vibrate } from '@/shared/lib/vibrate';
import {
  AnimatedNumber,
  AppText,
  Button,
  Card,
  colors,
  Confetti,
  LoadingState,
  spacing,
} from '@/shared/ui';

import { rankRecharge } from '../domain/rechargeRank';
import { levelFor, rechargeXp, totalOf, type ScoredRecharge, type XpBreakdown } from '../domain/xp';
import { useGameProgress, useMarkAchievementsSeen } from '../hooks/useGame';
import { AchievementBadge } from './AchievementBadge';
import { LevelBadge } from './LevelBadge';
import { levelName } from './levelName';

export type RechargeCelebrationProps = {
  recharge: ScoredRecharge;
  onContinue: () => void;
};

/**
 * Shown right after saving a recharge: what it achieved (cost per km and its rank), the points it
 * earned, a level-up and any medal it unlocked. Skipped when game mode is off.
 */
export function RechargeCelebration({ recharge, onContinue }: RechargeCelebrationProps) {
  const { t } = useTranslation();
  const game = useGameProgress();
  const markSeen = useMarkAchievementsSeen();
  const celebrated = useRef(false);

  const enabled = game?.settings.enabled;
  useEffect(() => {
    if (enabled === false) onContinue();
  }, [enabled, onContinue]);

  // The list may not include the new recharge yet; count it once either way.
  const all: readonly ScoredRecharge[] = game
    ? game.recharges.some((item) => item.id === recharge.id)
      ? game.recharges
      : [...game.recharges, recharge]
    : [];
  const earned = totalOf(rechargeXp(recharge));
  const xpAfter = game ? game.xp + (all.length > game.recharges.length ? earned : 0) : 0;
  const before = levelFor(xpAfter - earned);
  const after = levelFor(xpAfter);
  const leveledUp = after.number > before.number;
  const fresh = game?.newAchievements ?? [];

  useEffect(() => {
    if (!game || !game.settings.enabled || celebrated.current) return;
    celebrated.current = true;
    vibrate(leveledUp || fresh.length > 0 ? [40, 60, 40] : 30);
  }, [game, fresh.length, leveledUp]);

  // The new medals stay on screen and count as seen once the user moves on.
  const latest = useRef({ game, markSeen });
  useEffect(() => {
    latest.current = { game, markSeen };
  });
  useEffect(
    () => () => {
      const { game: last, markSeen: mark } = latest.current;
      if (last)
        mark(
          last.settings,
          last.newAchievements.map((item) => item.id),
        );
    },
    [],
  );

  if (!game || !game.settings.enabled) return <LoadingState />;
  const result = rankRecharge(recharge, all, game.initialOdometerKm, todayIsoDate());

  return (
    <View style={styles.container}>
      <Card style={styles.hero}>
        <View style={styles.check}>
          <MaterialCommunityIcons name="check-bold" size={34} color={colors.onPrimary} />
        </View>
        <AppText variant="title" accessibilityRole="header" style={styles.center}>
          {t('game.celebration.saved')}
        </AppText>
        {result.costPerKmCents !== null && (
          <AppText color="textMuted" style={styles.center}>
            {t('game.celebration.costPerKm', {
              value: formatCurrency(result.costPerKmCents),
              km: formatNumber(result.distanceKm),
            })}
          </AppText>
        )}
        {result.rank !== null && result.rankedCount > 1 && (
          <View style={[styles.pill, result.rank === 1 && styles.pillGold]}>
            <MaterialCommunityIcons
              name={result.rank === 1 ? 'crown' : 'podium'}
              size={18}
              color={result.rank === 1 ? colors.warning : colors.primary}
            />
            <AppText color={result.rank === 1 ? 'warning' : 'primary'} style={styles.pillText}>
              {result.rank === 1
                ? t('game.celebration.best')
                : t('game.celebration.rank', { rank: result.rank, count: result.rankedCount })}
            </AppText>
          </View>
        )}
      </Card>

      <Card>
        <View style={styles.xpRow}>
          <LevelBadge level={after} size={72} />
          <View style={styles.texts}>
            <AnimatedNumber
              value={earned}
              format={(value) => `+${Math.round(value)} XP`}
              style={styles.xp}
              color="primary"
            />
            <AppText variant="caption" color="textMuted" style={styles.regular}>
              {xpDetail(t, rechargeXp(recharge))}
            </AppText>
            {leveledUp ? (
              <AppText color="success" style={styles.levelUp}>
                {t('game.celebration.levelUp', {
                  level: after.number,
                  name: levelName(t, after.number),
                })}
              </AppText>
            ) : (
              after.nextXp !== null && (
                <AppText variant="caption" color="textMuted">
                  {t('game.xpToNext', { xp: formatNumber(after.nextXp - after.xp) })}
                </AppText>
              )
            )}
          </View>
        </View>
        {!rechargeXp(recharge).battery || !rechargeXp(recharge).panel ? (
          <AppText variant="caption" color="textMuted" style={styles.regular}>
            {t('game.celebration.tip')}
          </AppText>
        ) : null}
      </Card>

      {fresh.length > 0 && (
        <>
          <AppText variant="subtitle" accessibilityRole="header">
            {t('game.celebration.unlocked', { count: fresh.length })}
          </AppText>
          <View style={styles.badges}>
            {fresh.map((achievement) => (
              <AchievementBadge key={achievement.id} achievement={achievement} fresh />
            ))}
          </View>
        </>
      )}

      <Button label={t('game.celebration.continue')} onPress={onContinue} />
      {(leveledUp || fresh.length > 0 || result.rank === 1) && <Confetti />}
    </View>
  );
}

type Translate = TFunction;

function xpDetail(t: Translate, breakdown: XpBreakdown): string {
  return (Object.entries(breakdown) as [keyof XpBreakdown, number][])
    .filter(([, points]) => points > 0)
    .map(([part, points]) => t('game.celebration.part', { part: t(`game.parts.${part}`), points }))
    .join(' · ');
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  hero: {
    alignItems: 'center',
  },
  check: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.success,
  },
  center: {
    textAlign: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 999,
    backgroundColor: colors.primarySoft,
  },
  pillGold: {
    backgroundColor: colors.warningSoft,
  },
  pillText: {
    fontWeight: '700',
  },
  xpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  texts: {
    flex: 1,
    gap: 2,
  },
  xp: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '900',
  },
  regular: {
    fontWeight: '400',
  },
  levelUp: {
    fontWeight: '800',
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
