import { describe, expect, it } from 'vitest';
import {
  findComuna,
  getComuna,
  getComunas,
  getComunasByProvincia,
  getComunasByRegion,
  getProvincia,
  getProvinciasByRegion,
  getRegion,
  getRegiones,
  searchComunas,
} from '../src/territorio/index.js';

describe('regiones', () => {
  it('orders by code or north to south', () => {
    expect(
      getRegiones()
        .map((r) => r.code)
        .slice(0, 3),
    ).toEqual(['01', '02', '03']);
    const geo = getRegiones({ order: 'geographic' });
    expect(geo).toHaveLength(16);
    expect(geo[0]?.name).toBe('Arica y Parinacota');
    expect(geo.at(-1)?.code).toBe('12');
    expect(new Set(geo.map((r) => r.code))).toEqual(new Set(getRegiones().map((r) => r.code)));
  });

  it('looks up by code in any common form', () => {
    expect(getRegion('13')?.abbreviation).toBe('RM');
    expect(getRegion(13)?.code).toBe('13');
    expect(getRegion('5')?.name).toBe('Valparaíso');
    expect(getRegion('99')).toBeUndefined();
    expect(getRegion('123')).toBeUndefined();
    expect(getRegion(-1)).toBeUndefined();
    expect(getRegion(1.5)).toBeUndefined();
    expect(getRegion('x')).toBeUndefined();
  });

  it('returns frozen data', () => {
    expect(Object.isFrozen(getRegiones())).toBe(true);
    expect(Object.isFrozen(getRegion('13'))).toBe(true);
    expect(Object.isFrozen(getComunasByRegion('13'))).toBe(true);
  });
});

describe('provincias and comunas', () => {
  it('navigates región → provincia → comuna', () => {
    const provincias = getProvinciasByRegion('16');
    expect(provincias.map((p) => p.name)).toEqual(['Diguillín', 'Itata', 'Punilla']);
    expect(getComunasByProvincia('161').map((c) => c.code)).toContain('16101');
    expect(getProvincia(131)?.name).toBe('Santiago');
    expect(getComunasByRegion('13')).toHaveLength(52);
    expect(getComunasByRegion(13)).toBe(getComunasByRegion('13'));
    expect(getComunasByRegion('99')).toEqual([]);
    expect(getProvinciasByRegion('x')).toEqual([]);
    expect(getComunasByProvincia('999')).toEqual([]);
    expect(getProvincia('abc')).toBeUndefined();
  });

  it('sum of comunas by region equals the total', () => {
    const total = getRegiones().reduce((n, r) => n + getComunasByRegion(r.code).length, 0);
    expect(total).toBe(getComunas().length);
  });

  it('getComuna pads numeric codes', () => {
    expect(getComuna(5101)?.name).toBe('Valparaíso');
    expect(getComuna('05101')?.name).toBe('Valparaíso');
    expect(getComuna('13101')).toMatchObject({
      name: 'Santiago',
      provinciaCode: '131',
      regionCode: '13',
    });
    expect(getComuna('00000')).toBeUndefined();
  });
});

describe('findComuna', () => {
  it.each([
    ['Ñuñoa', '13120'],
    ['nunoa', '13120'],
    ['ÑUÑOA', '13120'],
    ['  ñuñoa  ', '13120'],
    ['Los Ángeles', '08301'],
    ['los angeles', '08301'],
    ['Til Til', '13303'],
    ['tiltil', '13303'],
    ['ohiggins', '11302'],
    ["O'Higgins", '11302'],
    ['concepcion', '08101'],
    ['13101', '13101'],
    ['5101', '05101'],
  ])('findComuna(%j) → %s', (query, code) => {
    expect(findComuna(query)?.code).toBe(code);
  });

  it('accepts numbers and rejects unknowns', () => {
    expect(findComuna(13120)?.name).toBe('Ñuñoa');
    expect(findComuna('Gotham')).toBeUndefined();
    expect(findComuna('')).toBeUndefined();
    expect(findComuna('---')).toBeUndefined();
    expect(findComuna('99999')).toBeUndefined();
  });
});

describe('searchComunas', () => {
  it('ranks exact, then prefix, then substring matches', () => {
    const names = searchComunas('san', { limit: 50 }).map((c) => c.name);
    expect(names[0]).toMatch(/^San /);
    expect(names.every((n) => /san/i.test(n.normalize('NFD').replace(/[̀-ͯ]/g, '')))).toBe(true);
    expect(searchComunas('chillan').map((c) => c.name)).toEqual(['Chillán', 'Chillán Viejo']);
    expect(searchComunas('maule')[0]?.code).toBe('07105');
  });

  it('respects limit and empty queries', () => {
    expect(searchComunas('a', { limit: 3 })).toHaveLength(3);
    expect(searchComunas('a', { limit: -1 })).toHaveLength(0);
    expect(searchComunas('')).toEqual([]);
    expect(searchComunas('zzzz')).toEqual([]);
    expect(searchComunas('la').length).toBeLessThanOrEqual(10);
  });
});
