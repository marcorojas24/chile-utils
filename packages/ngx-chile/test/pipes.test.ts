import { describe, expect, it } from 'vitest';
import { ClpPipe, RutPipe, UfPipe, UtmPipe } from '@planofocal/ngx-chile';

describe('RutPipe', () => {
  const pipe = new RutPipe();

  it('formats valid RUTs in every style', () => {
    expect(pipe.transform('123456785')).toBe('12.345.678-5');
    expect(pipe.transform('12.345.678-5', 'dash')).toBe('12345678-5');
    expect(pipe.transform('12345678-5', 'compact')).toBe('123456785');
    expect(pipe.transform({ body: 12345678, dv: '5' })).toBe('12.345.678-5');
  });

  it('returns invalid strings unchanged and passes nullish through', () => {
    expect(pipe.transform('12.345.678-9')).toBe('12.345.678-9');
    expect(pipe.transform('hola')).toBe('hola');
    expect(pipe.transform(null)).toBeNull();
    expect(pipe.transform(undefined)).toBeNull();
  });
});

describe('money pipes', () => {
  it('formats CLP', () => {
    const pipe = new ClpPipe();
    expect(pipe.transform(1234567)).toBe('$1.234.567');
    expect(pipe.transform(-1234)).toBe('$-1.234');
    expect(pipe.transform(1234, { symbol: false })).toBe('1.234');
    expect(pipe.transform(null)).toBeNull();
    expect(() => pipe.transform(Number.NaN)).toThrow(RangeError);
  });

  it('formats UF and UTM', () => {
    expect(new UfPipe().transform(1234.5)).toBe('UF 1.234,50');
    expect(new UfPipe().transform(1, { decimals: 4, symbol: false })).toBe('1,0000');
    expect(new UfPipe().transform(undefined)).toBeNull();
    expect(new UtmPipe().transform(1.5)).toBe('UTM 1,50');
    expect(new UtmPipe().transform(null)).toBeNull();
  });
});
