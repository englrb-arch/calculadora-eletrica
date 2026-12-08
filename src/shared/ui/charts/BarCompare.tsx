import { StyleSheet, View } from 'react-native';

import { AppText } from '../AppText';
import { colors, spacing } from '../theme/tokens';

export type BarCompareRow = {
  key: string;
  label: string;
  /** The value as shown, e.g. "R$ 0,13/km". */
  valueLabel: string;
  value: number;
  color: string;
  detail?: string;
  accessibilityLabel?: string;
};

const barHeight = 10;

/** Horizontal bars on a shared scale, each with its name and value written beside it. */
export function BarCompare({ rows }: { rows: readonly BarCompareRow[] }) {
  const max = Math.max(...rows.map((row) => row.value), 0);

  return (
    <View style={styles.list}>
      {rows.map((row) => (
        <View
          key={row.key}
          accessible
          accessibilityLabel={
            row.accessibilityLabel ??
            [row.label, row.valueLabel, row.detail].filter(Boolean).join(', ')
          }
          style={styles.row}>
          <View style={styles.text}>
            <AppText variant="caption" color="textMuted" style={styles.label}>
              {row.label}
            </AppText>
            <AppText variant="caption" style={styles.value}>
              {row.valueLabel}
            </AppText>
          </View>
          <View style={styles.track}>
            {max > 0 && row.value > 0 && (
              <View
                style={[
                  styles.fill,
                  // Keep a sliver visible for tiny values.
                  { width: `${Math.max(3, (row.value / max) * 100)}%`, backgroundColor: row.color },
                ]}
              />
            )}
          </View>
          {row.detail !== undefined && (
            <AppText variant="caption" color="textMuted" style={styles.detail}>
              {row.detail}
            </AppText>
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.md,
  },
  row: {
    gap: 6,
  },
  text: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
  },
  label: {
    flex: 1,
  },
  value: {
    fontSize: 15,
    fontWeight: '700',
  },
  track: {
    height: barHeight,
    borderRadius: barHeight / 2,
    backgroundColor: colors.track,
    overflow: 'hidden',
  },
  fill: {
    height: barHeight,
    borderRadius: barHeight / 2,
  },
  detail: {
    fontWeight: '400',
  },
});
