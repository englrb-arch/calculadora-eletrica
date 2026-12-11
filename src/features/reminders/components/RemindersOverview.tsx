import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, Card, EmptyState, LoadingState, spacing } from '@/shared/ui';

import { useCompleteReminder, useCurrentKm, useReminderStates } from '../hooks/useReminders';
import { ReminderRow } from './ReminderRow';

export type RemindersOverviewProps = {
  onAdd: () => void;
  onSelect: (id: string) => void;
};

/** Every reminder, most urgent first, each with a "done" action. */
export function RemindersOverview({ onAdd, onSelect }: RemindersOverviewProps) {
  const { t } = useTranslation();
  const states = useReminderStates();
  const currentKm = useCurrentKm();
  const complete = useCompleteReminder();

  if (states === null || currentKm === null) return <LoadingState />;
  if (states.length === 0) {
    return (
      <EmptyState
        title={t('reminders.emptyTitle')}
        message={t('reminders.emptyMessage')}
        action={<Button label={t('reminders.add')} onPress={onAdd} />}
      />
    );
  }

  return (
    <View style={styles.container}>
      <Button label={t('reminders.add')} onPress={onAdd} />
      <Card>
        {states.map((state) => (
          <ReminderRow
            key={state.reminder.id}
            state={state}
            onPress={() => onSelect(state.reminder.id)}
            onDone={() => complete.mutate({ reminder: state.reminder, currentKm })}
            doneLoading={complete.isPending}
          />
        ))}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
});
