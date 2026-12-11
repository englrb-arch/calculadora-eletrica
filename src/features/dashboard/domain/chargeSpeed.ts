import type { RechargeEntry } from './metrics';

export type ChargeSpeed = {
  chargerType: 'ac' | 'dc';
  sessions: number;
  /** Energy-weighted average power, in kW, over sessions with a charging time. */
  averagePowerKw: number | null;
  /** Average price paid per kWh with this charger type; null when all were free. */
  averagePriceCentsPerKwh: number | null;
};

/** Speed and price per kind of charger, from recharges where the type was informed. */
export function computeChargeSpeed(recharges: readonly RechargeEntry[]): ChargeSpeed[] {
  return (['ac', 'dc'] as const).flatMap((chargerType) => {
    const sessions = recharges.filter((recharge) => recharge.chargerType === chargerType);
    if (sessions.length === 0) return [];
    const timed = sessions.filter((recharge) => recharge.durationMinutes);
    const timedKwh = timed.reduce((sum, recharge) => sum + recharge.energyKwh, 0);
    const hours = timed.reduce((sum, recharge) => sum + (recharge.durationMinutes ?? 0) / 60, 0);
    const paid = sessions.filter((recharge) => recharge.location !== 'free');
    const paidKwh = paid.reduce((sum, recharge) => sum + recharge.energyKwh, 0);
    const paidCents = paid.reduce((sum, recharge) => sum + recharge.costCents, 0);
    return [
      {
        chargerType,
        sessions: sessions.length,
        averagePowerKw: hours > 0 ? timedKwh / hours : null,
        averagePriceCentsPerKwh: paidKwh > 0 ? paidCents / paidKwh : null,
      },
    ];
  });
}
