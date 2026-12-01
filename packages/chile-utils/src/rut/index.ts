/**
 * RUT / RUN (Rol Único Tributario / Nacional) utilities.
 *
 * @packageDocumentation
 */
export {
  cleanRut,
  computeDv,
  formatRut,
  formatRutPartial,
  maskRut,
  parseRut,
  significantRutChars,
  validateRut,
  RUT_MAX_BODY,
  type FormatRutOptions,
  type ParsedRut,
  type RutMask,
  type RutDv,
  type RutFormatStyle,
} from './rut.js';
export { InvalidRutError, type RutError, type RutErrorCode } from './errors.js';
export type { Result, Ok, Err } from '../shared/result.js';
