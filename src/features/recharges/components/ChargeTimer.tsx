import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, StyleSheet, View } from 'react-native';

import { chargingLossOf, useVehicle } from '@/features/vehicle';
import { googleCalendarUrl, icsFile } from '@/shared/lib/calendar';
import { saveTextFile } from '@/shared/lib/fileExport/saveTextFile';
import { formatCurrency, formatNumber } from '@/shared/lib/format';
import { parseIntegerInput } from '@/shared/lib/forms/numberInput';
import {
  AppText,
  Button,
  Card,
  clockDigits,
  clockGlow,
  clockPanel,
  colors,
  spacing,
  TextField,
  useReduceMotion,
} from '@/shared/ui';

import { energyFromBatteryPercent } from '../domain/batteryEnergy';
import { calendarDaysBetween, chargeEnd, clockTime, minutesLeft } from '../domain/chargeTimer';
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
  const [target, setTarget] = useState('100');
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

  return (
    <View style={styles.container}>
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

      {end && left > 0 && (
        <Card>
          <AppText variant="subtitle" accessibilityRole="header">
            {t('chargeTimer.remindTitle')}
          </AppText>
          <AppText variant="caption" color="textMuted" style={styles.regular}>
            {t('chargeTimer.remindIntro', { time })}
          </AppText>
          <Button
            label={t('chargeTimer.remindGoogle')}
            onPress={() =>
              void Linking.openURL(googleCalendarUrl(reminder(t, end, percent, target)))
            }
          />
          <Button
            label={t('chargeTimer.remindOther')}
            variant="secondary"
            onPress={() =>
              void saveTextFile({
                fileName: `carga-${clockTime(end).replace(':', 'h')}.ics`,
                mimeType: 'text/calendar',
                content: icsFile(reminder(t, end, percent, target)),
              })
            }
          />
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
        <AppText variant="caption" color="textMuted" style={styles.regular}>
          {t('chargeTimer.hint', { now: clockTime(now) })}
        </AppText>
      </Card>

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

      {onRegister && (
        <Button
          label={t('chargeTimer.register')}
          variant="secondary"
          onPress={() =>
            onRegister({
              startPercent: current ?? undefined,
              endPercent: goal !== null && goal <= 100 ? goal : undefined,
              durationMinutes: total ?? undefined,
            })
          }
        />
      )}
    </View>
  );
}

type Translate = ReturnType<typeof useTranslation>['t'];

function reminder(t: Translate, end: Date, percent: string, target: string) {
  const from = parseIntegerInput(percent);
  const to = parseIntegerInput(target);
  return {
    id: `charge-${end.getTime()}`,
    title: t('chargeTimer.reminderTitle'),
    details:
      from !== null && to !== null
        ? t('chargeTimer.reminderDetailsPercent', { from, to })
        : t('chargeTimer.reminderDetails'),
    start: end,
  };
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
