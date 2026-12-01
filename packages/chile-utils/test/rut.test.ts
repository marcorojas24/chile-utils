import { describe, expect, it } from 'vitest';
import {
  cleanRut,
  computeDv,
  formatRut,
  formatRutPartial,
  maskRut,
  InvalidRutError,
  parseRut,
  significantRutChars,
  validateRut,
  type RutErrorCode,
} from '../src/rut/index.js';
import { generateParsedRut, generateRut } from '../src/rut/testing.js';

describe('computeDv', () => {
  // Hand-checked with the modulo 11 algorithm.
  it.each([
    ['12345678', '5'],
    ['11111111', '1'],
    ['22222222', '2'],
    ['1', '9'],
    ['6', 'K'],
    ['76086428', '5'],
    ['99999999', '9'],
    ['0', '0'],
    ['00012345678', '5'],
  ] as const)('computeDv(%s) === %s', (body, dv) => {
    expect(computeDv(body)).toBe(dv);
  });

  it('accepts numbers', () => {
    expect(computeDv(12_345_678)).toBe('5');
    expect(computeDv(6)).toBe('K');
  });

  it('produces both special remainders (0 and K)', () => {
    const dvs = new Set(Array.from({ length: 200 }, (_, i) => computeDv(i + 1)));
    expect(dvs).toContain('0');
    expect(dvs).toContain('K');
  });

  it.each(['', '12a', '-1', '1.5', ' 1'])('throws TypeError for body %j', (body) => {
    expect(() => computeDv(body)).toThrow(TypeError);
  });

  it.each([-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, 2 ** 53])(
    'throws TypeError for %d',
    (n) => {
      expect(() => computeDv(n)).toThrow(TypeError);
    },
  );
});

describe('cleanRut', () => {
  it.each([
    ['12.345.678-5', '123456785'],
    [' 12.345.678-k ', '12345678K'],
    ['0012345678-5', '123456785'],
    ['12 345 678 5', '123456785'],
    ['0', '0'],
    ['', ''],
    ['12#34', '12#34'],
  ])('cleanRut(%j) === %j', (input, expected) => {
    expect(cleanRut(input)).toBe(expected);
  });
});

describe('parseRut', () => {
  it.each([
    ['12.345.678-5', 12_345_678, '5'],
    ['12345678-5', 12_345_678, '5'],
    ['123456785', 12_345_678, '5'],
    ['12.345.6785', 12_345_678, '5'],
    ['  12.345.678-5\t', 12_345_678, '5'],
    ['00012345678-5', 12_345_678, '5'],
    ['6-k', 6, 'K'],
    ['6-K', 6, 'K'],
    ['6k', 6, 'K'],
    ['1-9', 1, '9'],
    ['76.086.428-5', 76_086_428, '5'],
    ['99.999.999-9', 99_999_999, '9'],
    [`1.000.000-${computeDv(1_000_000)}`, 1_000_000, computeDv(1_000_000)],
  ] as const)('accepts %j', (input, body, dv) => {
    expect(parseRut(input)).toEqual({ ok: true, value: { body, dv } });
  });

  it.each<[unknown, RutErrorCode]>([
    ['', 'EMPTY'],
    ['   ', 'EMPTY'],
    [undefined, 'EMPTY'],
    [null, 'EMPTY'],
    [12345678, 'INVALID_FORMAT'],
    ['12,345,678-5', 'INVALID_CHARACTER'],
    ['12.345.678–5', 'INVALID_CHARACTER'], // en dash
    ['12_345_678-5', 'INVALID_CHARACTER'],
    ['12.345.678-X', 'INVALID_CHARACTER'],
    ['12.345.678/5', 'INVALID_CHARACTER'],
    ['12.345.678--5', 'INVALID_FORMAT'],
    ['12.34.5678-5', 'INVALID_FORMAT'],
    ['1234.5678-5', 'INVALID_FORMAT'],
    ['12.345.678-', 'INVALID_FORMAT'],
    ['-5', 'INVALID_FORMAT'],
    ['12K45678-5', 'INVALID_FORMAT'],
    ['12345678-55', 'INVALID_FORMAT'],
    ['12 345 678-5', 'INVALID_FORMAT'],
    ['12345678 -5', 'INVALID_FORMAT'],
    ['.12.345.678-5', 'INVALID_FORMAT'],
    ['0012.345.678-5', 'INVALID_FORMAT'], // leading zeros break dot grouping
    ['5', 'TOO_SHORT'],
    ['k', 'TOO_SHORT'],
    ['0-0', 'TOO_SHORT'],
    ['000-0', 'TOO_SHORT'],
    ['100.000.000-4', 'TOO_LONG'],
    ['1000000004', 'TOO_LONG'],
    ['12.345.678-4', 'INVALID_DV'],
    ['12345678-K', 'INVALID_DV'],
  ])('rejects %j with %s', (input, code) => {
    const result = parseRut(input as string);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(code);
      expect(result.error.message).toBeTypeOf('string');
    }
  });
});

describe('validateRut', () => {
  it('mirrors parseRut', () => {
    expect(validateRut('12.345.678-5')).toBe(true);
    expect(validateRut('12.345.678-4')).toBe(false);
    expect(validateRut(undefined as unknown as string)).toBe(false);
    expect(parseRut(null as unknown as string)).toMatchObject({
      ok: false,
      error: { code: 'EMPTY' },
    });
    expect(parseRut(123456785 as unknown as string)).toMatchObject({
      ok: false,
      error: { code: 'INVALID_FORMAT' },
    });
  });

  it('accepts company RUTs above 50.000.000', () => {
    expect(validateRut(`76.086.428-${computeDv(76_086_428)}`)).toBe(true);
    expect(validateRut(`96.500.000-${computeDv(96_500_000)}`)).toBe(true);
  });
});

describe('formatRut', () => {
  it('formats with dots by default', () => {
    expect(formatRut('123456785')).toBe('12.345.678-5');
    expect(formatRut('6k')).toBe('6-K');
    expect(formatRut('1-9')).toBe('1-9');
    expect(formatRut(`1000-${computeDv(1000)}`)).toBe(`1.000-${computeDv(1000)}`);
  });

  it('supports dash and compact styles', () => {
    expect(formatRut('12.345.678-5', { style: 'dash' })).toBe('12345678-5');
    expect(formatRut('12.345.678-5', { style: 'compact' })).toBe('123456785');
  });

  it('formats a ParsedRut without re-validating', () => {
    expect(formatRut({ body: 76_086_428, dv: '5' })).toBe('76.086.428-5');
  });

  it('throws InvalidRutError with the error code for invalid strings', () => {
    expect(() => formatRut('12.345.678-4')).toThrow(InvalidRutError);
    try {
      formatRut('abc');
    } catch (e) {
      expect(e).toBeInstanceOf(InvalidRutError);
      expect((e as InvalidRutError).code).toBe('INVALID_CHARACTER');
      expect((e as InvalidRutError).name).toBe('InvalidRutError');
    }
  });
});

describe('formatRutPartial / significantRutChars', () => {
  it.each([
    ['', ''],
    ['1', '1'],
    ['12', '1-2'],
    ['1234', '123-4'],
    ['12345', '1.234-5'],
    ['123456785', '12.345.678-5'],
    ['12345678k', '12.345.678-K'],
    ['1234567890', '12.345.678-9'],
    ['00123', '12-3'],
    ['12.345.678-5', '12.345.678-5'],
    ['1k2', '1-K'],
    ['k12', '1-2'],
    ['1kk', '1-K'],
    ['a1b2', '1-2'],
  ])('formatRutPartial(%j) === %j', (input, expected) => {
    expect(formatRutPartial(input)).toBe(expected);
  });

  it('supports styles', () => {
    expect(formatRutPartial('123456785', { style: 'dash' })).toBe('12345678-5');
    expect(formatRutPartial('123456785', { style: 'compact' })).toBe('123456785');
  });

  it('extracts significant chars', () => {
    expect(significantRutChars('0.012.345.678-k')).toBe('12345678K');
  });
});

describe('generateRut (testing entry point)', () => {
  it('generates valid RUTs', () => {
    for (let i = 0; i < 500; i++) expect(validateRut(generateRut())).toBe(true);
  });

  it('is deterministic with an injected random source', () => {
    expect(generateRut({ random: () => 0 })).toBe(
      formatRut({ body: 1_000_000, dv: computeDv(1_000_000) }),
    );
    expect(generateParsedRut({ random: () => 0.999_999_999, min: 50_000_000 }).body).toBe(
      99_999_999,
    );
    expect(generateRut({ random: () => 0.5, min: 10, max: 10, style: 'compact' })).toBe(
      `10${computeDv(10)}`,
    );
  });

  it.each([{ min: 0 }, { max: 100_000_000 }, { min: 10, max: 9 }, { min: 1.5 }])(
    'rejects invalid range %j',
    (options) => {
      expect(() => generateRut(options)).toThrow(RangeError);
    },
  );
});

describe('maskRut', () => {
  it.each([
    // [input, caret, expected value, expected caret]
    ['123456785', 9, '12.345.678-5', 12],
    ['123456785', 4, '12.345.678-5', 5],
    ['123456785', 0, '12.345.678-5', 0],
    ['12.345.6785', 8, '12.345.678-5', 8],
    ['00012', 4, '1-2', 1],
    ['abc', 2, '', 0],
    ['1', 1, '1', 1],
    ['12345678k', 9, '12.345.678-K', 12],
  ] as const)('maskRut(%j, %i)', (input, caret, value, expectedCaret) => {
    expect(maskRut(input, caret)).toEqual({ value, caret: expectedCaret });
  });

  it('defaults the caret to the end and clamps out-of-range carets', () => {
    expect(maskRut('123456785')).toEqual({ value: '12.345.678-5', caret: 12 });
    expect(maskRut('123456785', 99).caret).toBe(12);
    expect(maskRut('123456785', -3).caret).toBe(0);
    expect(maskRut('123456785', Number.NaN).caret).toBe(12);
  });

  it('honours the style option', () => {
    expect(maskRut('12.345.678-5', 6, { style: 'compact' })).toEqual({
      value: '123456785',
      caret: 5,
    });
  });

  it('caps the caret at the end when trailing input was dropped', () => {
    expect(maskRut('1234567890123', 13)).toEqual({ value: '12.345.678-9', caret: 12 });
  });
});
