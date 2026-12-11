import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { exportCsv } from '@/shared/lib/fileExport/exportFile';
import { todayIsoDate } from '@/shared/lib/forms/dateInput';
import { AppText, Button } from '@/shared/ui';

import { rechargesToCsvRows } from '../domain/rechargeCsv';
import { useRecharges } from '../hooks/useRecharges';

/** Exports every recharge as a CSV file (download on web, share sheet on mobile). */
export function ExportRechargesButton() {
  const { t } = useTranslation();
  const recharges = useRecharges();
  const exportFile = useMutation({
    mutationFn: () =>
      exportCsv(
        t('dataExport.rechargesFileName'),
        todayIsoDate(),
        rechargesToCsvRows(recharges.data ?? [], {
          headers: {
            date: t('dataExport.rechargeHeaders.date'),
            location: t('dataExport.rechargeHeaders.location'),
            energy: t('dataExport.rechargeHeaders.energy'),
            cost: t('dataExport.rechargeHeaders.cost'),
            pricePerKwh: t('dataExport.rechargeHeaders.pricePerKwh'),
            odometer: t('dataExport.rechargeHeaders.odometer'),
            startPercent: t('dataExport.rechargeHeaders.startPercent'),
            endPercent: t('dataExport.rechargeHeaders.endPercent'),
            energySource: t('dataExport.rechargeHeaders.energySource'),
            usage: t('dataExport.rechargeHeaders.usage'),
            panelDistance: t('dataExport.rechargeHeaders.panelDistance'),
            panelConsumption: t('dataExport.rechargeHeaders.panelConsumption'),
            panelSpeed: t('dataExport.rechargeHeaders.panelSpeed'),
            panelAc: t('dataExport.rechargeHeaders.panelAc'),
            chargerType: t('dataExport.rechargeHeaders.chargerType'),
            duration: t('dataExport.rechargeHeaders.duration'),
            station: t('dataExport.rechargeHeaders.station'),
          },
          locationLabel: (location) => t(`recharges.locations.${location}`),
          energySourceLabel: (source) => t(`dataExport.energySources.${source}`),
          usageLabel: (usage) => t(`recharges.usages.${usage}`),
          chargerTypeLabel: (type) => t(`recharges.chargerTypes.${type}`),
        }),
      ),
  });
  const empty = (recharges.data?.length ?? 0) === 0;

  return (
    <>
      <Button
        label={t('dataExport.recharges')}
        variant="secondary"
        disabled={empty}
        loading={exportFile.isPending}
        accessibilityHint={empty ? t('dataExport.nothingToExport') : undefined}
        onPress={() => exportFile.mutate()}
      />
      {exportFile.isError && (
        <AppText color="danger" accessibilityLiveRegion="polite">
          {t('dataExport.failed')}
        </AppText>
      )}
    </>
  );
}
