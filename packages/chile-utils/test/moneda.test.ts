import { describe, expect, it } from 'vitest';
import {
  clpToUf,
  clpToUtm,
  formatCLP,
  formatUF,
  formatUTM,
  parseCLP,
  ufToClp,
  utmToClp,
  type ParseCLPErrorCode,
} from '../src/moneda/index.js';

describe('formatCLP', () => {
  it.each([
    [0, '$0'],
    [5, '$5'],
    [999, '$999'],
    [1000, '$1.000'],
    [1234567, '$1.234.567'],
    [-1234, '$-1.234'],
    [2.5, '$3'],
    [-2.5, '$-3'],
    [2.4999, '$2'],
    [-0, '$0'],
    [-0.4, '$0'],
    [Number.MAX_SAFE_INTEGER, '$9.007.199.254.740.991'],
  ])('formatCLP(%d) === %j', (n, expected) => {
    expect(formatCLP(n)).toBe(expected);
  });

  it('can omit the symbol', () => {
    expect(formatCLP(1234567, { symbol: false })).toBe('1.234.567');
    expect(formatCLP(-1234, { symbol: false })).toBe('-1.234');
  });

  it.each([
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.MAX_SAFE_INTEGER + 2,
    '1' as unknown as number,
  ])('throws RangeError for %j', (n) => {
    expect(() => formatCLP(n)).toThrow(RangeError);
  });
});

describe('formatUF / formatUTM', () => {
  it.each([
    [0, 'UF 0,00'],
    [1, 'UF 1,00'],
    [1234.5, 'UF 1.234,50'],
    [39643.59, 'UF 39.643,59'],
    [1.005, 'UF 1,01'], // rounds the decimal representation, like Intl
    [-1.005, 'UF -1,01'],
    [0.004, 'UF 0,00'],
    [-0.004, 'UF 0,00'],
    [0.005, 'UF 0,01'],
    [5e-7, 'UF 0,00'],
    [999.995, 'UF 1.000,00'],
  ])('formatUF(%d) === %j', (n, expected) => {
    expect(formatUF(n)).toBe(expected);
  });

  it('supports options', () => {
    expect(formatUF(1234.5, { symbol: false })).toBe('1.234,50');
    expect(formatUF(1234.5678, { decimals: 4 })).toBe('UF 1.234,5678');
    expect(formatUF(1234.5, { decimals: 0 })).toBe('UF 1.235');
    expect(formatUTM(1.5)).toBe('UTM 1,50');
    expect(formatUTM(69542, { decimals: 0 })).toBe('UTM 69.542');
    expect(formatUTM(2, { symbol: false })).toBe('2,00');
  });

  it.each([-1, 11, 1.5])('rejects decimals=%d', (decimals) => {
    expect(() => formatUF(1, { decimals })).toThrow(RangeError);
    expect(() => formatUTM(1, { decimals })).toThrow(RangeError);
  });

  it('rejects non-finite amounts', () => {
    expect(() => formatUF(Number.NaN)).toThrow(RangeError);
    expect(() => formatUTM(Number.NEGATIVE_INFINITY)).toThrow(RangeError);
  });
});

describe('parseCLP', () => {
  it.each([
    ['$1.234.567', 1234567],
    ['1.234.567', 1234567],
    ['1234567', 1234567],
    ['$ 1.234', 1234],
    ['  $1.234  ', 1234],
    ['-$1.234', -1234],
    ['$-1.234', -1234],
    ['- $ 1.234', -1234],
    ['CLP 1.234', 1234],
    ['clp 1.234', 1234],
    ['$0', 0],
    ['-$0', 0],
    ['007', 7],
    ['9007199254740991', Number.MAX_SAFE_INTEGER],
  ])('parseCLP(%j) === %d', (input, expected) => {
    expect(parseCLP(input)).toEqual({ ok: true, value: expected });
  });

  it.each<[unknown, ParseCLPErrorCode]>([
    ['', 'EMPTY'],
    ['  ', 'EMPTY'],
    [undefined, 'EMPTY'],
    ['$1.234,50', 'INVALID_FORMAT'],
    ['1,234', 'INVALID_FORMAT'],
    ['12.34', 'INVALID_FORMAT'],
    ['1.2345', 'INVALID_FORMAT'],
    ['--1', 'INVALID_FORMAT'],
    ['-$-1', 'INVALID_FORMAT'],
    ['$', 'INVALID_FORMAT'],
    ['abc', 'INVALID_FORMAT'],
    ['1e5', 'INVALID_FORMAT'],
    ['US$100', 'INVALID_FORMAT'],
    ['9007199254740993', 'OUT_OF_RANGE'],
  ])('rejects %j with %s', (input, code) => {
    const result = parseCLP(input as string);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe(code);
  });

  it('round-trips with formatCLP', () => {
    for (const n of [0, 1, 999, 1000, 123456789, -42]) {
      expect(parseCLP(formatCLP(n))).toEqual({ ok: true, value: n });
    }
  });
});

describe('conversions', () => {
  const UF = 39643.59;
  const UTM = 69542;

  it('converts UF to pesos exactly (no float drift)', () => {
    expect(ufToClp(1, UF)).toBe(39644);
    expect(ufToClp(2.5, UF)).toBe(99109); // 99108.975 → half up
    expect(ufToClp(0.1, 3)).toBe(0); // 0.3 pesos → 0
    expect(ufToClp(-2.5, UF)).toBe(-99109);
    expect(ufToClp(0, UF)).toBe(0);
  });

  it('converts pesos to UF', () => {
    expect(clpToUf(1_000_000, UF)).toBe(25.22);
    expect(clpToUf(1_000_000, UF, { decimals: 4 })).toBe(25.2248);
    expect(clpToUf(1_000_000, UF, { decimals: 0 })).toBe(25);
    expect(clpToUf(-1_000_000, UF)).toBe(-25.22);
    expect(clpToUf(UF * 100, UF)).toBe(100);
  });

  it('converts UTM', () => {
    expect(utmToClp(1.5, UTM)).toBe(104313);
    expect(clpToUtm(104313, UTM)).toBe(1.5);
    expect(clpToUtm(100_000, UTM, { decimals: 3 })).toBe(1.438);
  });

  it('validates inputs', () => {
    expect(() => clpToUf(1, 0)).toThrow(RangeError);
    expect(() => clpToUf(1, -1)).toThrow(RangeError);
    expect(() => clpToUf(Number.NaN, UF)).toThrow(RangeError);
    expect(() => ufToClp(1, Number.POSITIVE_INFINITY)).toThrow(RangeError);
    expect(() => clpToUf(1, UF, { decimals: 7 })).toThrow(RangeError);
    expect(() => utmToClp(1, 0)).toThrow(RangeError);
    expect(() => clpToUtm(1, UTM, { decimals: -1 })).toThrow(RangeError);
  });
});
