import { http, HttpResponse, delay } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { CmfProvider, IndicadoresError, MindicadorProvider } from '../src/index.js';
import { CMF, MINDICADOR } from './fixtures/responses.js';

const server = setupServer();
beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
});
afterEach(() => {
  server.resetHandlers();
});
afterAll(() => {
  server.close();
});

const json = (body: string, status = 200): HttpResponse<string> =>
  new HttpResponse(body, {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });

async function errorOf(promise: Promise<unknown>): Promise<IndicadoresError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof IndicadoresError) return error;
    throw error;
  }
  throw new Error('expected rejection');
}

describe('MindicadorProvider', () => {
  const provider = new MindicadorProvider();

  it('requests /api/{indicador}/{dd-mm-yyyy} and parses the first entry', async () => {
    const seen: string[] = [];
    server.use(
      http.get('https://mindicador.cl/api/:indicador/:fecha', ({ params, request }) => {
        seen.push(new URL(request.url).pathname);
        return json(MINDICADOR[params['indicador'] as keyof typeof MINDICADOR]);
      }),
    );
    expect(await provider.fetch('uf', '2026-11-27')).toEqual({
      indicador: 'uf',
      date: '2026-11-27',
      value: 41419.22,
      source: 'mindicador',
    });
    expect(await provider.fetch('utm', '2026-11-27')).toMatchObject({
      date: '2026-11-01',
      value: 72440,
    });
    expect((await provider.fetch('dolar', '2026-11-27'))?.value).toBe(1037.91);
    expect((await provider.fetch('euro', '2026-11-27'))?.value).toBe(1138.56);
    expect(seen).toEqual([
      '/api/uf/27-11-2026',
      '/api/utm/27-11-2026',
      '/api/dolar/27-11-2026',
      '/api/euro/27-11-2026',
    ]);
  });

  it('returns null for an empty serie', async () => {
    server.use(
      http.get('https://mindicador.cl/api/dolar/29-11-2026', () => json(MINDICADOR.dolarSunday)),
    );
    expect(await provider.fetch('dolar', '2026-11-29')).toBeNull();
  });

  it('maps HTTP errors', async () => {
    server.use(
      http.get('https://mindicador.cl/api/uf/:fecha', () => json(MINDICADOR.unknown, 500)),
    );
    const error = await errorOf(provider.fetch('uf', '2026-11-27'));
    expect(error).toMatchObject({ code: 'HTTP', status: 500, provider: 'mindicador' });
  });

  it.each([
    ['not json', 'oops'],
    ['no serie', '{}'],
    ['serie not array', '{"serie":{}}'],
    ['null entry', '{"serie":[null]}'],
    ['bad fecha', '{"serie":[{"fecha":"ayer","valor":1}]}'],
    ['bad valor', '{"serie":[{"fecha":"2026-11-27T03:00:00.000Z","valor":"1"}]}'],
    ['non-positive', '{"serie":[{"fecha":"2026-11-27T03:00:00.000Z","valor":0}]}'],
  ])('rejects malformed payloads (%s)', async (_label, body) => {
    server.use(http.get('https://mindicador.cl/api/uf/:fecha', () => json(body)));
    expect(await errorOf(provider.fetch('uf', '2026-11-27'))).toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });

  it('maps network failures and timeouts', async () => {
    server.use(http.get('https://mindicador.cl/api/uf/:fecha', () => HttpResponse.error()));
    expect(await errorOf(provider.fetch('uf', '2026-11-27'))).toMatchObject({ code: 'NETWORK' });

    server.use(
      http.get('https://mindicador.cl/api/uf/:fecha', async () => {
        await delay(200);
        return json(MINDICADOR.uf);
      }),
    );
    const fast = new MindicadorProvider({ timeoutMs: 20 });
    expect(await errorOf(fast.fetch('uf', '2026-11-27'))).toMatchObject({ code: 'TIMEOUT' });
  });

  it('accepts a custom baseUrl and fetch', async () => {
    const calls: string[] = [];
    const custom = new MindicadorProvider({
      baseUrl: 'https://proxy.example/api/',
      fetch: (url) => {
        calls.push(url);
        return Promise.resolve({
          ok: true,
          status: 200,
          text: () => Promise.resolve(MINDICADOR.uf),
        });
      },
    });
    expect((await custom.fetch('uf', '2026-11-27'))?.value).toBe(41419.22);
    expect(calls).toEqual(['https://proxy.example/api/uf/27-11-2026']);
  });
});

describe('CmfProvider', () => {
  const base = 'https://api.cmfchile.cl/api-sbifv3/recursos_api';
  const provider = new CmfProvider({ apiKey: 'test-key' });

  it('requires an api key', () => {
    expect(() => new CmfProvider({ apiKey: ' ' })).toThrow(TypeError);
  });

  it('uses the documented resources and XML format', async () => {
    const seen: string[] = [];
    server.use(
      http.get(`${base}/*`, ({ request }) => {
        const url = new URL(request.url);
        seen.push(`${url.pathname}?${url.searchParams.toString()}`);
        const resource = url.pathname.split('/')[3] as keyof typeof CMF;
        return new HttpResponse(CMF[resource], { headers: { 'content-type': 'text/xml' } });
      }),
    );
    expect(await provider.fetch('uf', '2010-01-01')).toEqual({
      indicador: 'uf',
      date: '2010-01-01',
      value: 20939.49,
      source: 'cmf',
    });
    expect(await provider.fetch('utm', '2010-01-20')).toMatchObject({
      date: '2010-01-01',
      value: 36679,
    });
    expect((await provider.fetch('dolar', '2010-01-05'))?.value).toBe(505.7);
    expect((await provider.fetch('euro', '2010-01-05'))?.value).toBe(729.3);
    expect(seen).toEqual([
      '/api-sbifv3/recursos_api/uf/2010/01/dias/01?formato=xml&apikey=test-key',
      '/api-sbifv3/recursos_api/utm/2010/01?formato=xml&apikey=test-key',
      '/api-sbifv3/recursos_api/dolar/2010/01/dias/05?formato=xml&apikey=test-key',
      '/api-sbifv3/recursos_api/euro/2010/01/dias/05?formato=xml&apikey=test-key',
    ]);
  });

  it('returns null when the date is missing or the API answers 404', async () => {
    server.use(http.get(`${base}/uf/*`, () => new HttpResponse(CMF.uf)));
    expect(await provider.fetch('uf', '2010-01-02')).toBeNull();
    server.use(http.get(`${base}/dolar/*`, () => new HttpResponse('', { status: 404 })));
    expect(await provider.fetch('dolar', '2010-01-03')).toBeNull();
  });

  it('maps auth and HTTP errors without leaking the key', async () => {
    server.use(http.get(`${base}/uf/*`, () => new HttpResponse('', { status: 401 })));
    const auth = await errorOf(provider.fetch('uf', '2010-01-01'));
    expect(auth).toMatchObject({ code: 'AUTH', status: 401 });
    expect(auth.message).not.toContain('test-key');

    server.use(http.get(`${base}/uf/*`, () => new HttpResponse('', { status: 503 })));
    const http503 = await errorOf(provider.fetch('uf', '2010-01-01'));
    expect(http503).toMatchObject({ code: 'HTTP', status: 503 });
    expect(http503.message).not.toContain('test-key');

    server.use(http.get(`${base}/uf/*`, () => HttpResponse.error()));
    expect((await errorOf(provider.fetch('uf', '2010-01-01'))).message).not.toContain('test-key');
  });

  it.each([
    ['not xml', 'oops'],
    ['bad valor', CMF.uf.replace('20.939,49', '20,939.49')],
    ['bad fecha', CMF.uf.replace('2010-01-01', '01-01-2010')],
    ['missing valor', CMF.uf.replace('<Valor>20.939,49</Valor>', '')],
  ])('rejects malformed payloads (%s)', async (_label, body) => {
    server.use(http.get(`${base}/uf/*`, () => new HttpResponse(body)));
    expect(await errorOf(provider.fetch('uf', '2010-01-01'))).toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });
});
