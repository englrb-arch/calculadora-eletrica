import { useTranslation } from 'react-i18next';

import {
  chargeLocations,
  minPercentGainForLoss,
  plausibleLossRange,
  type ChargingLossReport,
  type LossMeasurement,
} from '@/features/recharges';
import { formatCurrency, formatNumber } from '@/shared/lib/format';
import { AppText, BarCompare, Card, colors, Disclosure } from '@/shared/ui';

export type ChargingLossCardProps = {
  report: ChargingLossReport;
};

const isPlausible = ({ lossPercent }: LossMeasurement) =>
  lossPercent >= plausibleLossRange.min && lossPercent <= plausibleLossRange.max;

/** How much of the energy paid for is lost while charging, per location. */
export function ChargingLossCard({ report }: ChargingLossCardProps) {
  const { t } = useTranslation();
  const rows: { key: string; label: string; measurement: LossMeasurement }[] =
    chargeLocations.flatMap((location) => {
      const measurement = report.byLocation[location];
      return measurement
        ? [{ key: location, label: t(`recharges.locations.${location}`), measurement }]
        : [];
    });
  if (report.overall && rows.length > 1) {
    rows.push({ key: 'overall', label: t('dashboard.lossOverall'), measurement: report.overall });
  }
  const anyImplausible = rows.some((row) => !isPlausible(row.measurement));

  return (
    <Card>
      <AppText variant="subtitle" accessibilityRole="header">
        {t('dashboard.lossTitle')}
      </AppText>
      {rows.length === 0 ? (
        <AppText color="textMuted">
          {t('dashboard.lossEmpty', { min: minPercentGainForLoss })}
        </AppText>
      ) : (
        <>
          <BarCompare
            rows={rows.map(({ key, label, measurement }) => {
              const loss = `${formatNumber(measurement.lossPercent, 1)}%`;
              const lostCost = formatCurrency(measurement.lostCostCents);
              return {
                key,
                label,
                value: Math.max(0, measurement.lossPercent),
                valueLabel: loss,
                color: isPlausible(measurement) ? colors.series1 : colors.warning,
                detail: t('dashboard.lossDetail', { count: measurement.samples, cost: lostCost }),
                accessibilityLabel: t('dashboard.lossRow', {
                  location: label,
                  loss,
                  count: measurement.samples,
                  cost: lostCost,
                }),
              };
            })}
          />
          {anyImplausible && (
            <AppText variant="caption" color="warning">
              {t('dashboard.lossImplausible')}
            </AppText>
          )}
          <Disclosure label={t('dashboard.howCalculated')}>
            <AppText variant="caption" color="textMuted">
              {t('dashboard.lossNote', { min: minPercentGainForLoss })}
            </AppText>
          </Disclosure>
        </>
      )}
    </Card>
  );
}
