import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useVehicle, VehicleRequiredState } from '@/features/vehicle';
import { todayIsoDate } from '@/shared/lib/forms/dateInput';
import { createId } from '@/shared/lib/id';
import {
  AppText,
  ConfirmDeleteButton,
  EmptyState,
  ErrorState,
  LoadingState,
  spacing,
} from '@/shared/ui';

import { toReminder, toReminderFormInput, type ReminderFormValues } from '../domain/reminderForm';
import {
  useCurrentKm,
  useDeleteReminder,
  useReminders,
  useSaveReminder,
} from '../hooks/useReminders';
import { ReminderForm } from './ReminderForm';

export type ReminderEditorProps = {
  /** Omit to create a new reminder. */
  reminderId?: string;
  onDone: () => void;
};

export function ReminderEditor({ reminderId, onDone }: ReminderEditorProps) {
  const { t } = useTranslation();
  const vehicle = useVehicle();
  const reminders = useReminders();
  const save = useSaveReminder();
  const remove = useDeleteReminder();
  const currentKm = useCurrentKm();

  if (vehicle.isPending || reminders.isPending) return <LoadingState />;
  if (vehicle.isError || reminders.isError) {
    return (
      <ErrorState
        error={vehicle.error ?? reminders.error}
        onRetry={() => {
          void vehicle.refetch();
          void reminders.refetch();
        }}
      />
    );
  }
  if (vehicle.data === null) return <VehicleRequiredState />;

  const vehicleId = vehicle.data.id;
  const existing = reminderId ? reminders.data.find((item) => item.id === reminderId) : undefined;
  if (reminderId !== undefined && existing === undefined) {
    return <EmptyState title={t('common.errorTitle')} message={t('reminders.notFound')} />;
  }

  const handleSubmit = (values: ReminderFormValues) => {
    save.mutate(toReminder(values, { id: existing?.id ?? createId(), vehicleId }), {
      onSuccess: onDone,
    });
  };

  return (
    <View style={styles.container}>
      <ReminderForm
        defaultValues={toReminderFormInput(existing ?? null)}
        today={todayIsoDate()}
        currentKm={currentKm ?? vehicle.data.initialOdometerKm}
        submitting={save.isPending}
        onSubmit={handleSubmit}
      />
      {save.isError && (
        <AppText color="danger" accessibilityLiveRegion="polite">
          {t('reminders.saveFailed')}
        </AppText>
      )}
      {existing !== undefined && (
        <ConfirmDeleteButton
          label={t('reminders.delete')}
          confirmLabel={t('reminders.confirmDelete')}
          loading={remove.isPending}
          onConfirm={() => remove.mutate(existing.id, { onSuccess: onDone })}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
});
