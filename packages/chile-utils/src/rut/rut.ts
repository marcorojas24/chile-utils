import { err, ok, type Result } from '../shared/result.js';
import { InvalidRutError, rutError, type RutError } from './errors.js';

/** A RUT check digit ("dígito verificador"): `0`-`9` or uppercase `K`. */
export type RutDv = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'K';

/** A structurally valid RUT with a matching check digit. */
export interface ParsedRut {
  /** Numeric body without leading zeros, `1` to `99_999_999`. */
  readonly body: number;
  readonly dv: RutDv;
}

export type RutFormatStyle =
  /** `12.345.678-5` (default) */
  | 'dots'
  /** `12345678-5` */
  | 'dash'
  /** `123456785`, handy for storage keys. */
  | 'compact';

export interface FormatRutOptions {
  /** @default 'dots' */
  readonly style?: RutFormatStyle;
}

/** Largest RUT body (8 significant digits). Company RUTs live above 50.000.000. */
export const RUT_MAX_BODY = 99_999_999;

const ALLOWED_CHARS = /^[\d.\-kK\s]*$/;
/**
 * Accepted layouts, after trimming surrounding whitespace:
 *   body:  plain digits (`12345678`) or dot-grouped by thousands (`12.345.678`)
 *   then:  an optional single dash
 *   then:  the check digit (`0-9`, `k`, `K`)
 */
const RUT_LAYOUT = /^(\d+|\d{1,3}(?:\.\d{3})+)-?([\dkK])$/;
const MAX_BODY_DIGITS = 8;

/**
 * Removes formatting from a RUT: dots, dashes and whitespace are dropped, `k` becomes `K`
 * and leading zeros are stripped. It does **not** validate; other characters are kept so
 * that a later {@link validateRut} can still reject them.
 *
 * @example cleanRut(' 12.345.678-k ') // '12345678K'
 */
export function cleanRut(rut: string): string {
  return rut
    .replace(/[.\-\s]/g, '')
    .toUpperCase()
    .replace(/^0+(?=.)/, '');
}

/**
 * Computes the check digit of a RUT body with the modulo 11 algorithm
 * (weights 2, 3, 4, 5, 6, 7 applied cyclically from the rightmost digit).
 *
 * @param body Digits only (leading zeros allowed) or a non-negative safe integer.
 * @throws {TypeError} if `body` is not made only of digits / not a non-negative safe integer.
 * @example computeDv(12345678) // '5'
 */
export function computeDv(body: string | number): RutDv {
  const digits = typeof body === 'number' ? numberToDigits(body) : body;
  if (!/^\d+$/.test(digits)) {
    throw new TypeError(`RUT body must contain only digits, received "${String(body)}"`);
  }
  let sum = 0;
  let weight = 2;
  for (let i = digits.length - 1; i >= 0; i--) {
    sum += (digits.charCodeAt(i) - 48) * weight;
    weight = weight === 7 ? 2 : weight + 1;
  }
  const remainder = 11 - (sum % 11);
  if (remainder === 11) return '0';
  if (remainder === 10) return 'K';
  return String(remainder) as RutDv;
}

/**
 * Parses a RUT written in any common layout (`12.345.678-5`, `12345678-5`, `123456785`,
 * lower or upper `k`, leading zeros, surrounding spaces) and verifies its check digit.
 *
 * Never throws: the failure reason is returned as a typed {@link RutError}.
 *
 * @example
 * const r = parseRut('12.345.678-5');
 * if (r.ok) r.value.body; // 12345678
 * else r.error.code;      // 'INVALID_DV' | ...
 */
export function parseRut(rut: string): Result<ParsedRut, RutError> {
  // Runtime guard for JavaScript callers and untyped input (forms, request bodies).
  const input: unknown = rut;
  if (input === null || input === undefined) return err(rutError('EMPTY'));
  if (typeof input !== 'string') return err(rutError('INVALID_FORMAT'));
  const trimmed = rut.trim();
  if (trimmed === '') return err(rutError('EMPTY'));
  if (!ALLOWED_CHARS.test(trimmed)) return err(rutError('INVALID_CHARACTER'));

  const match = RUT_LAYOUT.exec(trimmed);
  if (match === null) {
    // Distinguish "only a check digit" (too short) from a broken layout.
    return err(rutError(/^[\dkK]$/.test(trimmed) ? 'TOO_SHORT' : 'INVALID_FORMAT'));
  }

  const digits = (match[1] ?? '').replace(/\./g, '').replace(/^0+/, '');
  if (digits === '') return err(rutError('TOO_SHORT'));
  if (digits.length > MAX_BODY_DIGITS) return err(rutError('TOO_LONG'));

  const dv = (match[2] ?? '').toUpperCase() as RutDv;
  if (computeDv(digits) !== dv) return err(rutError('INVALID_DV'));

  return ok({ body: Number(digits), dv });
}

/**
 * `true` when the input is a well-formed RUT with a matching check digit. Never throws,
 * also for non-string values received at runtime.
 */
export function validateRut(rut: string): boolean {
  return parseRut(rut).ok;
}

/**
 * Formats a RUT.
 *
 * @param rut A {@link ParsedRut} (always succeeds) or a string, which is parsed first.
 * @throws {InvalidRutError} when given a string that is not a valid RUT. Use
 *   {@link parseRut} first when the input is untrusted, or {@link formatRutPartial} for
 *   as-you-type masking.
 * @example formatRut('123456785')                     // '12.345.678-5'
 * @example formatRut('12.345.678-5', { style: 'dash' }) // '12345678-5'
 */
export function formatRut(rut: ParsedRut | string, options: FormatRutOptions = {}): string {
  let parsed: ParsedRut;
  if (typeof rut === 'string') {
    const result = parseRut(rut);
    if (!result.ok) throw new InvalidRutError(result.error);
    parsed = result.value;
  } else {
    parsed = rut;
  }
  const body = String(parsed.body);
  switch (options.style ?? 'dots') {
    case 'compact':
      return `${body}${parsed.dv}`;
    case 'dash':
      return `${body}-${parsed.dv}`;
    case 'dots':
      return `${groupThousands(body)}-${parsed.dv}`;
  }
}

/**
 * Lenient, never-throwing formatter for input masks: formats whatever has been typed so
 * far without validating the check digit. Keeps only digits and a trailing `K`, treats the
 * last character as the check digit once there are at least two, and caps the body at
 * 8 digits.
 *
 * @example formatRutPartial('1234')       // '123-4'
 * @example formatRutPartial('12345678k')  // '12.345.678-K'
 */
export function formatRutPartial(input: string, options: FormatRutOptions = {}): string {
  const chars = significantRutChars(input);
  if (chars.length < 2) return chars;
  const body = chars.slice(0, -1);
  const dv = chars.slice(-1);
  switch (options.style ?? 'dots') {
    case 'compact':
      return `${body}${dv}`;
    case 'dash':
      return `${body}-${dv}`;
    case 'dots':
      return `${groupThousands(body)}-${dv}`;
  }
}

/**
 * The characters of a partially typed RUT that carry meaning: digits plus a single `K`
 * allowed only in the last position, leading zeros removed, at most 9 characters
 * (8-digit body + check digit). Used by input masks to keep the caret stable.
 */
export function significantRutChars(input: string): string {
  let out = '';
  for (const ch of input.toUpperCase()) {
    if (ch >= '0' && ch <= '9') {
      if (out.endsWith('K')) break; // nothing may follow the check digit K
      if (ch === '0' && out === '') continue; // leading zeros
      out += ch;
    } else if (ch === 'K' && out !== '' && !out.endsWith('K')) {
      out += ch;
    }
    if (out.length === MAX_BODY_DIGITS + 1) break;
  }
  return out;
}

/** Result of {@link maskRut}: the formatted text and where the caret belongs in it. */
export interface RutMask {
  readonly value: string;
  readonly caret: number;
}

/**
 * Framework-agnostic input mask step: formats a partially typed RUT with
 * {@link formatRutPartial} and maps the caret so it stays right after the same significant
 * character the user was editing (separators inserted or removed before it do not move it).
 *
 * @param input Raw text currently in the field.
 * @param caret Caret offset in `input`; defaults to the end. Clamped to `[0, input.length]`.
 *
 * @example maskRut('123456785', 4) // { value: '12.345.678-5', caret: 5 }
 */
export function maskRut(
  input: string,
  caret: number = input.length,
  options: FormatRutOptions = {},
): RutMask {
  const value = formatRutPartial(input, options);
  const safeCaret = Number.isFinite(caret)
    ? Math.min(Math.max(Math.trunc(caret), 0), input.length)
    : input.length;
  const target = significantRutChars(input.slice(0, safeCaret)).length;
  if (target === 0) return { value, caret: 0 };
  let seen = 0;
  for (let i = 0; i < value.length; i++) {
    const ch = value.charCodeAt(i);
    // digits and 'K' are the only significant characters in formatted output
    if ((ch >= 48 && ch <= 57) || ch === 75) {
      seen++;
      if (seen === target) return { value, caret: i + 1 };
    }
  }
  return { value, caret: value.length };
}

function groupThousands(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function numberToDigits(value: number): string {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(`RUT body must be a non-negative safe integer, received ${String(value)}`);
  }
  return String(value);
}
