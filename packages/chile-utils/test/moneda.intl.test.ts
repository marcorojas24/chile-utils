/**
 * Asserts that our deterministic formatters produce exactly what `Intl.NumberFormat('es-CL')`
 * produces. This file runs in Node (every version of the CI matrix) and in real browsers
 * (Chromium, Firefox, WebKit) through Vitest browser mode, which is how the library
 * guarantees identical output in Node and the browser.
 */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { formatCLP, formatUF, parseCLP } from '../src/moneda/index.js';

const clpIntl = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' });
const ufIntl = new Intl.NumberFormat('es-CL', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** `Intl` prints negative zero ("$-0"); we never do. Exclude values that round to ±0 with a sign. */
const roundsToNegativeZero = (n: number, decimals: number): boolean =>
  n < 0 && Math.abs(n) < 0.5 * 10 ** -decimals;

const supportsEsCl = clpIntl.resolvedOptions().locale.startsWith('es');

describe.runIf(supportsEsCl)('parity with Intl.NumberFormat("es-CL")', () => {
  it('formatCLP matches Intl for integers', () => {
    fc.assert(
      fc.property(fc.maxSafeInteger(), (n) => {
        fc.pre(!Object.is(n, -0));
        expect(formatCLP(n)).toBe(clpIntl.format(n));
      }),
      { numRuns: 2000 },
    );
  });

  it('formatCLP matches Intl for fractional values (rounding)', () => {
    fc.assert(
      fc.property(
        fc.double({ min: -1e12, max: 1e12, noNaN: true, noDefaultInfinity: true }),
        (n) => {
          fc.pre(!roundsToNegativeZero(n, 0) && !Object.is(n, -0));
          expect(formatCLP(n)).toBe(clpIntl.format(n));
        },
      ),
      { numRuns: 2000 },
    );
  });

  it('formatUF matches Intl with 2 decimals', () => {
    fc.assert(
      fc.property(fc.double({ min: -1e9, max: 1e9, noNaN: true, noDefaultInfinity: true }), (n) => {
        fc.pre(!roundsToNegativeZero(n, 2) && !Object.is(n, -0));
        expect(formatUF(n, { symbol: false })).toBe(ufIntl.format(n));
      }),
      { numRuns: 2000 },
    );
  });

  it.each([0.005, 1.005, 2.675, 1.255, 999.995, 0.125, 10.235, 1e-7, 123456.785])(
    'matches Intl on classic rounding edge case %d',
    (n) => {
      expect(formatUF(n, { symbol: false })).toBe(ufIntl.format(n));
    },
  );
});

describe('parseCLP properties', () => {
  it('parse(format(n)) === n for every safe integer', () => {
    fc.assert(
      fc.property(fc.maxSafeInteger(), fc.boolean(), (n, symbol) => {
        const expected = n === 0 ? 0 : n; // normalizes -0
        expect(parseCLP(formatCLP(n, { symbol }))).toEqual({ ok: true, value: expected });
      }),
      { numRuns: 2000 },
    );
  });

  it('never throws on arbitrary input', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 30 }), (s) => {
        expect(() => parseCLP(s)).not.toThrow();
      }),
    );
  });
});
