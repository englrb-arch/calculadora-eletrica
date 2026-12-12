import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../AppText';
import { useTween } from '../motion';
import { colors, spacing } from '../theme/tokens';

export type ColumnSegment = { value: number; color: string };

export type Column = {
  key: string;
  /** Under the column, e.g. "nov". */
  label: string;
  /** Above the column, e.g. "R$ 89". */
  valueLabel: string;
  /** Bottom to top. */
  segments: readonly ColumnSegment[];
  accessibilityLabel: string;
  /** Draws the label in bold, e.g. for the current month. */
  highlight?: boolean;
};

export type ColumnChartProps = {
  columns: readonly Column[];
  /** Height of the tallest column, in px. */
  height?: number;
};

const segmentGap = 2;
const endRadius = 4;

/** Vertical columns (optionally stacked) on a shared baseline, each labelled with its value. */
export function ColumnChart({ columns, height = 120 }: ColumnChartProps) {
  const max = Math.max(
    ...columns.map((column) => column.segments.reduce((sum, segment) => sum + segment.value, 0)),
    0,
  );

  return (
    <View style={styles.chart}>
      {columns.map((column) => {
        const visible = column.segments.filter((segment) => segment.value > 0);
        return (
          <View
            key={column.key}
            accessible
            accessibilityLabel={column.accessibilityLabel}
            style={styles.column}>
            <AppText
              variant="caption"
              color={column.highlight ? 'text' : 'textMuted'}
              numberOfLines={1}
              style={styles.valueLabel}>
              {column.valueLabel}
            </AppText>
            <View style={[styles.plot, { height }]}>
              <Rising>
                {[...visible].reverse().map((segment, index) => (
                  <View
                    key={index}
                    style={[
                      styles.segment,
                      {
                        height: max > 0 ? Math.max(2, (segment.value / max) * height) : 0,
                        backgroundColor: segment.color,
                      },
                      index === 0 && styles.top,
                    ]}
                  />
                ))}
              </Rising>
            </View>
            <AppText
              variant="caption"
              color={column.highlight ? 'text' : 'textMuted'}
              style={column.highlight ? styles.highlight : styles.axisLabel}>
              {column.label}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

/** Grows the column up from the baseline when it appears. */
function Rising({ children }: { children: ReactNode }) {
  const grow = useTween(1, 700);
  return <View style={[styles.rising, { transform: [{ scaleY: grow }] }]}>{children}</View>;
}

const styles = StyleSheet.create({
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  column: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
  },
  valueLabel: {
    fontSize: 11,
  },
  plot: {
    alignSelf: 'stretch',
    justifyContent: 'flex-end',
    gap: segmentGap,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rising: {
    gap: 2,
    justifyContent: 'flex-end',
    transformOrigin: 'bottom',
  },
  segment: {
    alignSelf: 'stretch',
  },
  // Rounded only at the end of the data, square at the baseline.
  top: {
    borderTopLeftRadius: endRadius,
    borderTopRightRadius: endRadius,
  },
  axisLabel: {
    fontWeight: '400',
  },
  highlight: {
    fontWeight: '700',
  },
});
