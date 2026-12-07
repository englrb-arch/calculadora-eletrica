import { createHttpPanelReader, PanelReaderError } from './panelReader';

const photo = { base64: 'aGVsbG8=', mediaType: 'image/jpeg' as const };
const reading = {
  isTripScreen: true,
  distanceKm: 199,
  consumptionKwhPer100Km: 13.5,
  averageSpeedKmh: 56,
  acPercent: 1,
};

function respondWith(status: number, body: unknown) {
  return jest.fn().mockResolvedValue(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
}

async function errorCodeOf(promise: Promise<unknown>) {
  const error = await promise.catch((caught: unknown) => caught);
  return error instanceof PanelReaderError ? error.code : error;
}

describe('createHttpPanelReader', () => {
  it('posts the photo with the access code and returns the reading', async () => {
    const fetchFn = respondWith(200, reading);
    const reader = createHttpPanelReader('https://foto.example.workers.dev/', fetchFn);

    expect(await reader.read(photo, 'segredo')).toEqual(reading);
    expect(fetchFn).toHaveBeenCalledWith('https://foto.example.workers.dev/read', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Access-Code': 'segredo' },
      body: JSON.stringify({ image: 'aGVsbG8=', mediaType: 'image/jpeg' }),
    });
  });

  it.each([
    [401, 'invalid_access_code'],
    [413, 'image_too_large'],
    [422, 'unreadable'],
    [502, 'failed'],
  ])('maps HTTP %p to %p', async (status, code) => {
    const reader = createHttpPanelReader('https://x', respondWith(status, { error: 'x' }));
    expect(await errorCodeOf(reader.read(photo, 'segredo'))).toBe(code);
  });

  it('says when the photo is not the trip screen', async () => {
    const reader = createHttpPanelReader(
      'https://x',
      respondWith(200, { ...reading, isTripScreen: false }),
    );
    expect(await errorCodeOf(reader.read(photo, 'segredo'))).toBe('not_trip_screen');
  });

  it('reports network failures and unexpected answers', async () => {
    const offline = createHttpPanelReader(
      'https://x',
      jest.fn().mockRejectedValue(new TypeError()),
    );
    expect(await errorCodeOf(offline.read(photo, 'segredo'))).toBe('network');

    const odd = createHttpPanelReader('https://x', respondWith(200, { hello: 'world' }));
    expect(await errorCodeOf(odd.read(photo, 'segredo'))).toBe('failed');
  });
});
