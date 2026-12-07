import { getDocumentAsync } from 'expo-document-picker';

/** Web: opens the browser's file chooser and reads the file as text. Null if cancelled. */
export async function pickTextFile(mimeTypes: string[]): Promise<string | null> {
  const result = await getDocumentAsync({ type: mimeTypes });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;
  return asset.file ? asset.file.text() : (await fetch(asset.uri)).text();
}
