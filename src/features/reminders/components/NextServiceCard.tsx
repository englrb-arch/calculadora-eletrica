import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState, type ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { useRecharges } from '@/features/recharges';
import { formatDate, formatNumber } from '@/shared/lib/format';
import { todayIsoDate } from '@/shared/lib/forms/dateInput';
import { AppText, Card, colors, minTouchSize, spacing } from '@/shared/ui';

import type { ReminderState, ReminderStatus } from '../domain/reminder';
import { kmPerDay, serviceCountdown } from '../domain/serviceCountdown';
import { QuickServiceForm } from './QuickServiceForm';
import { reminderTitle } from './ReminderRow';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

const statusColor: Record<ReminderStatus, string> = {
  overdue: colors.warning,
  soon: colors.primary,
  ok: colors.success,
};

export type NextServiceCardProps = {
  /** The most urgent service reminder, or null when none is registered. */
  state: ReminderState | null;
  onOpen: () => void;
  onAdd: () => void;
};

/** Always-visible countdown to the next service, by time and by km, whichever comes first. */
export function NextServiceCard({ state, onOpen, onAdd }: NextServiceCardProps) {
  const { t } = useTranslation();
  const recharges = useRecharges();
  const [updating, setUpdating] = useState(false);

  if (!state) {
    return (
      <Card>
        <View style={styles.header}>
          <View style={[styles.icon, { backgroundColor: colors.primary }]}>
            <MaterialCommunityIcons name="wrench" size={18} color={colors.onPrimary} />
          </View>
          <AppText variant="subtitle" accessibilityRole="header" style={styles.title}>
            {t('reminders.quick.newTitle')}
          </AppText>
        </View>
        <AppText variant="caption" color="textMuted" style={styles.regular}>
          {t('reminders.quick.newIntro')}
        </AppText>
        <QuickServiceForm />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('reminders.quick.moreOptions')}
          onPress={onAdd}
          style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
          <AppText variant="caption" color="primary">
            {t('reminders.quick.moreOptions')}
          </AppText>
        </Pressable>
      </Card>
    );
  }

  const countdown = serviceCountdown(state, kmPerDay(recharges.data ?? [], todayIsoDate()));
  const color = statusColor[state.status];
  const { reminder } = state;

  return (
    <Card>
      <View style={styles.header}>
        <View style={[styles.icon, { backgroundColor: color }]}>
          <MaterialCommunityIcons name="wrench" size={18} color={colors.onPrimary} />
        </View>
        <AppText variant="subtitle" accessibilityRole="header" style={styles.title}>
          {t('reminders.service.title', {
            name: reminderTitle(t, reminder.kind, reminder.title),
          })}
        </AppText>
        <AppText variant="caption" style={{ color }}>
          {t(`reminders.status.${state.status}`)}
        </AppText>
      </View>
      {countdown.time && reminder.dueDate && (
        <Limit
          icon="calendar-clock"
          label={t('reminders.service.byTime')}
          value={
            countdown.time.daysLeft < 0
              ? t('reminders.daysLate', {
                  count: -countdown.time.daysLeft,
                  date: formatDate(reminder.dueDate),
                })
              : t('reminders.service.daysLeft', { count: countdown.time.daysLeft })
          }
          detail={formatDate(reminder.dueDate)}
          used={countdown.time.used}
          color={color}
          first={countdown.first === 'time' && countdown.km !== null}
        />
      )}
      {countdown.km && reminder.dueKm !== undefined && (
        <Limit
          icon="speedometer"
          label={t('reminders.service.byKm')}
          value={
            countdown.km.kmLeft <= 0
              ? t('reminders.kmLate', { km: formatNumber(-countdown.km.kmLeft) })
              : t('reminders.service.kmLeft', { km: formatNumber(countdown.km.kmLeft) })
          }
          detail={[
            t('reminders.service.atKm', { km: formatNumber(reminder.dueKm) }),
            countdown.km.daysLeft !== null &&
              countdown.km.kmLeft > 0 &&
              t('reminders.service.pace', { count: countdown.km.daysLeft }),
          ]
            .filter(Boolean)
            .join(' · ')}
          used={countdown.km.used}
          color={color}
          first={countdown.first === 'km' && countdown.time !== null}
        />
      )}
      {updating ? (
        <QuickServiceForm reminder={reminder} onSaved={() => setUpdating(false)} />
      ) : (
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('reminders.quick.update')}
            onPress={() => setUpdating(true)}
            style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
            <MaterialCommunityIcons name="pencil-outline" size={16} color={colors.primary} />
            <AppText variant="caption" color="primary">
              {t('reminders.quick.update')}
            </AppText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('reminders.seeAll')}
            onPress={onOpen}
            style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
            <AppText variant="caption" color="primary">
              {t('reminders.seeAll')}
            </AppText>
          </Pressable>
        </View>
      )}
    </Card>
  );
}

function Limit({
  icon,
  label,
  value,
  detail,
  used,
  color,
  first,
}: {
  icon: IconName;
  label: string;
  value: string;
  detail: string;
  used: number | null;
  color: string;
  first: boolean;
}) {
  const { t } = useTranslation();
  return (
    <View
      accessible
      accessibilityLabel={[label, value, detail, first && t('reminders.service.first')]
        .filter(Boolean)
        .join(', ')}
      style={styles.limit}>
      <View style={styles.limitHeader}>
        <MaterialCommunityIcons name={icon} size={18} color={colors.textMuted} />
        <AppText variant="caption" color="textMuted" style={styles.limitLabel}>
          {label}
        </AppText>
        {first && (
          <View style={[styles.badge, { borderColor: color }]}>
            <AppText variant="caption" style={{ color }}>
              {t('reminders.service.first')}
            </AppText>
          </View>
        )}
      </View>
      <AppText style={styles.value}>{value}</AppText>
      {used !== null && (
        <View style={styles.track}>
          <View
            style={[styles.fill, { width: `${Math.max(2, used * 100)}%`, backgroundColor: color }]}
          />
        </View>
      )}
      <AppText variant="caption" color="textMuted" style={styles.regular}>
        {detail}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  icon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
  },
  limit: {
    gap: 4,
  },
  limitHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  limitLabel: {
    flex: 1,
  },
  badge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: spacing.sm,
    paddingVertical: 1,
  },
  value: {
    fontSize: 20,
    fontWeight: '800',
  },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.track,
    overflow: 'hidden',
  },
  fill: {
    height: 8,
    borderRadius: 4,
  },
  regular: {
    fontWeight: '400',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: minTouchSize,
  },
  pressed: {
    opacity: 0.7,
  },
});
