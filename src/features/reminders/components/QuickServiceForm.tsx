import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useVehicle } from '@/features/vehicle';
import { formatNumber } from '@/shared/lib/format';
import { todayIsoDate } from '@/shared/lib/forms/dateInput';
import { parseIntegerInput } from '@/shared/lib/forms/numberInput';
import { createId } from '@/shared/lib/id';
import { AppText, Button, spacing, TextField } from '@/shared/ui';

import { addDaysIso, type Reminder } from '../domain/reminder';
import { suggestedRepeat } from '../domain/reminderForm';
import { useCurrentKm, useSaveReminder } from '../hooks/useReminders';

export type QuickServiceFormProps = {
  /** The service to update; a new one (1 year or 20.000 km) is created when absent. */
  reminder?: Reminder;
  onSaved?: () => void;
};

/** Days and km left exactly as the car's service screen shows them, saved in one tap. */
export function QuickServiceForm({ reminder, onSaved }: QuickServiceFormProps) {
  const { t } = useTranslation();
  const vehicle = useVehicle();
  const currentKm = useCurrentKm();
  const save = useSaveReminder();
  const [daysText, setDaysText] = useState('');
  const [kmText, setKmText] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!vehicle.data || currentKm === null) return null;
  const vehicleId = vehicle.data.id;

  const submit = () => {
    const days = daysText.trim() === '' ? null : parseIntegerInput(daysText);
    const km = kmText.trim() === '' ? null : parseIntegerInput(kmText);
    if ((daysText.trim() !== '' && days === null) || (kmText.trim() !== '' && km === null)) {
      setError(t('validation.invalidWholeNumber'));
      return;
    }
    if (days === null && km === null) {
      setError(t('validation.dateOrKm'));
      return;
    }
    setError(null);
    const repeat = suggestedRepeat.service;
    const base: Reminder = reminder ?? {
      id: createId(),
      vehicleId,
      kind: 'service',
      repeatMonths: repeat.months,
      repeatKm: repeat.km,
    };
    save.mutate(
      {
        ...base,
        ...(days !== null && { dueDate: addDaysIso(todayIsoDate(), days) }),
        ...(km !== null && { dueKm: currentKm + km }),
      },
      {
        onSuccess: () => {
          setDaysText('');
          setKmText('');
          onSaved?.();
        },
      },
    );
  };

  return (
    <View style={styles.form}>
      <View style={styles.row}>
        <View style={styles.rowItem}>
          <TextField
            label={t('reminders.quick.days')}
            placeholder={t('reminders.fields.daysLeftPlaceholder')}
            inputMode="numeric"
            value={daysText}
            onChangeText={setDaysText}
          />
        </View>
        <View style={styles.rowItem}>
          <TextField
            label={t('reminders.quick.km')}
            placeholder={t('reminders.fields.kmLeftPlaceholder')}
            inputMode="numeric"
            value={kmText}
            onChangeText={setKmText}
          />
        </View>
      </View>
      <AppText variant="caption" color={error ? 'danger' : 'textMuted'}>
        {error ?? t('reminders.quick.hint', { km: formatNumber(currentKm) })}
      </AppText>
      <Button label={t('common.save')} loading={save.isPending} onPress={submit} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  rowItem: {
    flex: 1,
  },
});
