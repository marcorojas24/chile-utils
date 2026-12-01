/**
 * Regiones, provincias and comunas of Chile with their official CUT codes (SUBDERE).
 *
 * The dataset is generated from the official SUBDERE workbook by `scripts/territorio`;
 * `territorioSource` exposes its origin and SHA-256.
 *
 * @packageDocumentation
 */
export {
  findComuna,
  getComuna,
  getComunas,
  getComunasByProvincia,
  getComunasByRegion,
  getProvincia,
  getProvincias,
  getProvinciasByRegion,
  getRegion,
  getRegiones,
  searchComunas,
  territorioSource,
} from './territorio.js';
export type {
  Comuna,
  ComunaCode,
  Provincia,
  ProvinciaCode,
  Region,
  RegionCode,
  RegionOrder,
  TerritorioSource,
} from './types.js';
