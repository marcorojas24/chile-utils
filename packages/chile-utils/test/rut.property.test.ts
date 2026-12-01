import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  cleanRut,
  computeDv,
  formatRut,
  formatRutPartial,
  maskRut,
  parseRut,
  significantRutChars,
  validateRut,
  type RutFormatStyle,
} from '../src/rut/index.js';

const body = fc.integer({ min: 1, max: 99_999_999 });
const style = fc.constantFrom<RutFormatStyle[]>('dots', 'dash', 'compact');

describe('rut properties', () => {
  it('format → parse round-trips in every style', () => {
    fc.assert(
      fc.property(body, style, (b, s) => {
        const formatted = formatRut({ body: b, dv: computeDv(b) }, { style: s });
        expect(parseRut(formatted)).toEqual({ ok: true, value: { body: b, dv: computeDv(b) } });
      }),
    );
  });

  it('exactly one check digit is valid for each body', () => {
    fc.assert(
      fc.property(body, (b) => {
        const valid = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'K'].filter((dv) =>
          validateRut(`${b}-${dv}`),
        );
        expect(valid).toEqual([computeDv(b)]);
      }),
    );
  });

  it('leading zeros, lowercase k and surrounding whitespace do not change the result', () => {
    fc.assert(
      fc.property(body, fc.nat({ max: 5 }), fc.constantFrom('', ' ', '\t'), (b, zeros, ws) => {
        const dv = computeDv(b).toLowerCase();
        const input = `${ws}${'0'.repeat(zeros)}${b}-${dv}${ws}`;
        expect(parseRut(input)).toEqual(parseRut(`${b}-${computeDv(b)}`));
      }),
    );
  });

  it('a single-digit change in the body is always detected', () => {
    fc.assert(
      fc.property(body, fc.nat(), fc.integer({ min: 1, max: 9 }), (b, pos, delta) => {
        const digits = String(b).split('');
        const i = pos % digits.length;
        digits[i] = String((Number(digits[i]) + delta) % 10);
        const mutated = digits.join('').replace(/^0+/, '');
        fc.pre(mutated !== '');
        expect(validateRut(`${mutated}-${computeDv(b)}`)).toBe(computeDv(mutated) === computeDv(b));
        // modulo 11 detects every single-digit substitution
        expect(computeDv(mutated)).not.toBe(computeDv(b));
      }),
    );
  });

  it('parseRut and validateRut never throw on arbitrary input', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 30 }), (s) => {
        expect(() => parseRut(s)).not.toThrow();
        expect(typeof validateRut(s)).toBe('boolean');
      }),
    );
  });

  it('formatRutPartial is idempotent and agrees with formatRut on complete RUTs', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 20 }), (s) => {
        const once = formatRutPartial(s);
        expect(formatRutPartial(once)).toBe(once);
      }),
    );
    fc.assert(
      fc.property(body, (b) => {
        const compact = `${b}${computeDv(b)}`;
        expect(formatRutPartial(compact)).toBe(formatRut(compact));
        expect(cleanRut(formatRut(compact))).toBe(compact);
      }),
    );
  });

  it('maskRut keeps the caret after the same significant character', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 20 }), fc.nat({ max: 25 }), style, (input, caret, s) => {
        const { value, caret: out } = maskRut(input, caret, { style: s });
        expect(value).toBe(formatRutPartial(input, { style: s }));
        expect(out).toBeGreaterThanOrEqual(0);
        expect(out).toBeLessThanOrEqual(value.length);
        const before = significantRutChars(input.slice(0, Math.min(caret, input.length)));
        expect(significantRutChars(value.slice(0, out))).toBe(before);
      }),
    );
  });
});
