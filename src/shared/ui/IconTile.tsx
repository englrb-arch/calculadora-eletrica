import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';

import { AppText } from './AppText';
import { useTween } from './motion';
import { colors, radius, spacing } from './theme/tokens';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];
type Tint = 'primary' | 'success' | 'warning' | 'accent';

const tints: Record<Tint, { icon: string; background: string }> = {
  primary: { icon: colors.primary, background: colors.primarySoft },
  success: { icon: colors.success, background: colors.successSoft },
  warning: { icon: colors.warning, background: colors.warningSoft },
  accent: { icon: colors.accent, background: colors.accentSoft },
};

export type IconTileProps = ViewProps & {
  icon: IconName;
  tint?: Tint;
  label: string;
  value: string;
  unit?: string;
  caption?: string;
  /** The value as a number, to count up to it; `value` stays the text read aloud. */
  count?: { value: number; format: (value: number) => string };
};

/** A key figure with an icon, for scanning a screen at a glance. */
export function IconTile({
  icon,
  tint = 'primary',
  label,
  value,
  unit,
  caption,
  count,
  style,
  ...props
}: IconTileProps) {
  return (
    <View
      accessible
      accessibilityLabel={[label, unit ? `${value} ${unit}` : value, caption]
        .filter(Boolean)
        .join(', ')}
      {...props}
      style={[styles.tile, style]}>
      <View style={styles.header}>
        <View style={[styles.icon, { backgroundColor: tints[tint].background }]}>
          <MaterialCommunityIcons name={icon} size={18} color={tints[tint].icon} />
        </View>
        <AppText variant="caption" color="textMuted" style={styles.label} numberOfLines={1}>
          {label}
        </AppText>
      </View>
      <AppText style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
        {count ? <CountUp {...count} /> : value}
        {unit !== undefined && (
          <AppText color="textMuted" style={styles.unit}>{` ${unit}`}</AppText>
        )}
      </AppText>
      {caption !== undefined && (
        <AppText variant="caption" color="textMuted" style={styles.caption}>
          {caption}
        </AppText>
      )}
    </View>
  );
}

function CountUp({ value, format }: { value: number; format: (value: number) => string }) {
  return <>{format(useTween(value))}</>;
}

const styles = StyleSheet.create({
  tile: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  icon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    flex: 1,
  },
  value: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  unit: {
    fontSize: 14,
    fontWeight: '600',
  },
  caption: {
    fontWeight: '400',
  },
});
