import { useTranslation } from 'react-i18next';

import { formatCurrency, formatNumber } from '@/shared/lib/format';
import { AppText, BarCompare, Card, colors, Disclosure } from '@/shared/ui';

import type { UsageTotals } from '../domain/metrics';

export type UsageComparisonCardProps = {
  rows: readonly UsageTotals[];
};

const usageColors = { city: colors.series1, highway: colors.series2, mixed: colors.series3 };

/** Consumption in town, on the highway and mixed, as bars on a shared scale. */
export function UsageComparisonCard({ rows }: UsageComparisonCardProps) {
  const { t } = useTranslation();

  return (
    <Card>
      <AppText variant="subtitle" accessibilityRole="header">
        {t('dashboard.usageTitle')}
      </AppText>
      {rows.length === 0 ? (
        <AppText color="textMuted">{t('dashboard.usageEmpty')}</AppText>
      ) : (
        <>
          <BarCompare
            rows={rows.map((row) => {
              const usage = t(`dashboard.usages.${row.usage}`);
              const consumption = formatNumber(row.consumptionKwhPer100Km, 1);
              const costPerKm = formatCurrency(row.energyCostPerKmCents);
              const km = formatNumber(row.distanceKm);
              return {
                key: row.usage,
                label: usage,
                value: row.consumptionKwhPer100Km,
                valueLabel: t('dashboard.kwhPer100Km', { value: consumption }),
                color: usageColors[row.usage],
                detail: t('dashboard.usageDetail', { costPerKm, km }),
                accessibilityLabel: t('dashboard.usageRow', { usage, consumption, costPerKm, km }),
              };
            })}
          />
          <Disclosure label={t('dashboard.howCalculated')}>
            <AppText variant="caption" color="textMuted">
              {t('dashboard.usageNote')}
            </AppText>
          </Disclosure>
        </>
      )}
    </Card>
  );
}
