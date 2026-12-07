import Anthropic from '@anthropic-ai/sdk';

import { extractPanelReading } from './extract.ts';
import { createHandler } from './handler.ts';

export interface Env {
  ANTHROPIC_API_KEY: string;
  PHOTO_ACCESS_CODE: string;
  ALLOWED_ORIGINS: string;
}

/** Cloudflare Worker that reads the car's trip screen from a photo, keeping the API key server-side. */
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
    const handle = createHandler({
      extract: (image) => extractPanelReading(client, image),
      accessCode: env.PHOTO_ACCESS_CODE,
      allowedOrigins: env.ALLOWED_ORIGINS.split(',').map((origin) => origin.trim()),
    });
    return handle(request);
  },
};
