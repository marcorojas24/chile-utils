import {
  computeDv,
  formatRut,
  RUT_MAX_BODY,
  type FormatRutOptions,
  type ParsedRut,
} from './rut.js';

export interface GenerateRutOptions extends FormatRutOptions {
  /** Smallest body, inclusive. @default 1_000_000 */
  readonly min?: number;
  /** Largest body, inclusive. @default 99_999_999 */
  readonly max?: number;
  /**
   * Source of randomness in `[0, 1)`. Inject a seeded generator for reproducible fixtures.
   * @default Math.random
   */
  readonly random?: () => number;
}

/**
 * Generates a random **valid** RUT. Intended only for tests, fixtures and demos: a valid
 * check digit does not mean the RUT is assigned to anyone.
 *
 * Lives in the `@planofocal/chile-utils/rut/testing` entry point so it never ends up in
 * production bundles by accident.
 *
 * @throws {RangeError} if `min`/`max` are not integers within `1..99_999_999` with `min <= max`.
 */
export function generateRut(options: GenerateRutOptions = {}): string {
  return formatRut(generateParsedRut(options), options);
}

/** Same as {@link generateRut} but returns the structured value. */
export function generateParsedRut(options: GenerateRutOptions = {}): ParsedRut {
  const min = options.min ?? 1_000_000;
  const max = options.max ?? RUT_MAX_BODY;
  if (
    !Number.isInteger(min) ||
    !Number.isInteger(max) ||
    min < 1 ||
    max > RUT_MAX_BODY ||
    min > max
  ) {
    throw new RangeError(
      `Invalid range [${String(min)}, ${String(max)}], expected 1 <= min <= max <= ${RUT_MAX_BODY}`,
    );
  }
  const random = options.random ?? Math.random;
  const body = min + Math.floor(random() * (max - min + 1));
  return { body, dv: computeDv(body) };
}
