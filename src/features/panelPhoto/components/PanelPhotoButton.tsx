import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText, Button, spacing } from '@/shared/ui';

import { toPanelFormValues, type PanelFormValues } from '../domain/panelReading';
import { useAccessCode, useReadPanelPhoto } from '../hooks/usePanelPhoto';
import { PanelReaderError, usePanelReader } from '../services/panelReader';

export type PanelPhotoButtonProps = {
  /** Receives the figures read, as form text; figures not read are left out. */
  onRead: (values: PanelFormValues) => void;
};

/** Fills the car panel fields from a photo of the car's trip screen. */
export function PanelPhotoButton({ onRead }: PanelPhotoButtonProps) {
  const { t } = useTranslation();
  const reader = usePanelReader();
  const accessCode = useAccessCode();
  const readPhoto = useReadPanelPhoto();

  if (!reader.enabled || accessCode.isPending) return null;
  if (!accessCode.data) {
    return (
      <AppText variant="caption" color="textMuted">
        {t('panelPhoto.needsCode')}
      </AppText>
    );
  }
  const code = accessCode.data;

  const errorCode =
    readPhoto.error instanceof PanelReaderError ? readPhoto.error.code : ('failed' as const);

  return (
    <View style={styles.container}>
      <Button
        label={t('panelPhoto.button')}
        variant="secondary"
        loading={readPhoto.isPending}
        onPress={() =>
          readPhoto.mutate(code, {
            onSuccess: (reading) => {
              if (reading) onRead(toPanelFormValues(reading));
            },
          })
        }
      />
      {readPhoto.isSuccess && readPhoto.data !== null && (
        <AppText variant="caption" color="primary" accessibilityLiveRegion="polite">
          {t('panelPhoto.read')}
        </AppText>
      )}
      {readPhoto.isError && (
        <AppText variant="caption" color="danger" accessibilityLiveRegion="polite">
          {t(`panelPhoto.errors.${errorCode}`)}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs,
  },
});
