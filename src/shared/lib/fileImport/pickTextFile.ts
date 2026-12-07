import { getDocumentAsync } from 'expo-document-picker';
import { File } from 'expo-file-system';

/** iOS/Android: lets the user choose a file (Files, Drive...) and reads it as text. Null if cancelled. */
export async function pickTextFile(mimeTypes: string[]): Promise<string | null> {
  const result = await getDocumentAsync({ type: mimeTypes, copyToCacheDirectory: true });
  const asset = result.canceled ? undefined : result.assets[0];
  return asset ? new File(asset.uri).text() : null;
}
