import { supportedMediaTypes, type ExtractPanelReading, type SupportedMediaType } from './types.ts';

/** Base64 of a ~4 MB image; the app sends photos resized to well under this. */
export const maxImageBase64Length = 5_500_000;

export type HandlerDeps = {
  extract: ExtractPanelReading;
  /** Shared secret the app sends, so strangers can't spend the API credits. */
  accessCode: string;
  /** Origins allowed to call from a browser. */
  allowedOrigins: readonly string[];
};

/** Compares in constant time, so response timing doesn't reveal the access code. */
function safeEqual(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

function isSupportedMediaType(value: unknown): value is SupportedMediaType {
  return typeof value === 'string' && (supportedMediaTypes as readonly string[]).includes(value);
}

/** Handles POST /read: a JSON body { image, mediaType } with the photo in base64. */
export function createHandler({ extract, accessCode, allowedOrigins }: HandlerDeps) {
  return async function handle(request: Request): Promise<Response> {
    const origin = request.headers.get('Origin');
    const cors: Record<string, string> =
      origin && allowedOrigins.includes(origin)
        ? {
            'Access-Control-Allow-Origin': origin,
            'Access-Control-Allow-Methods': 'POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, X-Access-Code',
            'Access-Control-Max-Age': '86400',
            Vary: 'Origin',
          }
        : {};
    const json = (status: number, body: unknown) =>
      new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json', ...cors },
      });

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (new URL(request.url).pathname !== '/read') return json(404, { error: 'not_found' });
    if (request.method !== 'POST') return json(405, { error: 'method_not_allowed' });
    if (!accessCode || !safeEqual(request.headers.get('X-Access-Code') ?? '', accessCode)) {
      return json(401, { error: 'invalid_access_code' });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return json(400, { error: 'invalid_body' });
    }
    const { image, mediaType } = (body ?? {}) as { image?: unknown; mediaType?: unknown };
    if (typeof image !== 'string' || image.length === 0 || !isSupportedMediaType(mediaType)) {
      return json(400, { error: 'invalid_body' });
    }
    if (image.length > maxImageBase64Length) return json(413, { error: 'image_too_large' });

    try {
      const reading = await extract({ data: image, mediaType });
      if (!reading) return json(422, { error: 'unreadable' });
      return json(200, reading);
    } catch (error) {
      console.error('Panel reading failed', error);
      return json(502, { error: 'reader_failed' });
    }
  };
}
