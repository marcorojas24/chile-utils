/** Two-digit CUT region code, e.g. `"13"` (Metropolitana). */
export type RegionCode = string;
/** Three-digit CUT provincia code, e.g. `"131"`. */
export type ProvinciaCode = string;
/** Five-digit CUT comuna code, e.g. `"13101"` (Santiago). */
export type ComunaCode = string;

export interface Region {
  readonly code: RegionCode;
  /** Official name as published by SUBDERE, e.g. `"Metropolitana de Santiago"`. */
  readonly name: string;
  /** Official abbreviation (Decreto Exento N° 1.115 de 2018), e.g. `"RM"`. */
  readonly abbreviation: string;
}

export interface Provincia {
  readonly code: ProvinciaCode;
  readonly name: string;
  readonly regionCode: RegionCode;
}

export interface Comuna {
  readonly code: ComunaCode;
  readonly name: string;
  readonly provinciaCode: ProvinciaCode;
  readonly regionCode: RegionCode;
}

export interface TerritorioSource {
  readonly name: string;
  readonly norm: string;
  readonly page: string;
  readonly url: string;
  /** SHA-256 of the original workbook the dataset was generated from. */
  readonly sha256: string;
  readonly lastModified: string;
  readonly retrievedAt: string;
}

export type RegionOrder =
  /** By CUT code: 01, 02, ... 16. */
  | 'code'
  /** North to south, the order used on official maps and most forms. */
  | 'geographic';
