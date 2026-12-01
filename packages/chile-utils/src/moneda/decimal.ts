/**
 * Exact decimal helpers.
 *
 * JavaScript numbers are binary doubles, so `1.005.toFixed(2)` yields `"1.00"`. `Intl` (ICU)
 * instead rounds the *shortest decimal representation* of the double (`"1.005"` → `"1.01"`),
 * which is what people expect. These helpers reproduce that behaviour on the decimal string,
 * and perform conversions with `BigInt` so no precision is lost in intermediate products.
 *
 * @internal
 */

export interface RoundedDecimal {
  readonly negative: boolean;
  /** Integer digits, no sign, no leading zeros (except a single `0`). */
  readonly int: string;
  /** Exactly `decimals` fractional digits. */
  readonly frac: string;
}

/** Largest magnitude accepted by the money APIs. */
export const MAX_AMOUNT = Number.MAX_SAFE_INTEGER;

/** @throws {RangeError} for non-finite or out-of-range values. */
export function assertAmount(value: number, name = 'amount'): void {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new RangeError(`${name} must be a finite number, received ${String(value)}`);
  }
  if (Math.abs(value) > MAX_AMOUNT) {
    throw new RangeError(`${name} must be within ±${MAX_AMOUNT}, received ${String(value)}`);
  }
}

/** Splits the shortest decimal representation of a finite number into digits and exponent. */
function toDigits(value: number): { digits: string; pointIndex: number } {
  const abs = Math.abs(value);
  // `toPrecision`-free: String() gives the shortest round-trip representation.
  const repr = String(abs);
  const [mantissa = '0', expPart] = repr.split('e');
  const exp = expPart === undefined ? 0 : Number(expPart);
  const [intDigits = '0', fracDigits = ''] = mantissa.split('.');
  return { digits: intDigits + fracDigits, pointIndex: intDigits.length + exp };
}

/** Rounds half away from zero ("halfExpand", the `Intl` default) to `decimals` places. */
export function roundHalfExpand(value: number, decimals: number): RoundedDecimal {
  const { digits, pointIndex } = toDigits(value);
  // Align so that `digits` has exactly `pointIndex + decimals` significant positions.
  const keep = pointIndex + decimals;
  let kept: string;
  let roundUp = false;
  if (keep <= 0) {
    kept = '';
    roundUp = keep === 0 && digits.charCodeAt(0) - 48 >= 5;
  } else if (keep >= digits.length) {
    kept = digits + '0'.repeat(keep - digits.length);
  } else {
    kept = digits.slice(0, keep);
    roundUp = digits.charCodeAt(keep) - 48 >= 5;
  }
  let scaled = BigInt(kept === '' ? '0' : kept);
  if (roundUp) scaled += 1n;
  const str = scaled.toString().padStart(decimals + 1, '0');
  const int = str.slice(0, str.length - decimals).replace(/^0+(?=\d)/, '');
  const frac = decimals === 0 ? '' : str.slice(-decimals);
  const isZero = scaled === 0n;
  return { negative: value < 0 && !isZero, int, frac };
}

/** Rounds and scales a number to an integer number of `10^-decimals` units. */
export function toScaled(value: number, decimals: number): bigint {
  const r = roundHalfExpand(value, decimals);
  const magnitude = BigInt(r.int + r.frac);
  return r.negative ? -magnitude : magnitude;
}

/** `numerator / denominator` rounded half away from zero, both `BigInt`. */
export function divRoundHalfExpand(numerator: bigint, denominator: bigint): bigint {
  const negative = numerator < 0n !== denominator < 0n;
  const n = numerator < 0n ? -numerator : numerator;
  const d = denominator < 0n ? -denominator : denominator;
  const q = (n * 2n + d) / (d * 2n);
  return negative ? -q : q;
}

/** Converts a scaled `BigInt` back to a JS number. */
export function fromScaled(scaled: bigint, decimals: number): number {
  const negative = scaled < 0n;
  const str = (negative ? -scaled : scaled).toString().padStart(decimals + 1, '0');
  const text = decimals === 0 ? str : `${str.slice(0, -decimals)}.${str.slice(-decimals)}`;
  const n = Number(text);
  return negative ? -n : n;
}

/** Inserts `.` as thousands separator (es-CL). */
export function groupThousands(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
