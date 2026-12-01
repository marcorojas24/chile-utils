/**
 * Turns the official SUBDERE CUT table into the dataset shipped by
 * `@planofocal/chile-utils/territorio`. Shared by `fetch-cut.ts` (download + extract) and
 * `generate.ts` (TSV snapshot → JSON).
 */
import type { Cell } from './xls.ts';

/** Column headers of CUT_2018_v04.xls, in order. The extractor fails if they change. */
export const EXPECTED_HEADER = [
  'Código Región',
  'Nombre Región',
  'Abreviatura Región',
  'Código Provincia',
  'Nombre Provincia',
  'Código Comuna 2018',
  'Nombre Comuna',
] as const;

export interface SourceMeta {
  readonly name: string;
  readonly norm: string;
  readonly page: string;
  readonly url: string;
  readonly sha256: string;
  readonly lastModified: string;
  readonly retrievedAt: string;
}

/**
 * Normalized snapshot of the workbook: one line per entity, tab-separated, UTF-8 NFC.
 *   R <code> <name> <abbreviation>
 *   P <code> <name>
 *   C <code> <name>
 * Entities appear in the workbook's order. This is the reviewable, diff-friendly artifact
 * committed to the repo next to the XLS hash.
 */
export function sheetToTsv(sheet: readonly (readonly Cell[])[]): string {
  const [header, ...rows] = sheet;
  if (header === undefined || EXPECTED_HEADER.some((h, i) => String(header[i]).trim() !== h)) {
    throw new Error(`Unexpected header: ${JSON.stringify(header)}`);
  }
  const regiones = new Map<string, string>();
  const provincias = new Map<string, string>();
  const comunas: string[] = [];
  for (const row of rows) {
    const cells = row.map((c) => String(c).trim().normalize('NFC'));
    if (cells.every((c) => c === '')) continue;
    const [rc = '', rn = '', ra = '', pc = '', pn = '', cc = '', cn = ''] = cells;
    if ([rc, rn, ra, pc, pn, cc, cn].includes('')) {
      throw new Error(`Incomplete row: ${JSON.stringify(row)}`);
    }
    if (!regiones.has(rc)) regiones.set(rc, `R\t${rc}\t${rn}\t${ra}`);
    if (!provincias.has(pc)) provincias.set(pc, `P\t${pc}\t${pn}`);
    comunas.push(`C\t${cc}\t${cn}`);
  }
  return [...regiones.values(), ...provincias.values(), ...comunas].join('\n') + '\n';
}

export interface ComunaJson {
  readonly code: string;
  readonly name: string;
}
export interface ProvinciaJson {
  readonly code: string;
  readonly name: string;
  readonly comunas: readonly ComunaJson[];
}
export interface RegionJson {
  readonly code: string;
  readonly name: string;
  readonly abbreviation: string;
  readonly provincias: readonly ProvinciaJson[];
}
export interface TerritorioJson {
  readonly $comment: string;
  readonly source: SourceMeta;
  readonly regiones: readonly RegionJson[];
}

/** Builds the nested dataset, validating codes and hierarchy on the way. */
export function tsvToDataset(tsv: string, source: SourceMeta): TerritorioJson {
  const regiones: {
    code: string;
    name: string;
    abbreviation: string;
    provincias: ProvinciaJson[];
  }[] = [];
  const provincias = new Map<string, { code: string; name: string; comunas: ComunaJson[] }>();
  const seen = new Set<string>();
  for (const line of tsv.split('\n')) {
    if (line === '') continue;
    const [kind, code = '', name = '', abbreviation = ''] = line.split('\t');
    if (seen.has(`${kind}${code}`)) throw new Error(`Duplicate ${kind} ${code}`);
    seen.add(`${kind}${code}`);
    if (kind === 'R') {
      if (!/^\d{2}$/.test(code)) throw new Error(`Bad region code ${code}`);
      regiones.push({ code, name, abbreviation, provincias: [] });
    } else if (kind === 'P') {
      if (!/^\d{3}$/.test(code)) throw new Error(`Bad provincia code ${code}`);
      const region = regiones.find((r) => r.code === code.slice(0, 2));
      if (region === undefined) throw new Error(`Orphan provincia ${code}`);
      const provincia = { code, name, comunas: [] as ComunaJson[] };
      region.provincias.push(provincia);
      provincias.set(code, provincia);
    } else if (kind === 'C') {
      if (!/^\d{5}$/.test(code)) throw new Error(`Bad comuna code ${code}`);
      const provincia = provincias.get(code.slice(0, 3));
      if (provincia === undefined) throw new Error(`Orphan comuna ${code}`);
      provincia.comunas.push({ code, name });
    } else {
      throw new Error(`Unknown line: ${line}`);
    }
  }
  const byCode = <T extends { code: string }>(a: T, b: T) => a.code.localeCompare(b.code);
  regiones.sort(byCode);
  for (const r of regiones) {
    r.provincias.sort(byCode);
    for (const p of r.provincias) (p.comunas as ComunaJson[]).sort(byCode);
  }
  return {
    $comment: 'GENERATED FILE — do not edit. Source: scripts/territorio (see README there).',
    source,
    regiones,
  };
}
