import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { formatNumber } from '@/shared/lib/format';
import { AppText, colors, spacing } from '@/shared/ui';

import type { Achievement } from '../domain/achievements';

/** A medal: colored when unlocked, grey with its progress otherwise. */
export function AchievementBadge({
  achievement,
  fresh = false,
}: {
  achievement: Achievement;
  fresh?: boolean;
}) {
  const { t } = useTranslation();
  const { unlocked } = achievement;
  const title = t(`game.achievements.${achievement.id}.title`);
  const description = t(`game.achievements.${achievement.id}.description`);
  const progress = `${formatNumber(achievement.current)} / ${formatNumber(achievement.target)}`;

  return (
    <View
      accessible
      accessibilityLabel={[
        title,
        unlocked ? t('game.unlocked') : t('game.locked', { progress }),
        description,
      ].join(', ')}
      style={[styles.badge, fresh && styles.fresh]}>
      <View style={[styles.medal, unlocked ? styles.medalOn : styles.medalOff]}>
        <MaterialCommunityIcons
          name={unlocked ? achievement.icon : 'lock-outline'}
          size={26}
          color={unlocked ? colors.onPrimary : colors.textMuted}
        />
      </View>
      <AppText variant="caption" style={styles.title} numberOfLines={2}>
        {title}
      </AppText>
      {unlocked ? (
        <AppText variant="caption" color="success" style={styles.small}>
          {fresh ? t('game.new') : t('game.unlockedShort')}
        </AppText>
      ) : (
        <>
          <View style={styles.track}>
            <View
              style={[
                styles.fill,
                { width: `${(achievement.current / achievement.target) * 100}%` },
              ]}
            />
          </View>
          <AppText variant="caption" color="textMuted" style={styles.small}>
            {progress}
          </AppText>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexBasis: '30%',
    flexGrow: 1,
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  fresh: {
    borderWidth: 2,
    borderColor: colors.warning,
  },
  medal: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medalOn: {
    backgroundColor: colors.warning,
  },
  medalOff: {
    backgroundColor: colors.track,
  },
  title: {
    textAlign: 'center',
  },
  small: {
    fontSize: 11,
  },
  track: {
    alignSelf: 'stretch',
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.track,
    overflow: 'hidden',
  },
  fill: {
    height: 5,
    backgroundColor: colors.primary,
  },
});
