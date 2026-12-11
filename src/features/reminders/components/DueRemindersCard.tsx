import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Card, minTouchSize } from '@/shared/ui';

import { useCompleteReminder, useCurrentKm, useReminderStates } from '../hooks/useReminders';
import { ReminderRow } from './ReminderRow';

/** Reminders that are late or close, for the dashboard; nothing when all is fine. */
export function DueRemindersCard({
  onOpen,
  excludeId,
}: {
  onOpen: () => void;
  /** A reminder already shown elsewhere (e.g. the next service). */
  excludeId?: string;
}) {
  const { t } = useTranslation();
  const states = useReminderStates();
  const currentKm = useCurrentKm();
  const complete = useCompleteReminder();
  if (states === null || currentKm === null) return null;
  const due = states.filter((state) => state.status !== 'ok' && state.reminder.id !== excludeId);
  if (due.length === 0) return null;

  return (
    <Card>
      <View style={styles.header}>
        <AppText variant="subtitle" accessibilityRole="header" style={styles.title}>
          {t('reminders.dueTitle')}
        </AppText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('reminders.seeAll')}
          onPress={onOpen}
          style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
          <AppText variant="caption" color="primary">
            {t('reminders.seeAll')}
          </AppText>
        </Pressable>
      </View>
      {due.slice(0, 3).map((state) => (
        <ReminderRow
          key={state.reminder.id}
          state={state}
          onDone={() => complete.mutate({ reminder: state.reminder, currentKm })}
          doneLoading={complete.isPending}
        />
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    flex: 1,
  },
  link: {
    minHeight: minTouchSize,
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
});
