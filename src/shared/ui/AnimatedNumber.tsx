import { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';

import { AppText, type AppTextProps } from './AppText';

/** Counts up from `from` to `value` once, for a moment of reward; reads as the final value. */
export function AnimatedNumber({
  value,
  from = 0,
  format = (number: number) => String(Math.round(number)),
  duration = 900,
  ...props
}: Omit<AppTextProps, 'children'> & {
  value: number;
  from?: number;
  format?: (value: number) => string;
  duration?: number;
}) {
  const [animated] = useState(() => new Animated.Value(from));
  const [shown, setShown] = useState(from);

  useEffect(() => {
    const id = animated.addListener(({ value: current }) => setShown(current));
    Animated.timing(animated, {
      toValue: value,
      duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
    return () => animated.removeListener(id);
  }, [animated, value, duration]);

  return (
    <AppText accessibilityLabel={format(value)} {...props}>
      {format(shown)}
    </AppText>
  );
}
