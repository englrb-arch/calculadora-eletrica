import { createServiceContext } from '@/shared/lib/di/createServiceContext';
import type { PhotoData } from '@/shared/lib/photo/types';

import { panelReadingSchema, type PanelReading } from '../domain/panelReading';

export type PanelReaderErrorCode =
  | 'invalid_access_code'
  | 'unreadable'
  | 'not_trip_screen'
  | 'image_too_large'
  | 'network'
  | 'failed';

export class PanelReaderError extends Error {
  constructor(readonly code: PanelReaderErrorCode) {
    super(`Panel photo reading failed: ${code}`);
    this.name = 'PanelReaderError';
  }
}

/** Reads the car's trip screen from a photo. */
export interface PanelReader {
  /** False when the app was built without a photo reader address. */
  readonly enabled: boolean;
  read(photo: PhotoData, accessCode: string): Promise<PanelReading>;
}

const errorByStatus: Record<number, PanelReaderErrorCode> = {
  401: 'invalid_access_code',
  413: 'image_too_large',
  422: 'unreadable',
};

/** Talks to the photo reader Worker, which holds the Anthropic API key. */
export function createHttpPanelReader(
  baseUrl: string,
  fetchFn: typeof fetch = (...args) => fetch(...args),
): PanelReader {
  return {
    enabled: true,
    async read(photo, accessCode) {
      let response: Response;
      try {
        response = await fetchFn(`${baseUrl.replace(/\/$/, '')}/read`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Access-Code': accessCode },
          body: JSON.stringify({ image: photo.base64, mediaType: photo.mediaType }),
        });
      } catch {
        throw new PanelReaderError('network');
      }
      if (!response.ok) throw new PanelReaderError(errorByStatus[response.status] ?? 'failed');

      const parsed = panelReadingSchema.safeParse(await response.json().catch(() => null));
      if (!parsed.success) throw new PanelReaderError('failed');
      if (!parsed.data.isTripScreen) throw new PanelReaderError('not_trip_screen');
      return parsed.data;
    },
  };
}

export const disabledPanelReader: PanelReader = {
  enabled: false,
  read: () => Promise.reject(new PanelReaderError('failed')),
};

export const [PanelReaderProvider, usePanelReader] =
  createServiceContext<PanelReader>('PanelReader');
