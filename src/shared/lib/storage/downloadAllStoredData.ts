import AsyncStorage from '@react-native-async-storage/async-storage';

import { saveTextFile } from '../fileExport/saveTextFile';

/**
 * Emergency export: every key the app stored on this device, as raw text, so nothing is lost
 * even when a screen can't read the data. Unlike a backup, it needs no screen to work.
 */
export async function downloadAllStoredData(now: Date = new Date()): Promise<void> {
  const keys = [...(await AsyncStorage.getAllKeys())].sort();
  const pairs = await AsyncStorage.multiGet(keys);
  const entries = Object.fromEntries(pairs.map(([key, value]) => [key, value]));
  await saveTextFile({
    fileName: `calculadora-eletrica-dados-${now.toISOString().slice(0, 10)}.json`,
    content: JSON.stringify({ exportedAt: now.toISOString(), entries }, null, 2),
    mimeType: 'application/json',
  });
}
