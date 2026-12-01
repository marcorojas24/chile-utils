import { assertAmount, divRoundHalfExpand, fromScaled, toScaled } from './decimal.js';

/*
 * Conversions take the day's unit value as a parameter: the core never fetches data.
 * Get UF/UTM values from an official source (Banco Central / SII / CMF) or from
 * `@planofocal/nestjs-chile`'s `IndicadoresModule`.
 *
 * Arithmetic is exact: every operand is rounded to its decimal places and scaled into a
 * `BigInt`, so results do not suffer binary floating-point drift.
 */

export interface ConvertOptions {
  /** Fractional digits of the result, rounded half away from zero. @default 2 */
  readonly decimals?: number;
}

/** Fractional digits read from unit values (UF is published with 2 decimals). */
const UNIT_VALUE_DECIMALS = 2;
/** Fractional digits read from unit amounts before multiplying. */
const UNIT_AMOUNT_DECIMALS = 6;

function assertUnitValue(value: number, name: string): void {
  assertAmount(value, name);
  if (value <= 0) throw new RangeError(`${name} must be greater than 0, received ${String(value)}`);
}

function resolveDecimals(options: ConvertOptions): number {
  const decimals = options.decimals ?? 2;
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 6) {
    throw new RangeError(
      `decimals must be an integer between 0 and 6, received ${String(decimals)}`,
    );
  }
  return decimals;
}

function pesosToUnit(clp: number, unitValue: number, decimals: number, name: string): number {
  assertAmount(clp, 'clp');
  assertUnitValue(unitValue, name);
  // clp / value, both scaled: (clp * 10^(d + vd)) / (value * 10^vd)
  const numerator = toScaled(clp, 0) * 10n ** BigInt(decimals + UNIT_VALUE_DECIMALS);
  const denominator = toScaled(unitValue, UNIT_VALUE_DECIMALS);
  return fromScaled(divRoundHalfExpand(numerator, denominator), decimals);
}

function unitToPesos(amount: number, unitValue: number, name: string): number {
  assertAmount(amount, 'amount');
  assertUnitValue(unitValue, name);
  const product = toScaled(amount, UNIT_AMOUNT_DECIMALS) * toScaled(unitValue, UNIT_VALUE_DECIMALS);
  const pesos = divRoundHalfExpand(
    product,
    10n ** BigInt(UNIT_AMOUNT_DECIMALS + UNIT_VALUE_DECIMALS),
  );
  return fromScaled(pesos, 0);
}

/**
 * Converts pesos to UF.
 * @param ufValue Value of 1 UF in pesos for the relevant day, e.g. `39643.59`.
 * @example clpToUf(1_000_000, 39643.59) // 25.22
 */
export function clpToUf(clp: number, ufValue: number, options: ConvertOptions = {}): number {
  return pesosToUnit(clp, ufValue, resolveDecimals(options), 'ufValue');
}

/**
 * Converts UF to whole pesos (rounded half away from zero).
 * @example ufToClp(2.5, 39643.59) // 99109
 */
export function ufToClp(uf: number, ufValue: number): number {
  return unitToPesos(uf, ufValue, 'ufValue');
}

/** Converts pesos to UTM. @param utmValue Value of 1 UTM in pesos for the month. */
export function clpToUtm(clp: number, utmValue: number, options: ConvertOptions = {}): number {
  return pesosToUnit(clp, utmValue, resolveDecimals(options), 'utmValue');
}

/** Converts UTM to whole pesos (rounded half away from zero). */
export function utmToClp(utm: number, utmValue: number): number {
  return unitToPesos(utm, utmValue, 'utmValue');
}
