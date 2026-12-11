import { useTranslation } from 'react-i18next';

import { formatCurrency } from '@/shared/lib/format';
import { AppText, BarCompare, Card, colors } from '@/shared/ui';

import type { StationPrice } from '../domain/stations';

/** Price per kWh at each named station, so the cheapest stands out. */
export function StationsCard({ stations }: { stations: readonly StationPrice[] }) {
  const { t } = useTranslation();
  if (stations.length === 0) return null;
  // Only call one the cheapest when it really is (ties and near-ties are not).
  const [first, second] = stations;
  const hasCheapest =
    first !== undefined &&
    second !== undefined &&
    first.averagePriceCentsPerKwh < second.averagePriceCentsPerKwh * 0.99;
  return (
    <Card>
      <AppText variant="subtitle" accessibilityRole="header">
        {t('dashboard.stations.title')}
      </AppText>
      <BarCompare
        rows={stations.map((station, index) => ({
          key: station.name,
          label:
            index === 0 && hasCheapest
              ? t('dashboard.stations.cheapest', { name: station.name })
              : station.name,
          value: station.averagePriceCentsPerKwh,
          valueLabel: t('dashboard.stations.price', {
            price: formatCurrency(station.averagePriceCentsPerKwh),
          }),
          color: index === 0 && hasCheapest ? colors.success : colors.series1,
          detail: t('dashboard.speed.sessions', { count: station.recharges }),
        }))}
      />
    </Card>
  );
}
