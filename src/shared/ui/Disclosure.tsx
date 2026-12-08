import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { colors, minTouchSize, spacing } from './theme/tokens';

export type DisclosureProps = {
  label: string;
  /** Label while open; defaults to `label`. */
  openLabel?: string;
  /** "info" is a small "how is it calculated" link; "section" a full-width row. */
  variant?: 'info' | 'section';
  initiallyOpen?: boolean;
  children: ReactNode;
};

/** Hides secondary content until asked, so each screen shows the essentials first. */
export function Disclosure({
  label,
  openLabel,
  variant = 'info',
  initiallyOpen = false,
  children,
}: DisclosureProps) {
  const [open, setOpen] = useState(initiallyOpen);
  const info = variant === 'info';
  const shown = open ? (openLabel ?? label) : label;

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={shown}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((value) => !value)}
        style={({ pressed }) => [
          styles.toggle,
          !info && styles.section,
          pressed && styles.pressed,
        ]}>
        <MaterialCommunityIcons
          name={info ? 'information-outline' : open ? 'chevron-up' : 'chevron-down'}
          size={info ? 16 : 22}
          color={colors.primary}
        />
        <AppText variant={info ? 'caption' : 'subtitle'} color="primary">
          {shown}
        </AppText>
      </Pressable>
      {open && <View style={styles.content}>{children}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: minTouchSize,
    alignSelf: 'flex-start',
  },
  section: {
    alignSelf: 'stretch',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  pressed: {
    opacity: 0.6,
  },
  content: {
    gap: spacing.md,
  },
});
