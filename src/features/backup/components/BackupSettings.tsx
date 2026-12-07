import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useExpenses } from '@/features/expenses';
import { useRecharges } from '@/features/recharges';
import { formatDate } from '@/shared/lib/format';
import { AppText, Button, Card, spacing } from '@/shared/ui';

import { summarizeBackup, type Backup } from '../domain/backupFile';
import {
  useExportBackup,
  useLastBackupAt,
  usePickBackup,
  useRestoreBackup,
} from '../hooks/useBackup';

/** Saves all data to a file, and restores it from one after the user confirms. */
export function BackupSettings() {
  const { t } = useTranslation();
  const lastBackupAt = useLastBackupAt();
  const exportBackup = useExportBackup();
  const pickBackup = usePickBackup();
  const restore = useRestoreBackup();

  const picked = pickBackup.data;
  const pendingBackup = picked?.ok && !restore.isSuccess ? picked.backup : null;

  return (
    <Card>
      <AppText variant="subtitle" accessibilityRole="header">
        {t('backup.title')}
      </AppText>
      <AppText color="textMuted">{t('backup.intro')}</AppText>
      <AppText variant="caption" color="textMuted">
        {lastBackupAt.data
          ? t('backup.lastBackup', { date: formatDate(lastBackupAt.data.slice(0, 10)) })
          : t('backup.neverBackedUp')}
      </AppText>

      <Button
        label={t('backup.export')}
        loading={exportBackup.isPending}
        onPress={() => exportBackup.mutate()}
      />
      {exportBackup.isSuccess && (
        <AppText color="primary" accessibilityLiveRegion="polite">
          {t('backup.exported')}
        </AppText>
      )}
      {exportBackup.isError && (
        <AppText color="danger" accessibilityLiveRegion="polite">
          {t('backup.exportFailed')}
        </AppText>
      )}

      <Button
        label={t('backup.restore')}
        variant="secondary"
        loading={pickBackup.isPending}
        onPress={() => {
          restore.reset();
          pickBackup.mutate();
        }}
      />
      {picked && !picked.ok && (
        <AppText color="danger" accessibilityLiveRegion="polite">
          {t(`backup.errors.${picked.error}`)}
        </AppText>
      )}
      {pendingBackup && (
        <RestorePreview
          backup={pendingBackup}
          restoring={restore.isPending}
          onConfirm={() => restore.mutate(pendingBackup.data)}
          onCancel={() => pickBackup.reset()}
        />
      )}
      {restore.isSuccess && (
        <AppText color="primary" accessibilityLiveRegion="polite">
          {t('backup.restored')}
        </AppText>
      )}
      {restore.isError && (
        <AppText color="danger" accessibilityLiveRegion="polite">
          {t('backup.restoreFailed')}
        </AppText>
      )}

      <AppText variant="caption" color="textMuted">
        {t('backup.accessCodeNote')}
      </AppText>
    </Card>
  );
}

function RestorePreview({
  backup,
  restoring,
  onConfirm,
  onCancel,
}: {
  backup: Backup;
  restoring: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const recharges = useRecharges();
  const expenses = useExpenses();
  const summary = summarizeBackup(backup.data);

  return (
    <View style={styles.preview} accessibilityLiveRegion="polite">
      <AppText variant="subtitle">
        {t('backup.previewTitle', { date: formatDate(backup.exportedAt.slice(0, 10)) })}
      </AppText>
      <AppText>
        {t('backup.previewContents', {
          vehicle: summary.vehicleName ?? t('backup.noVehicle'),
          recharges: summary.recharges,
          expenses: summary.expenses,
        })}
      </AppText>
      <AppText variant="caption" color="warning">
        {t('backup.previewWarning', {
          recharges: recharges.data?.length ?? 0,
          expenses: expenses.data?.length ?? 0,
        })}
      </AppText>
      <View style={styles.row}>
        <Button
          style={styles.rowItem}
          label={t('common.cancel')}
          variant="secondary"
          onPress={onCancel}
        />
        <Button
          style={styles.rowItem}
          label={t('backup.confirmRestore')}
          variant="danger"
          loading={restoring}
          onPress={onConfirm}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  preview: {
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
