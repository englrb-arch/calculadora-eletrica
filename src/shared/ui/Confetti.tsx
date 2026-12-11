import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';

import { colors } from './theme/tokens';

const pieceColors = [
  colors.series1,
  colors.series2,
  colors.series3,
  colors.warning,
  colors.success,
];

/** A short burst of falling confetti over its parent; skipped when the user reduces motion. */
export function Confetti({ pieces = 28, height = 420 }: { pieces?: number; height?: number }) {
  const [progress] = useState(() => new Animated.Value(0));
  const [reduceMotion, setReduceMotion] = useState(false);
  const shapes = useMemo(
    () =>
      Array.from({ length: pieces }, (_, index) => ({
        left: `${(index * 37) % 100}%` as const,
        delay: (index % 7) / 7,
        drift: ((index % 5) - 2) * 18,
        spin: (index % 2 === 0 ? 1 : -1) * (180 + (index % 4) * 90),
        color: pieceColors[index % pieceColors.length]!,
        size: 6 + (index % 3) * 3,
      })),
    [pieces],
  );

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    Animated.timing(progress, {
      toValue: 1,
      duration: 1800,
      easing: Easing.out(Easing.quad),
      useNativeDriver: false,
    }).start();
  }, [progress]);

  if (reduceMotion) return null;
  return (
    <View pointerEvents="none" style={styles.layer} importantForAccessibility="no-hide-descendants">
      {shapes.map((shape, index) => {
        const local = progress.interpolate({
          inputRange: [0, shape.delay * 0.4, 1],
          outputRange: [0, 0, 1],
        });
        return (
          <Animated.View
            key={index}
            style={[
              styles.piece,
              {
                left: shape.left,
                width: shape.size,
                height: shape.size * 1.6,
                backgroundColor: shape.color,
                opacity: local.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
                transform: [
                  {
                    translateY: local.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-20, height],
                    }),
                  },
                  {
                    translateX: local.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, shape.drift],
                    }),
                  },
                  {
                    rotate: local.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0deg', `${shape.spin}deg`],
                    }),
                  },
                ],
              },
            ]}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  piece: {
    position: 'absolute',
    top: 0,
    borderRadius: 2,
  },
});
