import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import {
  launchCameraAsync,
  launchImageLibraryAsync,
  requestCameraPermissionsAsync,
  type ImagePickerResult,
} from 'expo-image-picker';
import { Platform } from 'react-native';

import type { PhotoData } from './types';

/** Long side of the uploaded photo: enough to read a screen, small enough to send quickly. */
export const maxPhotoSide = 1568;

/**
 * Lets the user take (mobile app) or choose (web, where the browser offers the camera too) a
 * photo, then shrinks it to a JPEG for upload. Resolves null when the user cancels.
 */
export async function pickPhoto(): Promise<PhotoData | null> {
  let result: ImagePickerResult;
  if (Platform.OS === 'web') {
    result = await launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
  } else {
    const permission = await requestCameraPermissionsAsync();
    result = permission.granted
      ? await launchCameraAsync({ mediaTypes: ['images'], quality: 1 })
      : await launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
  }
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;

  const scale = Math.min(1, maxPhotoSide / Math.max(asset.width, asset.height));
  const context = ImageManipulator.manipulate(asset.uri);
  if (scale < 1) {
    context.resize({
      width: Math.round(asset.width * scale),
      height: Math.round(asset.height * scale),
    });
  }
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true });
  if (!saved.base64) return null;

  // Web returns a data URI; the API wants the bare base64.
  return { base64: saved.base64.replace(/^data:[^,]*,/, ''), mediaType: 'image/jpeg' };
}
