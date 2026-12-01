/**
 * NestJS adapters for `@planofocal/chile-utils`.
 *
 * - {@link ParseRutPipe}: validate and normalise RUTs in params, queries and bodies.
 * - {@link IndicadoresModule}: UF, UTM, dólar and euro with pluggable providers and cache.
 * - `@IsRut()` lives on the `@planofocal/nestjs-chile/class-validator` subpath.
 *
 * @packageDocumentation
 */
export { ParseRutPipe, type ParseRutPipeOptions } from './parse-rut.pipe.js';
export * from './indicadores/index.js';
