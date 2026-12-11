import { useTranslation } from 'react-i18next';

import { formatCurrency, formatNumber } from '@/shared/lib/format';
import { AppText, BarCompare, Card, colors } from '@/shared/ui';

import type { ChargeSpeed } from '../domain/chargeSpeed';

const typeColors = { ac: colors.series1, dc: colors.series2 };

/** How fast each kind of charger was, and what its energy cost. */
export function ChargeSpeedCard({ speeds }: { speeds: readonly ChargeSpeed[] }) {
  const { t } = useTranslation();
  if (speeds.length === 0) return null;
  const ac = speeds.find((speed) => speed.chargerType === 'ac')?.averagePriceCentsPerKwh;
  const dc = speeds.find((speed) => speed.chargerType === 'dc')?.averagePriceCentsPerKwh;
  const premium = ac && dc ? Math.round((dc / ac - 1) * 100) : null;

  return (
    <Card>
      <AppText variant="subtitle" accessibilityRole="header">
        {t('dashboard.speed.title')}
      </AppText>
      <BarCompare
        rows={speeds.map((speed) => ({
          key: speed.chargerType,
          label: t(`recharges.chargerTypes.${speed.chargerType}`),
          value: speed.averagePowerKw ?? 0,
          valueLabel:
            speed.averagePowerKw === null
              ? t('dashboard.speed.noTime')
              : t('recharges.item.power', { kw: formatNumber(speed.averagePowerKw, 1) }),
          color: typeColors[speed.chargerType],
          detail: [
            speed.averagePriceCentsPerKwh !== null &&
              t('dashboard.speed.price', { price: formatCurrency(speed.averagePriceCentsPerKwh) }),
            t('dashboard.speed.sessions', { count: speed.sessions }),
          ]
            .filter(Boolean)
            .join(' · '),
        }))}
      />
      {premium !== null && premium > 0 && (
        <AppText variant="caption" color="textMuted">
          {t('dashboard.speed.premium', { percent: premium })}
        </AppText>
      )}
    </Card>
  );
}
