import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { formatDate, formatNumber } from '@/shared/lib/format';
import { maskDateInput, parseDateInput } from '@/shared/lib/forms/dateInput';
import { parseIntegerInput } from '@/shared/lib/forms/numberInput';
import { AppText, Button, spacing, TextField, type ChoiceOption } from '@/shared/ui';
import { FormChoiceChips } from '@/shared/ui/form/FormChoiceChips';
import { FormTextField } from '@/shared/ui/form/FormTextField';

import { addDaysIso, daysBetween, reminderKinds, type ReminderKind } from '../domain/reminder';
import {
  reminderFormSchema,
  suggestedRepeat,
  type ReminderFormInput,
  type ReminderFormValues,
} from '../domain/reminderForm';

export type ReminderFormProps = {
  defaultValues: ReminderFormInput;
  /** Lets the user type "days left" / "km left" as the car shows them. */
  today: string;
  currentKm: number;
  submitting: boolean;
  onSubmit: (values: ReminderFormValues) => void;
};

export function ReminderForm({
  defaultValues,
  today,
  currentKm,
  submitting,
  onSubmit,
}: ReminderFormProps) {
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
      <LeftFields control={control} setValue={setValue} today={today} currentKm={currentKm} />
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

type ReminderFormMethods = ReturnType<
  typeof useForm<ReminderFormInput, unknown, ReminderFormValues>
>;

/**
 * "Days left" and "km left", as the car's service screen shows them: typing one fills the date or
 * the km above, and they follow those fields when typed directly.
 */
function LeftFields({
  control,
  setValue,
  today,
  currentKm,
}: {
  control: ReminderFormMethods['control'];
  setValue: ReminderFormMethods['setValue'];
  today: string;
  currentKm: number;
}) {
  const { t } = useTranslation();
  const dueDate = parseDateInput(useWatch({ control, name: 'dueDate' }));
  const dueKm = parseIntegerInput(useWatch({ control, name: 'dueKm' }));
  const [daysText, setDaysText] = useState('');
  const [kmText, setKmText] = useState('');

  const typedDays = parseIntegerInput(daysText);
  const days =
    typedDays !== null && dueDate === addDaysIso(today, typedDays)
      ? daysText
      : dueDate
        ? String(daysBetween(today, dueDate))
        : '';
  const typedKm = parseIntegerInput(kmText);
  const km =
    typedKm !== null && dueKm === currentKm + typedKm
      ? kmText
      : dueKm !== null
        ? String(dueKm - currentKm)
        : '';

  return (
    <View style={styles.left}>
      <View style={styles.row}>
        <View style={styles.rowItem}>
          <TextField
            label={t('reminders.fields.daysLeft')}
            placeholder={t('reminders.fields.daysLeftPlaceholder')}
            inputMode="numeric"
            value={days}
            onChangeText={(text) => {
              setDaysText(text);
              const value = parseIntegerInput(text);
              setValue('dueDate', value === null ? '' : formatDate(addDaysIso(today, value)), {
                shouldValidate: true,
              });
            }}
          />
        </View>
        <View style={styles.rowItem}>
          <TextField
            label={t('reminders.fields.kmLeft')}
            placeholder={t('reminders.fields.kmLeftPlaceholder')}
            inputMode="numeric"
            value={km}
            onChangeText={(text) => {
              setKmText(text);
              const value = parseIntegerInput(text);
              setValue('dueKm', value === null ? '' : String(currentKm + value), {
                shouldValidate: true,
              });
            }}
          />
        </View>
      </View>
      <AppText variant="caption" color="textMuted">
        {t('reminders.fields.leftHint', { km: formatNumber(currentKm) })}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  left: {
    gap: spacing.xs,
  },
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
