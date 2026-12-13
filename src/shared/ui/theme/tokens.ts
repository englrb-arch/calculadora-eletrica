import { Appearance, type TextStyle } from 'react-native';

// iOS-like themes (grouped background, cards on top). Text colors keep a contrast ratio of at
// least 4.5:1 against `background` and `surface`; chart series are validated for each surface.
const lightColors = {
  background: '#f2f2f7',
  surface: '#ffffff',
  /** The selected segment of a segmented control. */
  raised: '#ffffff',
  /** Input outlines and separators that must stay visible. */
  border: '#d8d8de',
  /** Hairline between rows inside a card. */
  divider: '#ececf0',
  /** Empty part of bars, rings and segmented controls. */
  track: '#e6e6eb',
  text: '#1c1c1e',
  textMuted: '#636366',
  primary: '#0062d1',
  /** Text and icons drawn on top of `primary` (and other solid accents). */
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
};

export type ColorToken = keyof typeof lightColors;

const darkColors: Record<ColorToken, string> = {
  background: '#000000',
  surface: '#1c1c1e',
  raised: '#636366',
  border: '#48484a',
  divider: '#2c2c2e',
  track: '#2c2c2e',
  text: '#f2f2f7',
  textMuted: '#aeaeb2',
  primary: '#4c9bff',
  onPrimary: '#001a33',
  primarySoft: '#16283f',
  accent: '#3cc6d9',
  accentSoft: '#10323a',
  success: '#4cd36b',
  successSoft: '#16301f',
  warning: '#ffb340',
  warningSoft: '#3a2a12',
  danger: '#ff6961',
  series1: '#338ced',
  series2: '#e76624',
  series3: '#00a888',
};

/**
 * Follows the phone's light or dark mode when the app opens. Styles are created once, so a change
 * of mode applies the next time the app is opened.
 */
export const colorScheme: 'light' | 'dark' =
  Appearance.getColorScheme() === 'dark' ? 'dark' : 'light';

export const colors: Record<ColorToken, string> = colorScheme === 'dark' ? darkColors : lightColors;

/**
 * Backgrounds of the monthly recap stories, the same in light and dark mode: each keeps white text
 * above 4.5:1.
 */
export const storyBackgrounds = ['#0b4fa8', '#146c2e', '#0b5d73', '#8a4500', '#4b2a9a'] as const;
export const storyText = '#ffffff';

/** The charge timer's digital clock: green LED digits on a dark panel, in both themes. */
export const clockPanel = '#0b1410';
export const clockDigits = '#4dff9a';
export const clockGlow = 'rgba(77,255,154,0.55)';
export const storyTrack = 'rgba(255,255,255,0.35)';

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

export type TypographyVariant = keyof typeof typography;
