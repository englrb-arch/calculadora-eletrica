import { useTranslation } from 'react-i18next';

import { BackupSettings } from '@/features/backup';
import { CombustionReferenceSettings } from '@/features/dashboard';
import { ExportExpensesButton } from '@/features/expenses';
import { GameSettingsCard } from '@/features/gamification';
import { PanelPhotoSettings } from '@/features/panelPhoto';
import { ExportRechargesButton, useLowestRechargeOdometer } from '@/features/recharges';
import { VehicleSettings } from '@/features/vehicle';
import { AppText, Card, ScrollScreen } from '@/shared/ui';

export default function SettingsScreen() {
  const { t } = useTranslation();
  const lowestRechargeOdometerKm = useLowestRechargeOdometer();
  return (
    <ScrollScreen>
      <VehicleSettings maxInitialOdometerKm={lowestRechargeOdometerKm} />
      <BackupSettings />
      <CombustionReferenceSettings />
      <PanelPhotoSettings />
      <GameSettingsCard />
      <Card>
        <AppText variant="subtitle" accessibilityRole="header">
          {t('dataExport.title')}
        </AppText>
        <AppText color="textMuted">{t('dataExport.intro')}</AppText>
        <ExportRechargesButton />
        <ExportExpensesButton />
      </Card>
    </ScrollScreen>
  );
}
