/**
 * Reasons a RUT can be rejected. Stable, machine-readable and safe to switch over.
 *
 * - `EMPTY`: the input is empty or only whitespace (or not a string at runtime).
 * - `INVALID_CHARACTER`: contains something other than digits, `.`, `-`, `k`/`K` or surrounding spaces.
 * - `INVALID_FORMAT`: valid characters in an invalid layout (misplaced dots, double dash, `K` in the body...).
 * - `TOO_SHORT`: the body is zero (after removing leading zeros) or there is no body at all.
 * - `TOO_LONG`: the body has more than 8 significant digits (greater than 99.999.999).
 * - `INVALID_DV`: well formed, but the check digit does not match the body.
 */
export type RutErrorCode =
  'EMPTY' | 'INVALID_CHARACTER' | 'INVALID_FORMAT' | 'TOO_SHORT' | 'TOO_LONG' | 'INVALID_DV';

export interface RutError {
  readonly code: RutErrorCode;
  readonly message: string;
}

const MESSAGES: Readonly<Record<RutErrorCode, string>> = {
  EMPTY: 'RUT is empty',
  INVALID_CHARACTER: 'RUT contains invalid characters',
  INVALID_FORMAT: 'RUT has an invalid format',
  TOO_SHORT: 'RUT body is too short',
  TOO_LONG: 'RUT body is too long (max 8 digits)',
  INVALID_DV: 'RUT check digit does not match',
};

/** @internal */
export const rutError = (code: RutErrorCode): RutError => ({ code, message: MESSAGES[code] });

/**
 * Thrown only by APIs documented as throwing (e.g. {@link formatRut} with an invalid string).
 * Validation and parsing APIs never throw.
 */
export class InvalidRutError extends Error {
  override readonly name = 'InvalidRutError';
  readonly code: RutErrorCode;

  constructor(error: RutError) {
    super(error.message);
    this.code = error.code;
  }
}
