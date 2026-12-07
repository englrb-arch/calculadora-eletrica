import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createHandler, maxImageBase64Length } from './handler.ts';
import type { PanelReading } from './types.ts';

const reading: PanelReading = {
  isTripScreen: true,
  distanceKm: 199,
  consumptionKwhPer100Km: 13.5,
  averageSpeedKmh: 56,
  acPercent: 1,
};
const origin = 'https://englrb-arch.github.io';

function setup(extract = async () => reading as PanelReading | null) {
  const calls: unknown[] = [];
  const handle = createHandler({
    extract: async (image) => {
      calls.push(image);
      return extract();
    },
    accessCode: 'segredo-123',
    allowedOrigins: [origin],
  });
  return { handle, calls };
}

function post(body: unknown, headers: Record<string, string> = {}) {
  return new Request('https://foto.example.workers.dev/read', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: origin,
      'X-Access-Code': 'segredo-123',
      ...headers,
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('photo reader handler', () => {
  it('returns the figures read from the photo, with CORS for the app', async () => {
    const { handle, calls } = setup();

    const response = await handle(post({ image: 'aGVsbG8=', mediaType: 'image/jpeg' }));

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), reading);
    assert.equal(response.headers.get('Access-Control-Allow-Origin'), origin);
    assert.deepEqual(calls, [{ data: 'aGVsbG8=', mediaType: 'image/jpeg' }]);
  });

  it('answers the browser preflight', async () => {
    const { handle } = setup();

    const response = await handle(
      new Request('https://foto.example.workers.dev/read', {
        method: 'OPTIONS',
        headers: { Origin: origin },
      }),
    );

    assert.equal(response.status, 204);
    assert.match(response.headers.get('Access-Control-Allow-Headers') ?? '', /X-Access-Code/);
  });

  it('refuses a wrong or missing access code without calling Claude', async () => {
    const { handle, calls } = setup();

    assert.equal(
      (await handle(post({ image: 'a', mediaType: 'image/png' }, { 'X-Access-Code': 'errado' })))
        .status,
      401,
    );
    assert.equal(
      (await handle(post({ image: 'a', mediaType: 'image/png' }, { 'X-Access-Code': '' }))).status,
      401,
    );
    assert.equal(calls.length, 0);
  });

  it('does not allow other sites to call it from a browser', async () => {
    const { handle } = setup();

    const response = await handle(
      post({ image: 'a', mediaType: 'image/png' }, { Origin: 'https://outro.site' }),
    );

    assert.equal(response.headers.get('Access-Control-Allow-Origin'), null);
  });

  it('rejects invalid bodies, unsupported formats and oversized images', async () => {
    const { handle, calls } = setup();

    assert.equal((await handle(post('{quebrado'))).status, 400);
    assert.equal((await handle(post({ image: 'a', mediaType: 'image/gif' }))).status, 400);
    assert.equal((await handle(post({ mediaType: 'image/png' }))).status, 400);
    const huge = 'a'.repeat(maxImageBase64Length + 1);
    assert.equal((await handle(post({ image: huge, mediaType: 'image/png' }))).status, 413);
    assert.equal(calls.length, 0);
  });

  it('reports an unreadable photo and reader failures distinctly', async () => {
    assert.equal(
      (await setup(async () => null).handle(post({ image: 'a', mediaType: 'image/png' }))).status,
      422,
    );
    const failing = setup(async () => {
      throw new Error('API down');
    });
    const originalError = console.error;
    console.error = () => undefined;
    try {
      assert.equal(
        (await failing.handle(post({ image: 'a', mediaType: 'image/png' }))).status,
        502,
      );
    } finally {
      console.error = originalError;
    }
  });

  it('only serves POST /read', async () => {
    const { handle } = setup();

    assert.equal(
      (await handle(new Request('https://foto.example.workers.dev/', { method: 'GET' }))).status,
      404,
    );
    assert.equal(
      (await handle(new Request('https://foto.example.workers.dev/read', { method: 'GET' })))
        .status,
      405,
    );
  });
});
