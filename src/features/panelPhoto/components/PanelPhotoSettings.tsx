import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';

import { requiredText } from '@/shared/lib/forms/fields';
import { AppText, Button, Card, ErrorState, LoadingState } from '@/shared/ui';
import { FormTextField } from '@/shared/ui/form/FormTextField';

import { useAccessCode, useSaveAccessCode } from '../hooks/usePanelPhoto';
import { usePanelReader } from '../services/panelReader';

const accessCodeFormSchema = z.object({ accessCode: requiredText });
type AccessCodeFormInput = z.input<typeof accessCodeFormSchema>;

/** Lets the user store the photo reader's access code on this device. */
export function PanelPhotoSettings() {
  const { t } = useTranslation();
  const reader = usePanelReader();
  const accessCode = useAccessCode();
  const save = useSaveAccessCode();

  if (!reader.enabled) return null;
  if (accessCode.isPending) return <LoadingState />;
  if (accessCode.isError)
    return <ErrorState error={accessCode.error} onRetry={() => void accessCode.refetch()} />;

  return (
    <Card>
      <AppText variant="subtitle" accessibilityRole="header">
        {t('panelPhoto.settingsTitle')}
      </AppText>
      <AppText color="textMuted">{t('panelPhoto.settingsIntro')}</AppText>
      <AccessCodeForm
        defaultValue={accessCode.data ?? ''}
        submitting={save.isPending}
        onSubmit={(code) => save.mutate(code)}
      />
      {save.isSuccess && (
        <AppText color="primary" accessibilityLiveRegion="polite">
          {t('panelPhoto.saved')}
        </AppText>
      )}
      {save.isError && (
        <AppText color="danger" accessibilityLiveRegion="polite">
          {t('panelPhoto.saveFailed')}
        </AppText>
      )}
    </Card>
  );
}

function AccessCodeForm({
  defaultValue,
  submitting,
  onSubmit,
}: {
  defaultValue: string;
  submitting: boolean;
  onSubmit: (code: string) => void;
}) {
  const { t } = useTranslation();
  const { control, handleSubmit } = useForm<AccessCodeFormInput>({
    resolver: zodResolver(accessCodeFormSchema),
    defaultValues: { accessCode: defaultValue },
  });
  return (
    <>
      <FormTextField
        control={control}
        name="accessCode"
        label={t('panelPhoto.accessCode')}
        hint={t('panelPhoto.accessCodeHint')}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
      />
      <Button
        label={t('common.save')}
        loading={submitting}
        onPress={() => void handleSubmit((values) => onSubmit(values.accessCode))()}
      />
    </>
  );
}
