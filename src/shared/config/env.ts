import { z } from 'zod';

const envSchema = z.object({
  EXPO_PUBLIC_APP_ENV: z.enum(['development', 'staging', 'production']).default('development'),
  /** Address of the photo reader Worker (see /worker). Unset: reading by photo is hidden. */
  EXPO_PUBLIC_PHOTO_READER_URL: z.url().optional(),
});

export type Env = z.infer<typeof envSchema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

// Expo only inlines EXPO_PUBLIC_* variables when they are accessed statically, so list each one here.
export const env = parseEnv({
  EXPO_PUBLIC_APP_ENV: process.env.EXPO_PUBLIC_APP_ENV,
  EXPO_PUBLIC_PHOTO_READER_URL: process.env.EXPO_PUBLIC_PHOTO_READER_URL || undefined,
});
