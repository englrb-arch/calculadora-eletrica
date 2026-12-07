import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import {
  autoRepairOnce,
  canReloadApp,
  clearOfflineCopy,
  eraseAllData,
  reloadApp,
} from '@/shared/lib/appRepair';
import { downloadAllStoredData } from '@/shared/lib/storage/downloadAllStoredData';

import { AppText } from './AppText';
import { Button } from './Button';
import { ConfirmDeleteButton } from './ConfirmDeleteButton';
import { EmptyState } from './EmptyState';
import { colors, spacing } from './theme/tokens';

export function LoadingState() {
  const { t } = useTranslation();
  return (
    <View style={styles.centered}>
      <ActivityIndicator
        size="large"
        color={colors.primary}
        accessibilityLabel={t('common.loading')}
      />
    </View>
  );
}

export type ErrorStateProps = {
  title?: string;
  message?: string;
  onRetry?: () => void;
  /** The error itself: its message is shown so the user can report it. */
  error?: unknown;
};

function errorMessage(error: unknown): string | null {
  if (error instanceof Error) return `${error.name}: ${error.message}`;
  if (error === undefined || error === null) return null;
  return String(error);
}

export function ErrorState({ title, message, onRetry, error }: ErrorStateProps) {
  const { t } = useTranslation();
  const [repairing, setRepairing] = useState(false);
  const details = errorMessage(error);

  // A stale offline copy can break screens after an update: drop it and reload, once per session.
  useEffect(() => {
    let active = true;
    void autoRepairOnce().then((reloading) => {
      if (active && reloading) setRepairing(true);
    });
    return () => {
      active = false;
    };
  }, []);

  if (repairing) {
    return <EmptyState title={t('common.repairing')} message="" />;
  }

  return (
    <EmptyState
      title={title ?? t('common.errorTitle')}
      message={message ?? t('common.errorMessage')}
      action={
        <View style={styles.actions}>
          {onRetry && <Button label={t('common.retry')} variant="secondary" onPress={onRetry} />}
          <EmergencyDataDownload />
          <ResetEverything />
          {details && (
            <AppText variant="caption" color="textMuted" selectable style={styles.details}>
              {t('common.errorDetails', { message: details })}
            </AppText>
          )}
        </View>
      }
    />
  );
}

/** Last resort: erases all data and the offline copy, then starts the app from scratch. */
function ResetEverything() {
  const { t } = useTranslation();
  const [resetting, setResetting] = useState(false);
  return (
    <View style={styles.actions}>
      <ConfirmDeleteButton
        label={t('common.resetAll')}
        confirmLabel={t('common.resetAllConfirm')}
        loading={resetting}
        onConfirm={() => {
          setResetting(true);
          void (async () => {
            await eraseAllData();
            await clearOfflineCopy();
            if (canReloadApp) reloadApp();
            else setResetting(false);
          })();
        }}
      />
      <AppText variant="caption" color="textMuted">
        {t('common.resetAllHint')}
      </AppText>
    </View>
  );
}

/** Lets the user save everything stored on the device, even while screens are broken. */
function EmergencyDataDownload() {
  const { t } = useTranslation();
  // Works without a query client, so it is safe on the root error screen.
  const [status, setStatus] = useState<'idle' | 'saving' | 'done' | 'failed'>('idle');
  const download = async () => {
    setStatus('saving');
    try {
      await downloadAllStoredData();
      setStatus('done');
    } catch {
      setStatus('failed');
    }
  };
  return (
    <View style={styles.actions}>
      <Button
        label={t('common.downloadData')}
        variant="secondary"
        loading={status === 'saving'}
        onPress={() => void download()}
      />
      <AppText variant="caption" color={status === 'failed' ? 'danger' : 'textMuted'}>
        {status === 'done'
          ? t('common.downloadDataDone')
          : status === 'failed'
            ? t('common.downloadDataFailed')
            : t('common.downloadDataHint')}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  actions: {
    gap: spacing.sm,
    alignItems: 'stretch',
  },
  details: {
    textAlign: 'center',
  },
});
