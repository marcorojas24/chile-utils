import data from './data/territorio.json' with { type: 'json' };
import { searchKey, wordsKey } from './normalize.js';
import type {
  Comuna,
  ComunaCode,
  Provincia,
  ProvinciaCode,
  Region,
  RegionCode,
  RegionOrder,
  TerritorioSource,
} from './types.js';

/** North-to-south order of the 16 regions (Arica y Parinacota → Magallanes). */
const GEOGRAPHIC_ORDER: readonly RegionCode[] = [
  '15',
  '01',
  '02',
  '03',
  '04',
  '05',
  '13',
  '06',
  '07',
  '16',
  '08',
  '09',
  '14',
  '10',
  '11',
  '12',
];

// ---------------------------------------------------------------------------------------
// Indexes, built once at module load from the generated dataset. Everything is frozen so
// consumers can never mutate shared state.
// ---------------------------------------------------------------------------------------

const regiones: Region[] = [];
const provincias: Provincia[] = [];
const comunas: Comuna[] = [];
const provinciasByRegion = new Map<RegionCode, readonly Provincia[]>();
const comunasByRegion = new Map<RegionCode, Comuna[]>();
const comunasByProvincia = new Map<ProvinciaCode, readonly Comuna[]>();
const regionByCode = new Map<RegionCode, Region>();
const provinciaByCode = new Map<ProvinciaCode, Provincia>();
const comunaByCode = new Map<ComunaCode, Comuna>();
const comunaByKey = new Map<string, Comuna>();
/** Precomputed [compact key, words key] per comuna, aligned with `comunas`. */
const comunaKeys: (readonly [string, string])[] = [];

for (const r of data.regiones) {
  const region: Region = Object.freeze({
    code: r.code,
    name: r.name,
    abbreviation: r.abbreviation,
  });
  regiones.push(region);
  regionByCode.set(region.code, region);
  const regionComunas: Comuna[] = [];
  const regionProvincias: Provincia[] = [];
  for (const p of r.provincias) {
    const provincia: Provincia = Object.freeze({ code: p.code, name: p.name, regionCode: r.code });
    provincias.push(provincia);
    regionProvincias.push(provincia);
    provinciaByCode.set(provincia.code, provincia);
    const provinciaComunas: Comuna[] = [];
    for (const c of p.comunas) {
      const comuna: Comuna = Object.freeze({
        code: c.code,
        name: c.name,
        provinciaCode: p.code,
        regionCode: r.code,
      });
      comunas.push(comuna);
      provinciaComunas.push(comuna);
      regionComunas.push(comuna);
      comunaByCode.set(comuna.code, comuna);
      comunaByKey.set(searchKey(comuna.name), comuna);
      comunaKeys.push([searchKey(comuna.name), wordsKey(comuna.name)]);
    }
    comunasByProvincia.set(p.code, Object.freeze(provinciaComunas));
  }
  provinciasByRegion.set(r.code, Object.freeze(regionProvincias));
  comunasByRegion.set(r.code, regionComunas);
}
for (const [code, list] of comunasByRegion)
  comunasByRegion.set(code, Object.freeze(list) as Comuna[]);

const regionesByCode = Object.freeze([...regiones]);
const regionesGeographic = Object.freeze(
  GEOGRAPHIC_ORDER.map((code) => regionByCode.get(code)).filter(
    (r): r is Region => r !== undefined,
  ),
);
const allProvincias = Object.freeze(provincias);
const allComunas = Object.freeze(comunas);
const EMPTY: readonly never[] = Object.freeze([]);

/** Where and when the dataset was obtained (official source, legal norm, SHA-256). */
export const territorioSource: TerritorioSource = Object.freeze({ ...data.source });

/** Accepts `"13"`, `13`, `"5"` → `"05"`; returns `undefined` for anything else. */
function normalizeCode(code: string | number, length: 2 | 3 | 5): string | undefined {
  const text =
    typeof code === 'number'
      ? Number.isInteger(code) && code >= 0
        ? String(code)
        : ''
      : code.trim();
  if (!/^\d+$/.test(text) || text.length > length) return undefined;
  return text.padStart(length, '0');
}

/**
 * The 16 regions of Chile.
 * @param options.order `'code'` (default) or `'geographic'` (north to south).
 */
export function getRegiones(options: { readonly order?: RegionOrder } = {}): readonly Region[] {
  return options.order === 'geographic' ? regionesGeographic : regionesByCode;
}

/** A region by CUT code (`"13"`, `13` or `"5"`), or `undefined`. */
export function getRegion(code: RegionCode | number): Region | undefined {
  const normalized = normalizeCode(code, 2);
  return normalized === undefined ? undefined : regionByCode.get(normalized);
}

/** Every provincia, ordered by CUT code. */
export function getProvincias(): readonly Provincia[] {
  return allProvincias;
}

/** A provincia by CUT code, or `undefined`. */
export function getProvincia(code: ProvinciaCode | number): Provincia | undefined {
  const normalized = normalizeCode(code, 3);
  return normalized === undefined ? undefined : provinciaByCode.get(normalized);
}

/** Provincias of a region, ordered by code. Empty for an unknown region. */
export function getProvinciasByRegion(regionCode: RegionCode | number): readonly Provincia[] {
  const normalized = normalizeCode(regionCode, 2);
  return (normalized === undefined ? undefined : provinciasByRegion.get(normalized)) ?? EMPTY;
}

/** Every comuna (346 at the time of the current dataset), ordered by CUT code. */
export function getComunas(): readonly Comuna[] {
  return allComunas;
}

/** Comunas of a region, ordered by code. Empty for an unknown region. */
export function getComunasByRegion(regionCode: RegionCode | number): readonly Comuna[] {
  const normalized = normalizeCode(regionCode, 2);
  return (normalized === undefined ? undefined : comunasByRegion.get(normalized)) ?? EMPTY;
}

/** Comunas of a provincia, ordered by code. Empty for an unknown provincia. */
export function getComunasByProvincia(provinciaCode: ProvinciaCode | number): readonly Comuna[] {
  const normalized = normalizeCode(provinciaCode, 3);
  return (normalized === undefined ? undefined : comunasByProvincia.get(normalized)) ?? EMPTY;
}

/** A comuna by CUT code (`"13101"`, `13101`, `"5101"` → Valparaíso), or `undefined`. */
export function getComuna(code: ComunaCode | number): Comuna | undefined {
  const normalized = normalizeCode(code, 5);
  return normalized === undefined ? undefined : comunaByCode.get(normalized);
}

/**
 * Finds one comuna by CUT code or by exact name, ignoring case, accents, spaces and
 * punctuation: `"nunoa"`, `"ÑUÑOA"`, `"13120"` and `13120` all return Ñuñoa.
 */
export function findComuna(nameOrCode: string | number): Comuna | undefined {
  if (typeof nameOrCode === 'number') return getComuna(nameOrCode);
  const text = nameOrCode.trim();
  if (/^\d+$/.test(text)) return getComuna(text);
  const key = searchKey(text);
  return key === '' ? undefined : comunaByKey.get(key);
}

/**
 * Ranked, accent-insensitive search for autocompletes: exact matches first, then names
 * starting with the query, then names containing it within or across whole words; ties
 * sorted alphabetically (es).
 */
export function searchComunas(
  query: string,
  options: { readonly limit?: number } = {},
): readonly Comuna[] {
  const key = searchKey(query);
  const words = wordsKey(query);
  if (key === '') return EMPTY;
  const limit = options.limit ?? 10;
  const scored: { comuna: Comuna; rank: number }[] = [];
  for (const [i, comuna] of allComunas.entries()) {
    const [k, w] = comunaKeys[i] ?? ['', ''];
    const rank = k === key ? 0 : k.startsWith(key) ? 1 : w.includes(words) ? 2 : -1;
    if (rank >= 0) scored.push({ comuna, rank });
  }
  scored.sort((a, b) => a.rank - b.rank || a.comuna.name.localeCompare(b.comuna.name, 'es'));
  return Object.freeze(scored.slice(0, Math.max(0, limit)).map((s) => s.comuna));
}
