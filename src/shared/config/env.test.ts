import { parseEnv } from './env';

describe('parseEnv', () => {
  it('defaults the app environment to development', () => {
    expect(parseEnv({})).toEqual({
      EXPO_PUBLIC_APP_ENV: 'development',
      EXPO_PUBLIC_PHOTO_READER_URL: undefined,
    });
  });

  it('accepts a known app environment', () => {
    expect(parseEnv({ EXPO_PUBLIC_APP_ENV: 'production' }).EXPO_PUBLIC_APP_ENV).toBe('production');
  });

  it('accepts the photo reader address and rejects a malformed one', () => {
    expect(
      parseEnv({ EXPO_PUBLIC_PHOTO_READER_URL: 'https://foto.example.workers.dev' })
        .EXPO_PUBLIC_PHOTO_READER_URL,
    ).toBe('https://foto.example.workers.dev');
    expect(() => parseEnv({ EXPO_PUBLIC_PHOTO_READER_URL: 'foto' })).toThrow(
      /EXPO_PUBLIC_PHOTO_READER_URL/,
    );
  });

  it('fails fast with a readable message for an unknown app environment', () => {
    expect(() => parseEnv({ EXPO_PUBLIC_APP_ENV: 'prod' })).toThrow(/EXPO_PUBLIC_APP_ENV/);
  });
});
