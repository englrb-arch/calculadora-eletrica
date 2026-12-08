import type { TextStyle } from 'react-native';

// Light theme. Text colors keep a contrast ratio of at least 4.5:1 against `background` and `surface`.
export const colors = {
  background: '#f3f5f8',
  surface: '#ffffff',
  border: '#e2e8f0',
  /** Hairline between rows inside a card. */
  divider: '#eef2f6',
  text: '#0f172a',
  textMuted: '#475569',
  primary: '#1d4ed8',
  /** Text and icons drawn on top of `primary`. */
  onPrimary: '#ffffff',
  accent: '#0e7490',
  success: '#047857',
  warning: '#b45309',
  danger: '#b91c1c',
  /** Chart series, in fixed order; told apart by lightness as well as hue on `surface`. */
  series1: '#2563eb',
  series2: '#e76624',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 14,
  lg: 16,
  pill: 999,
} as const;

export const typography = {
  title: { fontSize: 22, fontWeight: '800' },
  /** The one headline number of a screen. */
  display: { fontSize: 44, lineHeight: 50, fontWeight: '800', letterSpacing: -1 },
  subtitle: { fontSize: 17, fontWeight: '700' },
  body: { fontSize: 16, fontWeight: '400' },
  caption: { fontSize: 13, fontWeight: '600' },
} as const satisfies Record<string, TextStyle>;

export const minTouchSize = 44;

export type ColorToken = keyof typeof colors;
export type TypographyVariant = keyof typeof typography;
