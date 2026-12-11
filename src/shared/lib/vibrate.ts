/** A short vibration where the device supports it (Android browsers); silent elsewhere. */
export function vibrate(pattern: number | number[] = 30): void {
  try {
    globalThis.navigator?.vibrate?.(pattern);
  } catch {
    // Some browsers throw when vibration isn't allowed; it's only a nicety.
  }
}
