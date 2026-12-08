import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import type { ChoiceOption } from './ChoiceChips';
import { colors, minTouchSize, spacing } from './theme/tokens';

export type SegmentedControlProps<T extends string> = {
  /** Read by screen readers; not shown. */
  label: string;
  options: readonly ChoiceOption<T>[];
  value: T;
  onChange: (value: T) => void;
};

/** iOS-style segmented control: one choice among a few, all visible at once. */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.track}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ checked: selected }}
            onPress={() => onChange(option.value)}
            style={[styles.segment, selected && styles.selected]}>
            <AppText
              variant="caption"
              color={selected ? 'text' : 'textMuted'}
              numberOfLines={1}
              style={selected && styles.selectedText}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    minHeight: minTouchSize,
    padding: 3,
    gap: 2,
    borderRadius: 11,
    backgroundColor: colors.track,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
    borderRadius: 8,
  },
  selected: {
    backgroundColor: colors.surface,
    shadowColor: '#000000',
    shadowOpacity: 0.12,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  selectedText: {
    fontWeight: '700',
  },
});
