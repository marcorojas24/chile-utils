import { err, ok, type Result } from '../shared/result.js';
import { assertAmount, groupThousands, MAX_AMOUNT, roundHalfExpand } from './decimal.js';

export interface FormatCLPOptions {
  /** Prefix the `$` sign. @default true */
  readonly symbol?: boolean;
}

export interface FormatUnitOptions {
  /** Prefix the unit (`UF ` / `UTM `). @default true */
  readonly symbol?: boolean;
  /** Fractional digits. @default 2 */
  readonly decimals?: number;
}

export type ParseCLPErrorCode = 'EMPTY' | 'INVALID_FORMAT' | 'OUT_OF_RANGE';

export interface ParseCLPError {
  readonly code: ParseCLPErrorCode;
  readonly message: string;
}

/*
 * Output format follows CLDR for `es-CL`, the same data `Intl.NumberFormat('es-CL')` uses:
 *   thousands separator ".", decimal separator ",", currency pattern "¤#,##0" and negative
 *   pattern "¤-#,##0" (so -1234 → "$-1.234"). Formatting is implemented here instead of
 *   delegating to `Intl` so the output is identical on every engine and ICU version (some
 *   runtimes ship small-ICU or older CLDR data). The test-suite asserts equality with `Intl`
 *   in Node and in real browsers. The only intentional difference: negative zero is never
 *   printed (`Intl` prints "$-0").
 */

function render(value: number, decimals: number, prefix: string): string {
  const { negative, int, frac } = roundHalfExpand(value, decimals);
  const number = decimals === 0 ? groupThousands(int) : `${groupThousands(int)},${frac}`;
  return `${prefix}${negative ? '-' : ''}${number}`;
}

function assertDecimals(decimals: number): void {
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 10) {
    throw new RangeError(
      `decimals must be an integer between 0 and 10, received ${String(decimals)}`,
    );
  }
}

/**
 * Formats Chilean pesos: no decimals (rounded half away from zero), `.` as thousands separator.
 *
 * @throws {RangeError} if `amount` is not finite or exceeds `Number.MAX_SAFE_INTEGER`.
 * @example formatCLP(1234567)                  // '$1.234.567'
 * @example formatCLP(1234567, { symbol: false }) // '1.234.567'
 */
export function formatCLP(amount: number, options: FormatCLPOptions = {}): string {
  assertAmount(amount);
  return render(amount, 0, options.symbol === false ? '' : '$');
}

/**
 * Formats an amount in UF ("Unidad de Fomento"), 2 decimals by default.
 *
 * @example formatUF(1234.5) // 'UF 1.234,50'
 */
export function formatUF(amount: number, options: FormatUnitOptions = {}): string {
  assertAmount(amount);
  const decimals = options.decimals ?? 2;
  assertDecimals(decimals);
  return render(amount, decimals, options.symbol === false ? '' : 'UF ');
}

/**
 * Formats an amount in UTM ("Unidad Tributaria Mensual"), 2 decimals by default.
 *
 * @example formatUTM(1.5) // 'UTM 1,50'
 */
export function formatUTM(amount: number, options: FormatUnitOptions = {}): string {
  assertAmount(amount);
  const decimals = options.decimals ?? 2;
  assertDecimals(decimals);
  return render(amount, decimals, options.symbol === false ? '' : 'UTM ');
}

const CLP_LAYOUT = /^(-)?\s*(?:\$|CLP)?\s*(-)?\s*(\d{1,3}(?:\.\d{3})+|\d+)$/i;

/**
 * Parses a peso amount as written in Chile: `"$1.234.567"`, `"1.234.567"`, `"1234567"`,
 * `"-$1.234"`, `"$-1.234"`, `"CLP 1.234"`. Dots must be correct thousands groups and
 * decimals are rejected (pesos have none). Never throws.
 */
export function parseCLP(input: string): Result<number, ParseCLPError> {
  if (typeof input !== 'string' || input.trim() === '') {
    return err({ code: 'EMPTY', message: 'Amount is empty' });
  }
  const match = CLP_LAYOUT.exec(input.trim());
  if (match === null || (match[1] !== undefined && match[2] !== undefined)) {
    return err({ code: 'INVALID_FORMAT', message: 'Amount has an invalid CLP format' });
  }
  const digits = (match[3] ?? '').replace(/\./g, '');
  const value = Number(digits);
  if (value > MAX_AMOUNT) {
    return err({ code: 'OUT_OF_RANGE', message: 'Amount exceeds Number.MAX_SAFE_INTEGER' });
  }
  const negative = (match[1] ?? match[2]) !== undefined && value !== 0;
  return ok(negative ? -value : value);
}
