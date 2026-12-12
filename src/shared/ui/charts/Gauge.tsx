import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTween } from '../motion';
import { colors } from '../theme/tokens';

export type GaugeProps = {
  /** 0 to 1. */
  value: number;
  color: string;
  width?: number;
  strokeWidth?: number;
  /** Centered in the half circle. */
  children?: ReactNode;
};

function arc(cx: number, cy: number, r: number, from: number, to: number): string {
  const point = (angle: number) => [cx + r * Math.cos(angle), cy - r * Math.sin(angle)] as const;
  const [x1, y1] = point(from);
  const [x2, y2] = point(to);
  const large = Math.abs(from - to) > Math.PI ? 1 : 0;
  return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`;
}

/** A half-circle meter, like a speedometer, filling left to right. Decorative: say it in text. */
export function Gauge({ value, color, width = 200, strokeWidth = 16, children }: GaugeProps) {
  const clamped = useTween(Math.min(1, Math.max(0, value)), 1000);
  const r = (width - strokeWidth) / 2;
  const cx = width / 2;
  const cy = r + strokeWidth / 2;
  const height = cy + strokeWidth / 2;
  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height} accessibilityElementsHidden importantForAccessibility="no">
        <Path
          d={arc(cx, cy, r, Math.PI, 0)}
          stroke={colors.track}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          fill="none"
        />
        {clamped > 0.005 && (
          <Path
            d={arc(cx, cy, r, Math.PI, Math.PI - clamped * Math.PI)}
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            fill="none"
          />
        )}
      </Svg>
      <View style={styles.center}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
  },
});
