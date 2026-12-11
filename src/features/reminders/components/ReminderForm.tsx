import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { maskDateInput } from '@/shared/lib/forms/dateInput';
import { AppText, Button, spacing, type ChoiceOption } from '@/shared/ui';
import { FormChoiceChips } from '@/shared/ui/form/FormChoiceChips';
import { FormTextField } from '@/shared/ui/form/FormTextField';

import { reminderKinds, type ReminderKind } from '../domain/reminder';
import {
  reminderFormSchema,
  suggestedRepeat,
  type ReminderFormInput,
  type ReminderFormValues,
} from '../domain/reminderForm';

export type ReminderFormProps = {
  defaultValues: ReminderFormInput;
  submitting: boolean;
  onSubmit: (values: ReminderFormValues) => void;
};

export function ReminderForm({ defaultValues, submitting, onSubmit }: ReminderFormProps) {
  const { t } = useTranslation();
  const { control, handleSubmit, setValue, getValues } = useForm<
    ReminderFormInput,
    unknown,
    ReminderFormValues
  >({ resolver: zodResolver(reminderFormSchema), defaultValues });

  // Picking a kind suggests its usual interval, unless the user typed another one.
  const kind = useWatch({ control, name: 'kind' });
  const previousKind = useRef(kind);
  useEffect(() => {
    if (previousKind.current === kind) return;
    const before = suggestedRepeat[previousKind.current];
    const next = suggestedRepeat[kind];
    previousKind.current = kind;
    const months = getValues('repeatMonths');
    const km = getValues('repeatKm');
    if (months === '' || months === String(before.months ?? '')) {
      setValue('repeatMonths', next.months?.toString() ?? '');
    }
    if (km === '' || km === String(before.km ?? '')) {
      setValue('repeatKm', next.km?.toString() ?? '');
    }
  }, [kind, getValues, setValue]);

  const kindOptions: ChoiceOption<ReminderKind>[] = reminderKinds.map((value) => ({
    value,
    label: t(`reminders.kinds.${value}`),
  }));

  return (
    <View style={styles.form}>
      <FormChoiceChips
        control={control}
        name="kind"
        label={t('reminders.fields.kind')}
        options={kindOptions}
      />
      <FormTextField
        control={control}
        name="title"
        label={t('reminders.fields.title')}
        placeholder={t('reminders.fields.titlePlaceholder')}
        hint={t('reminders.fields.optional')}
      />
      <AppText variant="subtitle" accessibilityRole="header" style={styles.section}>
        {t('reminders.fields.whenTitle')}
      </AppText>
      <AppText variant="caption" color="textMuted">
        {t('reminders.fields.whenIntro')}
      </AppText>
      <View style={styles.row}>
        <View style={styles.rowItem}>
          <FormTextField
            control={control}
            name="dueDate"
            label={t('reminders.fields.dueDate')}
            placeholder={t('reminders.fields.dueDatePlaceholder')}
            inputMode="numeric"
            format={maskDateInput}
          />
        </View>
        <View style={styles.rowItem}>
          <FormTextField
            control={control}
            name="dueKm"
            label={t('reminders.fields.dueKm')}
            placeholder={t('reminders.fields.dueKmPlaceholder')}
            inputMode="numeric"
          />
        </View>
      </View>
      <AppText variant="subtitle" accessibilityRole="header" style={styles.section}>
        {t('reminders.fields.repeatTitle')}
      </AppText>
      <AppText variant="caption" color="textMuted">
        {t('reminders.fields.repeatIntro')}
      </AppText>
      <View style={styles.row}>
        <View style={styles.rowItem}>
          <FormTextField
            control={control}
            name="repeatMonths"
            label={t('reminders.fields.repeatMonths')}
            inputMode="numeric"
          />
        </View>
        <View style={styles.rowItem}>
          <FormTextField
            control={control}
            name="repeatKm"
            label={t('reminders.fields.repeatKm')}
            inputMode="numeric"
          />
        </View>
      </View>
      <Button
        label={t('common.save')}
        loading={submitting}
        onPress={() => void handleSubmit(onSubmit)()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: spacing.md,
  },
  section: {
    marginTop: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  rowItem: {
    flex: 1,
  },
});
