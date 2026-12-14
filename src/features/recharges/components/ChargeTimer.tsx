import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { chargingLossOf, useVehicle } from '@/features/vehicle';
import { formatCurrency, formatNumber } from '@/shared/lib/format';
import { parseDecimalInput, parseIntegerInput } from '@/shared/lib/forms/numberInput';
import {
  AppText,
  Button,
  Card,
  clockDigits,
  clockGlow,
  clockPanel,
  colors,
  SegmentedControl,
  spacing,
  TextField,
  useReduceMotion,
} from '@/shared/ui';

import { energyFromBatteryPercent } from '../domain/batteryEnergy';
import { learnHabits } from '../domain/habits';
import { useRecharges } from '../hooks/useRecharges';
import {
  calendarDaysBetween,
  chargeEnd,
  clockTime,
  minutesLeft,
  minutesUntilClock,
  parseClockInput,
  percentAfter,
} from '../domain/chargeTimer';
import { formatDuration } from '../domain/session';

export type ChargeDraft = {
  startPercent?: number;
  endPercent?: number;
  durationMinutes?: number;
};

export type ChargeTimerProps = {
  /** The current time; injectable for tests. */
  getNow?: () => Date;
  /** Opens a new recharge filled with what was typed here. */
  onRegister?: (draft: ChargeDraft) => void;
};

/**
 * Type the time left shown by the car and see, on a digital clock, when the charge ends; with the
 * battery level, also the energy still to go in and what it costs at home.
 */
export function ChargeTimer({ getNow = () => new Date(), onRegister }: ChargeTimerProps) {
  const { t } = useTranslation();
  const vehicle = useVehicle();
  const reduceMotion = useReduceMotion();
  const [hours, setHours] = useState('');
  const [minutes, setMinutes] = useState('');
  const [percent, setPercent] = useState('');
  // Until typed, the target is where the user usually stops charging.
  const recharges = useRecharges();
  const usualTarget = learnHabits(recharges.data ?? []).lastEndPercent ?? 100;
  const [typedTarget, setTarget] = useState<string | null>(null);
  const target = typedTarget ?? String(usualTarget);
  const [mode, setMode] = useState<'end' | 'stopAt'>('end');
  const [stopAt, setStopAt] = useState('');
  const [power, setPower] = useState('');
  // The moment the time left was typed: the end time counts from it.
  const [typedAt, setTypedAt] = useState(() => getNow());
  const [now, setNow] = useState(() => getNow());

  // Tick every second: the countdown follows the clock and the colon blinks.
  useEffect(() => {
    const id = setInterval(() => setNow(getNow()), 1000);
    return () => clearInterval(id);
  }, [getNow]);

  const h = hours.trim() === '' ? 0 : parseIntegerInput(hours);
  const m = minutes.trim() === '' ? 0 : parseIntegerInput(minutes);
  const valid =
    h !== null && m !== null && m < 60 && (hours.trim() !== '' || minutes.trim() !== '');
  const total = valid ? h * 60 + m : null;
  const end = total === null ? null : chargeEnd(typedAt, total);

  const onTime = (setter: (text: string) => void) => (text: string) => {
    setter(text);
    setTypedAt(getNow());
  };

  const days = end ? calendarDaysBetween(now, end) : 0;
  const dayText =
    days <= 0
      ? t('chargeTimer.today')
      : days === 1
        ? t('chargeTimer.tomorrow')
        : end!.toLocaleDateString('pt-BR', { weekday: 'long' });
  const left = end ? minutesLeft(now, end) : 0;
  const blinkOff = !reduceMotion && now.getSeconds() % 2 === 1;
  const time = end ? clockTime(end) : '--:--';

  // Energy still to go in, from the battery level.
  const current = parseIntegerInput(percent);
  const goal = parseIntegerInput(target);
  const energy =
    vehicle.data && current !== null && goal !== null && goal <= 100 && goal > current
      ? energyFromBatteryPercent({
          capacityKwh: vehicle.data.batteryCapacityKwh,
          startPercent: current,
          endPercent: goal,
          chargingLossPercent: chargingLossOf(vehicle.data),
        })
      : null;
  const homePrice = vehicle.data?.homePriceCentsPerKwh;

  // "% na hora": the battery level when unplugging at a chosen time.
  const stop = parseClockInput(stopAt);
  const stopMinutes = stop ? minutesUntilClock(typedAt, stop) : null;
  const stopDate = stopMinutes === null ? null : chargeEnd(typedAt, stopMinutes);
  const powerKw = parseDecimalInput(power);
  const atStop =
    mode === 'stopAt' && stopMinutes !== null && current !== null && goal !== null && goal <= 100
      ? percentAfter({
          currentPercent: current,
          targetPercent: goal,
          minutesToTarget: total,
          powerKw,
          capacityKwh: vehicle.data?.batteryCapacityKwh,
          chargingLossPercent: vehicle.data ? chargingLossOf(vehicle.data) : undefined,
          minutes: stopMinutes,
        })
      : null;
  // Shown as typed (the end moment carries the seconds of when the time was entered).
  const stopText = stop
    ? `${String(stop.hours).padStart(2, '0')}:${String(stop.minutes).padStart(2, '0')}`
    : '';
  const stopDays = stopDate ? calendarDaysBetween(now, stopDate) : 0;
  const stopDay = stopDays <= 0 ? t('chargeTimer.today') : t('chargeTimer.tomorrow');
  const stopEnergy =
    atStop !== null && vehicle.data && current !== null && atStop > current
      ? energyFromBatteryPercent({
          capacityKwh: vehicle.data.batteryCapacityKwh,
          startPercent: current,
          endPercent: atStop,
          chargingLossPercent: chargingLossOf(vehicle.data),
        })
      : null;

  return (
    <View style={styles.container}>
      <SegmentedControl
        label={t('chargeTimer.mode')}
        options={[
          { value: 'end', label: t('chargeTimer.modeEnd') },
          { value: 'stopAt', label: t('chargeTimer.modeStopAt') },
        ]}
        value={mode}
        onChange={setMode}
      />
      {mode === 'stopAt' ? (
        <View
          accessible
          accessibilityLiveRegion="polite"
          accessibilityLabel={
            atStop !== null && stop
              ? t('chargeTimer.percentAt', {
                  percent: Math.floor(atStop),
                  time: stopAt && stopDate ? stopText : '',
                  day: stopDay,
                })
              : t('chargeTimer.typeStop')
          }
          style={styles.panel}>
          <View style={styles.panelHeader}>
            <MaterialCommunityIcons name="battery-charging" size={18} color={clockDigits} />
            <AppText style={styles.panelLabel}>{t('chargeTimer.batteryAt')}</AppText>
          </View>
          <View style={styles.digitsRow}>
            <AppText style={styles.digits}>
              {atStop === null ? '--' : String(Math.floor(atStop))}
            </AppText>
            <AppText style={[styles.digits, styles.percentSign]}>%</AppText>
          </View>
          <AppText style={styles.day}>
            {stopDate && atStop !== null
              ? t('chargeTimer.atTime', { time: stopText, day: stopDay }).toUpperCase()
              : t('chargeTimer.typeStop')}
          </AppText>
          {stopMinutes !== null && atStop !== null && (
            <AppText style={styles.countdown}>
              {t('chargeTimer.charging', { time: formatDuration(stopMinutes) })}
            </AppText>
          )}
        </View>
      ) : (
        <View
          accessible
          accessibilityLiveRegion="polite"
          accessibilityLabel={
            end ? t('chargeTimer.endsAt', { time, day: dayText }) : t('chargeTimer.typeTime')
          }
          style={styles.panel}>
          <View style={styles.panelHeader}>
            <MaterialCommunityIcons name="ev-plug-type2" size={18} color={clockDigits} />
            <AppText style={styles.panelLabel}>{t('chargeTimer.ends')}</AppText>
          </View>
          <View style={styles.digitsRow}>
            <AppText style={styles.digits}>{time.slice(0, 2)}</AppText>
            <AppText style={[styles.digits, blinkOff && end && styles.colonOff]}>:</AppText>
            <AppText style={styles.digits}>{time.slice(3)}</AppText>
          </View>
          <AppText style={styles.day}>
            {end ? dayText.toUpperCase() : t('chargeTimer.typeTime')}
          </AppText>
          {end && (
            <AppText style={styles.countdown}>
              {left > 0
                ? t('chargeTimer.left', { time: formatDuration(left) })
                : t('chargeTimer.done')}
            </AppText>
          )}
        </View>
      )}

      {mode === 'stopAt' && (
        <Card>
          <AppText variant="subtitle" accessibilityRole="header">
            {t('chargeTimer.stopTitle')}
          </AppText>
          <View style={styles.row}>
            <View style={styles.rowItem}>
              <TextField
                label={t('chargeTimer.stopAt')}
                placeholder="05:30"
                inputMode="numeric"
                value={stopAt}
                onChangeText={setStopAt}
                error={stopAt.trim() !== '' && !stop ? t('chargeTimer.stopError') : undefined}
              />
            </View>
            <View style={styles.rowItem}>
              <TextField
                label={t('chargeTimer.percentNow')}
                placeholder="23"
                inputMode="numeric"
                value={percent}
                onChangeText={onTime(setPercent)}
              />
            </View>
          </View>
          {stopEnergy && (
            <View accessible style={styles.result}>
              <MaterialCommunityIcons name="lightning-bolt" size={20} color={colors.primary} />
              <AppText style={styles.resultText}>
                {homePrice
                  ? t('chargeTimer.energyCostUntil', {
                      kwh: formatNumber(stopEnergy.gridKwh, 1),
                      cost: formatCurrency(stopEnergy.gridKwh * homePrice),
                    })
                  : t('chargeTimer.energyUntil', { kwh: formatNumber(stopEnergy.gridKwh, 1) })}
              </AppText>
            </View>
          )}
        </Card>
      )}

      <Card>
        <AppText variant="subtitle" accessibilityRole="header">
          {t('chargeTimer.remaining')}
        </AppText>
        <View style={styles.row}>
          <View style={styles.rowItem}>
            <TextField
              label={t('chargeTimer.hours')}
              placeholder="13"
              inputMode="numeric"
              value={hours}
              onChangeText={onTime(setHours)}
            />
          </View>
          <View style={styles.rowItem}>
            <TextField
              label={t('chargeTimer.minutes')}
              placeholder="6"
              inputMode="numeric"
              value={minutes}
              onChangeText={onTime(setMinutes)}
              error={m !== null && m >= 60 ? t('chargeTimer.minutesError') : undefined}
            />
          </View>
        </View>
        {mode === 'stopAt' && (
          <TextField
            label={t('chargeTimer.power')}
            placeholder="2,5"
            inputMode="decimal"
            value={power}
            onChangeText={setPower}
          />
        )}
        <AppText variant="caption" color="textMuted" style={styles.regular}>
          {mode === 'stopAt'
            ? t('chargeTimer.stopHint')
            : t('chargeTimer.hint', { now: clockTime(now) })}
        </AppText>
      </Card>

      {mode === 'end' && (
        <Card>
          <AppText variant="subtitle" accessibilityRole="header">
            {t('chargeTimer.energyTitle')}
          </AppText>
          <View style={styles.row}>
            <View style={styles.rowItem}>
              <TextField
                label={t('chargeTimer.percentNow')}
                placeholder="23"
                inputMode="numeric"
                value={percent}
                onChangeText={setPercent}
              />
            </View>
            <View style={styles.rowItem}>
              <TextField
                label={t('chargeTimer.percentTarget')}
                inputMode="numeric"
                value={target}
                onChangeText={setTarget}
              />
            </View>
          </View>
          {energy ? (
            <View accessible style={styles.result}>
              <MaterialCommunityIcons name="lightning-bolt" size={20} color={colors.primary} />
              <AppText style={styles.resultText}>
                {homePrice
                  ? t('chargeTimer.energyCost', {
                      kwh: formatNumber(energy.gridKwh, 1),
                      cost: formatCurrency(energy.gridKwh * homePrice),
                    })
                  : t('chargeTimer.energy', { kwh: formatNumber(energy.gridKwh, 1) })}
              </AppText>
            </View>
          ) : (
            <AppText variant="caption" color="textMuted" style={styles.regular}>
              {t('chargeTimer.energyHint')}
            </AppText>
          )}
        </Card>
      )}

      {onRegister && (
        <Button
          label={t('chargeTimer.register')}
          variant="secondary"
          onPress={() =>
            onRegister(
              mode === 'stopAt'
                ? {
                    startPercent: current ?? undefined,
                    endPercent: atStop === null ? undefined : Math.floor(atStop),
                    durationMinutes: stopMinutes ?? undefined,
                  }
                : {
                    startPercent: current ?? undefined,
                    endPercent: goal !== null && goal <= 100 ? goal : undefined,
                    durationMinutes: total ?? undefined,
                  },
            )
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  panel: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    borderRadius: 20,
    backgroundColor: clockPanel,
  },
  panelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  panelLabel: {
    color: clockDigits,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  digitsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  digits: {
    color: clockDigits,
    fontSize: 84,
    lineHeight: 96,
    fontWeight: '700',
    fontFamily: 'monospace',
    fontVariant: ['tabular-nums'],
    textShadowColor: clockGlow,
    textShadowRadius: 18,
    textShadowOffset: { width: 0, height: 0 },
  },
  percentSign: {
    fontSize: 56,
  },
  colonOff: {
    opacity: 0.15,
  },
  day: {
    color: clockDigits,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 2,
  },
  countdown: {
    color: clockDigits,
    opacity: 0.85,
    fontSize: 14,
    fontFamily: 'monospace',
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  rowItem: {
    flex: 1,
  },
  regular: {
    fontWeight: '400',
  },
  result: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  resultText: {
    flex: 1,
    fontWeight: '600',
  },
});
