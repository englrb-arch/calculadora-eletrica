import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { formatNumber } from '@/shared/lib/format';
import { AppText, Card, colors, minTouchSize, spacing } from '@/shared/ui';

import { useGameProgress } from '../hooks/useGame';
import { LevelBadge } from './LevelBadge';
import { levelName } from './levelName';

/** Level, XP and achievements at a glance; hidden when game mode is off. */
export function LevelCard({ onOpenAchievements }: { onOpenAchievements: () => void }) {
  const { t } = useTranslation();
  const game = useGameProgress();
  if (!game || !game.settings.enabled) return null;
  const { level } = game;
  const unlocked = game.achievements.filter((item) => item.unlocked).length;
  const fresh = game.newAchievements.length;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[
        t('game.levelLabel', { level: level.number, name: levelName(t, level.number) }),
        level.nextXp === null
          ? t('game.maxLevel')
          : t('game.xpToNext', { xp: formatNumber(level.nextXp - level.xp) }),
        t('game.achievementsCount', { unlocked, total: game.achievements.length }),
      ].join(', ')}
      onPress={onOpenAchievements}
      style={({ pressed }) => pressed && styles.pressed}>
      <Card>
        <View style={styles.row}>
          <LevelBadge level={level} />
          <View style={styles.texts}>
            <AppText variant="caption" color="primary" style={styles.kicker}>
              {t('game.level', { level: level.number })}
            </AppText>
            <AppText variant="subtitle">{levelName(t, level.number)}</AppText>
            <AppText variant="caption" color="textMuted" style={styles.regular}>
              {level.nextXp === null
                ? t('game.maxLevel')
                : t('game.xpProgress', {
                    xp: formatNumber(level.xp),
                    next: formatNumber(level.nextXp),
                  })}
            </AppText>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textMuted} />
        </View>
        <View style={styles.footer}>
          <MaterialCommunityIcons name="trophy-outline" size={18} color={colors.warning} />
          <AppText variant="caption" style={styles.footerText}>
            {t('game.achievementsCount', { unlocked, total: game.achievements.length })}
          </AppText>
          {fresh > 0 && (
            <View style={styles.newBadge}>
              <AppText variant="caption" color="onPrimary">
                {t('game.newCount', { count: fresh })}
              </AppText>
            </View>
          )}
        </View>
      </Card>
    </Pressable>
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
  kicker: {
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  regular: {
    fontWeight: '400',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: minTouchSize - 12,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  footerText: {
    flex: 1,
  },
  newBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: colors.warning,
  },
  pressed: {
    opacity: 0.7,
    transform: [{ scale: 0.98 }],
  },
});
