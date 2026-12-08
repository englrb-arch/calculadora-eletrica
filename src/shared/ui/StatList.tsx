import { Children, isValidElement, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { colors, radius, spacing } from './theme/tokens';

export type StatRowProps = {
  label: string;
  value: string;
  caption?: string;
};

/** One figure in a StatList: label (and caption) on the left, value on the right. */
export function StatRow({ label, value, caption }: StatRowProps) {
  return (
    <View
      accessible
      accessibilityLabel={[label, value, caption].filter(Boolean).join(', ')}
      style={styles.row}>
      <View style={styles.labels}>
        <AppText color="textMuted">{label}</AppText>
        {caption !== undefined && (
          <AppText variant="caption" color="textMuted" style={styles.caption}>
            {caption}
          </AppText>
        )}
      </View>
      <AppText variant="subtitle" style={styles.value}>
        {value}
      </AppText>
    </View>
  );
}

/** Figures stacked in one card, split by hairlines; empty slots (false, null) are skipped. */
export function StatList({ children }: { children: ReactNode }) {
  const rows = Children.toArray(children).filter(isValidElement);
  if (rows.length === 0) return null;
  return (
    <View style={styles.list}>
      {rows.map((row, index) => (
        <View key={row.key ?? index} style={index > 0 && styles.divided}>
          {row}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  divided: {
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
  },
  labels: {
    flex: 1,
    gap: 2,
  },
  caption: {
    fontWeight: '400',
  },
  value: {
    flexShrink: 0,
    maxWidth: '55%',
    textAlign: 'right',
  },
});
