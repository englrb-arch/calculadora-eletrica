import { StyleSheet } from 'react-native';

import { AppText, colors, Ring } from '@/shared/ui';

import type { Level } from '../domain/xp';

/** The level number inside a ring that fills towards the next level. */
export function LevelBadge({ level, size = 64 }: { level: Level; size?: number }) {
  return (
    <Ring progress={level.progress} color={colors.primary} size={size} strokeWidth={size / 8}>
      <AppText style={[styles.number, { fontSize: size * 0.38 }]}>{level.number}</AppText>
    </Ring>
  );
}

const styles = StyleSheet.create({
  number: {
    fontWeight: '900',
  },
});
