import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { formatNumber } from '@/shared/lib/format';
import { AppText, Card, colors, Confetti, LoadingState, spacing } from '@/shared/ui';

import { levelThresholds } from '../domain/xp';
import { useGameProgress, useMarkAchievementsSeen } from '../hooks/useGame';
import { monthName, useRecapData } from '../hooks/useRecap';
import { AchievementBadge } from './AchievementBadge';
import { LevelBadge } from './LevelBadge';
import { levelName } from './levelName';

/** Level path and the medal gallery; marks new medals as seen after showing them. */
export function AchievementsOverview({ onOpenRecap }: { onOpenRecap?: (month: string) => void }) {
  const { t } = useTranslation();
  const game = useGameProgress();
  const recaps = useRecapData();
  const markSeen = useMarkAchievementsSeen();

  // New medals stay highlighted while the screen is open and count as seen once it closes.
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

  if (!game) return <LoadingState />;
  const unlocked = game.achievements.filter((item) => item.unlocked).length;
  const freshIds = new Set(game.newAchievements.map((item) => item.id));

  return (
    <View style={styles.container}>
      <Card>
        <View style={styles.levelRow}>
          <LevelBadge level={game.level} size={80} />
          <View style={styles.texts}>
            <AppText variant="subtitle">{levelName(t, game.level.number)}</AppText>
            <AppText color="textMuted">{t('game.xpTotal', { xp: formatNumber(game.xp) })}</AppText>
            {game.level.nextXp !== null && (
              <AppText variant="caption" color="primary">
                {t('game.nextLevel', {
                  name: levelName(t, game.level.number + 1),
                  xp: formatNumber(game.level.nextXp - game.xp),
                })}
              </AppText>
            )}
          </View>
        </View>
        <View style={styles.path} importantForAccessibility="no-hide-descendants">
          {levelThresholds.map((_, index) => (
            <View
              key={index}
              style={[styles.step, index < game.level.number ? styles.stepOn : styles.stepOff]}
            />
          ))}
        </View>
        <AppText variant="caption" color="textMuted" style={styles.regular}>
          {t('game.howToEarn')}
        </AppText>
      </Card>

      <AppText variant="subtitle" accessibilityRole="header">
        {t('game.achievementsTitle', { unlocked, total: game.achievements.length })}
      </AppText>
      <View style={styles.grid}>
        {game.achievements.map((achievement) => (
          <AchievementBadge
            key={achievement.id}
            achievement={achievement}
            fresh={freshIds.has(achievement.id)}
          />
        ))}
      </View>
      {onOpenRecap && recaps && recaps.months.length > 0 && (
        <>
          <AppText variant="subtitle" accessibilityRole="header">
            {t('game.recap.listTitle')}
          </AppText>
          <Card>
            {recaps.months.map((month) => (
              <Pressable
                key={month}
                accessibilityRole="button"
                accessibilityLabel={t('game.recap.open', { month: monthName(month) })}
                onPress={() => onOpenRecap(month)}
                style={({ pressed }) => [styles.recapRow, pressed && styles.pressed]}>
                <MaterialCommunityIcons
                  name="play-circle-outline"
                  size={22}
                  color={colors.primary}
                />
                <AppText style={styles.recapText}>{monthName(month)}</AppText>
                <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textMuted} />
              </Pressable>
            ))}
          </Card>
        </>
      )}
      {freshIds.size > 0 && <Confetti />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  levelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  texts: {
    flex: 1,
    gap: 2,
  },
  path: {
    flexDirection: 'row',
    gap: 4,
  },
  step: {
    flex: 1,
    height: 6,
    borderRadius: 3,
  },
  stepOn: {
    backgroundColor: colors.warning,
  },
  stepOff: {
    backgroundColor: colors.track,
  },
  regular: {
    fontWeight: '400',
  },
  recapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 44,
  },
  recapText: {
    flex: 1,
    textTransform: 'capitalize',
  },
  pressed: {
    opacity: 0.6,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
