import { Injectable, Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { describe, expect, it, vi } from 'vitest';
import {
  IndicadoresError,
  IndicadoresModule,
  IndicadoresService,
  InMemoryIndicadoresCache,
  type Indicador,
  type IndicadoresProvider,
  type IndicadorValue,
} from '../src/index.js';
import type { CalendarDate } from '@planofocal/chile-utils/feriados';

const VALUES: Record<Indicador, number> = {
  uf: 41419.22,
  utm: 72440,
  dolar: 1037.91,
  euro: 1138.56,
};

class FakeProvider implements IndicadoresProvider {
  readonly name = 'fake';
  readonly calls: string[] = [];
  missing = new Set<string>();

  fetch(indicador: Indicador, date: CalendarDate): Promise<IndicadorValue | null> {
    this.calls.push(`${indicador}:${date}`);
    if (this.missing.has(date)) return Promise.resolve(null);
    return Promise.resolve({ indicador, date, value: VALUES[indicador], source: this.name });
  }
}

function service(options: ConstructorParameters<typeof IndicadoresService>[0] = {}) {
  const provider = new FakeProvider();
  return {
    provider,
    service: new IndicadoresService({ provider, today: () => '2026-11-27', ...options }),
  };
}

describe('IndicadoresService', () => {
  it('defaults to today and caches hits', async () => {
    const { provider, service: s } = service();
    expect(await s.uf()).toBe(41419.22);
    expect(await s.uf('2026-11-27')).toBe(41419.22);
    expect(provider.calls).toEqual(['uf:2026-11-27']);
  });

  it('exposes every indicator', async () => {
    const { service: s } = service();
    expect(await s.utm()).toBe(72440);
    expect(await s.dolar()).toBe(1037.91);
    expect(await s.euro()).toBe(1138.56);
    expect(await s.get('uf', '2026-11-20')).toMatchObject({ date: '2026-11-20', source: 'fake' });
  });

  it('de-duplicates concurrent requests', async () => {
    const { provider, service: s } = service({ cache: false });
    await Promise.all([s.uf(), s.uf(), s.uf()]);
    expect(provider.calls).toHaveLength(1);
    await s.uf();
    expect(provider.calls).toHaveLength(2); // no cache: a later call fetches again
  });

  it('caches misses for missTtlMs and throws NOT_FOUND from getOrThrow', async () => {
    let now = 0;
    const cache = new InMemoryIndicadoresCache({ now: () => now });
    const { provider, service: s } = service({ cache, missTtlMs: 1000 });
    provider.missing.add('2026-11-29');

    expect(await s.get('dolar', '2026-11-29')).toBeNull();
    await expect(s.dolar('2026-11-29')).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(provider.calls).toHaveLength(1);

    now = 1001;
    await expect(s.getOrThrow('dolar')).resolves.toMatchObject({ value: 1037.91 });
    expect(await s.get('dolar', '2026-11-29')).toBeNull();
    expect(provider.calls).toHaveLength(3);
  });

  it('validates arguments', async () => {
    const { service: s } = service();
    await expect(s.get('ipc' as Indicador)).rejects.toThrow(TypeError);
    await expect(s.get('uf', '2026-02-30')).rejects.toThrow(RangeError);
    await expect(s.getOrThrow('uf', '2026-02-30')).rejects.toThrow(RangeError);
  });

  it('converts with exact decimal arithmetic', async () => {
    const { service: s } = service();
    expect(await s.clpToUf(1_000_000)).toBe(24.14);
    expect(await s.clpToUf(1_000_000, undefined, 4)).toBe(24.1434);
    expect(await s.ufToClp(10)).toBe(414192);
    expect(await s.clpToUtm(1_000_000)).toBe(13.8);
    expect(await s.clpToUtm(1_000_000, '2026-11-27', 0)).toBe(14);
    expect(await s.utmToClp(2)).toBe(144880);
  });

  it('does not cache provider errors', async () => {
    const provider = new FakeProvider();
    const fetchSpy = vi
      .spyOn(provider, 'fetch')
      .mockRejectedValueOnce(new IndicadoresError('NETWORK', 'down', 'fake'));
    const s = new IndicadoresService({ provider, today: () => '2026-11-27' });
    await expect(s.uf()).rejects.toMatchObject({ code: 'NETWORK' });
    expect(await s.uf()).toBe(41419.22);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('uses mindicador and todayInChile by default', () => {
    expect(() => new IndicadoresService({})).not.toThrow();
  });
});

describe('InMemoryIndicadoresCache', () => {
  const value: IndicadorValue = { indicador: 'uf', date: '2026-11-27', value: 1, source: 'x' };

  it('evicts the least recently used entry', () => {
    const cache = new InMemoryIndicadoresCache({ maxEntries: 2 });
    cache.set('a', value, 1000);
    cache.set('b', value, 1000);
    expect(cache.get('a')).toBe(value); // touch a
    cache.set('c', null, 1000);
    expect(cache.get('b')).toBeUndefined();
    expect(cache.get('a')).toBe(value);
    expect(cache.get('c')).toBeNull();
    expect(cache.size).toBe(2);
    cache.clear();
    expect(cache.size).toBe(0);
  });

  it('expires entries and ignores non-positive ttl', () => {
    let now = 0;
    const cache = new InMemoryIndicadoresCache({ now: () => now });
    cache.set('a', value, 10);
    cache.set('b', value, 0);
    expect(cache.get('b')).toBeUndefined();
    now = 10;
    expect(cache.get('a')).toBeUndefined();
    expect(cache.size).toBe(0);
  });

  it('validates maxEntries', () => {
    expect(() => new InMemoryIndicadoresCache({ maxEntries: 0 })).toThrow(RangeError);
  });
});

describe('IndicadoresModule', () => {
  it('registers the service with forRoot', async () => {
    const provider = new FakeProvider();
    const moduleRef = await Test.createTestingModule({
      imports: [IndicadoresModule.forRoot({ provider, today: () => '2026-11-27' })],
    }).compile();
    expect(await moduleRef.get(IndicadoresService).uf()).toBe(41419.22);
  });

  it('supports forRootAsync with injected dependencies and isGlobal', async () => {
    @Injectable()
    class Config {
      readonly provider = new FakeProvider();
    }
    @Module({ providers: [Config], exports: [Config] })
    class ConfigModule {}

    const moduleRef = await Test.createTestingModule({
      imports: [
        IndicadoresModule.forRootAsync({
          isGlobal: true,
          imports: [ConfigModule],
          inject: [Config],
          useFactory: (config: Config) => ({
            provider: config.provider,
            today: () => '2026-11-27',
          }),
        }),
      ],
    }).compile();
    expect(await moduleRef.get(IndicadoresService).euro()).toBe(1138.56);
  });
});
