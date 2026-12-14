import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { formatDate, formatNumber } from '@/shared/lib/format';
import { AppText, colors, minTouchSize, spacing } from '@/shared/ui';

import type { ReminderKind, ReminderState, ReminderStatus } from '../domain/reminder';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

const kindIcons: Record<ReminderKind, IconName> = {
  service: 'wrench-outline',
  tires: 'tire',
  ipva: 'file-document-outline',
  insurance: 'shield-car',
  licensing: 'card-account-details-outline',
  other: 'bell-outline',
};

const statusColors: Record<ReminderStatus, { icon: string; background: string }> = {
  overdue: { icon: colors.warning, background: colors.warningSoft },
  soon: { icon: colors.primary, background: colors.primarySoft },
  ok: { icon: colors.success, background: colors.successSoft },
};

export type ReminderRowProps = {
  state: ReminderState;
  onPress?: () => void;
  onDone?: () => void;
  doneLoading?: boolean;
};

/** One reminder: what, when, and a "done" action. Status is said in words, not only color. */
export function ReminderRow({ state, onPress, onDone, doneLoading }: ReminderRowProps) {
  const { t } = useTranslation();
  const { reminder, status } = state;
  const title = reminderTitle(t, reminder.kind, reminder.title);
  const due = dueText(t, state);
  const statusLabel = t(`reminders.status.${status}`);

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityLabel={[title, statusLabel, due].join(', ')}
        onPress={onPress}
        disabled={!onPress}
        style={({ pressed }) => [styles.main, pressed && styles.pressed]}>
        <View style={[styles.icon, { backgroundColor: statusColors[status].background }]}>
          <MaterialCommunityIcons
            name={kindIcons[reminder.kind]}
            size={20}
            color={statusColors[status].icon}
          />
        </View>
        <View style={styles.texts}>
          <AppText style={styles.title}>{title}</AppText>
          <AppText
            variant="caption"
            color={status === 'overdue' ? 'warning' : status === 'soon' ? 'primary' : 'textMuted'}>
            {`${statusLabel} · ${due}`}
          </AppText>
        </View>
      </Pressable>
      {onDone && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('reminders.markDone', { title })}
          accessibilityState={{ busy: doneLoading }}
          disabled={doneLoading}
          onPress={onDone}
          style={({ pressed }) => [styles.done, pressed && styles.pressed]}>
          <MaterialCommunityIcons name="check" size={18} color={colors.primary} />
          <AppText variant="caption" color="primary">
            {t('reminders.done')}
          </AppText>
        </Pressable>
      )}
    </View>
  );
}

type Translate = TFunction;

export function reminderTitle(t: Translate, kind: ReminderKind, title?: string): string {
  return title || t(`reminders.kinds.${kind}`);
}

function dueText(t: Translate, { reminder, daysLeft, kmLeft }: ReminderState): string {
  const parts: string[] = [];
  if (daysLeft !== null && reminder.dueDate) {
    const date = formatDate(reminder.dueDate);
    if (daysLeft < 0) parts.push(t('reminders.daysLate', { count: -daysLeft, date }));
    else if (daysLeft === 0) parts.push(t('reminders.dueToday', { date }));
    else parts.push(t('reminders.daysLeft', { count: daysLeft, date }));
  }
  if (kmLeft !== null) {
    parts.push(
      kmLeft <= 0
        ? t('reminders.kmLate', { km: formatNumber(-kmLeft) })
        : t('reminders.kmLeft', { km: formatNumber(kmLeft) }),
    );
  }
  return parts.join(' · ');
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  main: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: minTouchSize,
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontWeight: '600',
  },
  done: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    minHeight: minTouchSize,
    paddingHorizontal: spacing.sm,
  },
  pressed: {
    opacity: 0.6,
  },
});
