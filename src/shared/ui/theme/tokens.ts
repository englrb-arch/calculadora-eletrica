import type { TextStyle } from 'react-native';

// Light, iOS-like theme (grouped gray background, white cards). Text colors keep a contrast
// ratio of at least 4.5:1 against `background` and `surface`.
export const colors = {
  background: '#f2f2f7',
  surface: '#ffffff',
  /** Input outlines and separators that must stay visible. */
  border: '#d8d8de',
  /** Hairline between rows inside a card. */
  divider: '#ececf0',
  /** Empty part of bars, rings and segmented controls. */
  track: '#e6e6eb',
  text: '#1c1c1e',
  textMuted: '#636366',
  primary: '#0062d1',
  /** Text and icons drawn on top of `primary`. */
  onPrimary: '#ffffff',
  primarySoft: '#e3eefc',
  accent: '#0e7490',
  accentSoft: '#dff1f5',
  success: '#1a7f37',
  successSoft: '#eaf6ee',
  warning: '#a85400',
  warningSoft: '#fcefe0',
  danger: '#c0262d',
  /** Chart series, in fixed order; told apart by lightness as well as hue on `surface`. */
  series1: '#2563eb',
  series2: '#e76624',
  series3: '#00a888',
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
  md: 12,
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
