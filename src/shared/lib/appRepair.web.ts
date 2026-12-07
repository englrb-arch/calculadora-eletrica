import AsyncStorage from '@react-native-async-storage/async-storage';

const repairFlag = 'calculadora-eletrica:auto-repair';

/** Removes the offline copy of the app (service worker and its caches); data is kept. */
export async function clearOfflineCopy(): Promise<void> {
  const registrations = (await navigator.serviceWorker?.getRegistrations?.()) ?? [];
  await Promise.all(registrations.map((registration) => registration.unregister()));
  const names = (await globalThis.caches?.keys?.()) ?? [];
  await Promise.all(names.map((name) => caches.delete(name)));
}

export const canReloadApp = true;

export function reloadApp(): void {
  window.location.reload();
}

/** Deletes every record stored by the app on this device. */
export async function eraseAllData(): Promise<void> {
  await AsyncStorage.clear();
}

/**
 * The first error in a session may come from a stale offline copy: drop it and reload, once.
 * Returns true when a reload is under way, so the caller can wait instead of showing the error.
 */
export async function autoRepairOnce(): Promise<boolean> {
  try {
    if (sessionStorage.getItem(repairFlag)) return false;
    sessionStorage.setItem(repairFlag, String(Date.now()));
  } catch {
    return false;
  }
  await clearOfflineCopy();
  reloadApp();
  return true;
}
