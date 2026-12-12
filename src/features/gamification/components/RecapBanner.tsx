import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { todayIsoDate } from '@/shared/lib/forms/dateInput';
import { AppText, minTouchSize, spacing, storyBackgrounds, storyText } from '@/shared/ui';

import { previousMonth } from '../domain/recap';
import { useGameSettings } from '../hooks/useGame';
import { monthName, useRecapData } from '../hooks/useRecap';

/** Announces last month's recap until it is opened; game mode only. */
export function RecapBanner({ onOpen }: { onOpen: (month: string) => void }) {
  const { t } = useTranslation();
  const settings = useGameSettings();
  const data = useRecapData();
  if (!settings.data?.enabled || !data) return null;
  const month = previousMonth(todayIsoDate().slice(0, 7));
  if (!data.months.includes(month) || (settings.data.lastRecapSeen ?? '') >= month) return null;
  const label = t('game.recap.banner', { month: monthName(month).split(' ')[0] });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => onOpen(month)}
      style={({ pressed }) => [styles.banner, pressed && styles.pressed]}>
      <MaterialCommunityIcons name="play-circle" size={32} color={storyText} />
      <View style={styles.texts}>
        <AppText style={styles.title}>{label}</AppText>
        <AppText style={styles.subtitle}>{t('game.recap.bannerHint')}</AppText>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={24} color={storyText} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: minTouchSize,
    padding: spacing.md,
    borderRadius: 16,
    backgroundColor: storyBackgrounds[4],
  },
  texts: {
    flex: 1,
    gap: 2,
  },
  title: {
    color: storyText,
    fontWeight: '800',
    fontSize: 16,
  },
  subtitle: {
    color: storyText,
    fontSize: 13,
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
});
