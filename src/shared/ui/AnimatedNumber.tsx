import { AppText, type AppTextProps } from './AppText';
import { useTween } from './motion';

/** Counts up to `value` for a moment of reward; screen readers get the final value. */
export function AnimatedNumber({
  value,
  format = (number: number) => String(Math.round(number)),
  duration = 900,
  children,
  ...props
}: AppTextProps & {
  value: number;
  format?: (value: number) => string;
  duration?: number;
}) {
  const shown = useTween(value, duration);
  return (
    <AppText accessibilityLabel={format(value)} {...props}>
      {format(shown)}
      {children}
    </AppText>
  );
}
