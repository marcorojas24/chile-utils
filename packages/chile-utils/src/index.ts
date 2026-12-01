/**
 * `@planofocal/chile-utils`: zero-dependency Chilean utilities.
 *
 * Prefer the subpath entry points (`@planofocal/chile-utils/rut`, `/moneda`, `/feriados`,
 * `/territorio`) so bundlers only include what you use. This barrel re-exports everything
 * for convenience; it is still tree-shakeable (`sideEffects: false`).
 *
 * @packageDocumentation
 */
export * from './rut/index.js';
export * from './moneda/index.js';
export * from './feriados/index.js';
export * from './territorio/index.js';
