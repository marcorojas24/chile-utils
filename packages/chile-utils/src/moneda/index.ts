/**
 * Chilean money: CLP, UF and UTM formatting, parsing and conversion.
 *
 * @packageDocumentation
 */
export {
  formatCLP,
  formatUF,
  formatUTM,
  parseCLP,
  type FormatCLPOptions,
  type FormatUnitOptions,
  type ParseCLPError,
  type ParseCLPErrorCode,
} from './format.js';
export { clpToUf, clpToUtm, ufToClp, utmToClp, type ConvertOptions } from './convert.js';
export type { Result, Ok, Err } from '../shared/result.js';
