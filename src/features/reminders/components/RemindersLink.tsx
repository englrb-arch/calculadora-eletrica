import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, colors, minTouchSize, radius, spacing } from '@/shared/ui';

import { useReminderStates } from '../hooks/useReminders';

/** A row that opens the reminders, saying how many need attention. */
export function RemindersLink({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  const states = useReminderStates() ?? [];
  const due = states.filter((state) => state.status !== 'ok').length;
  const subtitle =
    states.length === 0
      ? t('reminders.linkEmpty')
      : due > 0
        ? t('reminders.linkDue', { count: due })
        : t('reminders.linkOk', { count: states.length });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t('reminders.title')}, ${subtitle}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.icon}>
        <MaterialCommunityIcons name="bell-ring-outline" size={20} color={colors.onPrimary} />
      </View>
      <View style={styles.texts}>
        <AppText style={styles.title}>{t('reminders.title')}</AppText>
        <AppText variant="caption" color={due > 0 ? 'warning' : 'textMuted'}>
          {subtitle}
        </AppText>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: minTouchSize,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  icon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.warning,
  },
  texts: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.6,
    transform: [{ scale: 0.98 }],
  },
});
