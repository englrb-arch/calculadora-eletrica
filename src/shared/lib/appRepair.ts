import AsyncStorage from '@react-native-async-storage/async-storage';

/** iOS/Android: no offline web cache to clear. */
export async function clearOfflineCopy(): Promise<void> {}

/** Whether this device can reload the app by itself (the web can). */
export const canReloadApp = false;

export function reloadApp(): void {}

/** Deletes every record stored by the app on this device. */
export async function eraseAllData(): Promise<void> {
  await AsyncStorage.clear();
}

/** Repairs once per session before showing an error; returns true if a repair reload started. */
export async function autoRepairOnce(): Promise<boolean> {
  return false;
}
