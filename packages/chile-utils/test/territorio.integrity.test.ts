/**
 * Integrity of the generated dataset against the official source. Counts are not
 * hard-coded from memory: they come from the committed snapshot (scripts/territorio/cut.tsv),
 * which is itself verified against the SHA-256 recorded in meta.json when it is refreshed.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import data from '../src/territorio/data/territorio.json' with { type: 'json' };
import { searchKey } from '../src/territorio/normalize.js';
import {
  getComunas,
  getProvincias,
  getRegiones,
  territorioSource,
} from '../src/territorio/index.js';

const tsv = readFileSync(new URL('../../../scripts/territorio/cut.tsv', import.meta.url), 'utf8')
  .split('\n')
  .filter(Boolean)
  .map((l) => l.split('\t'));
const meta = JSON.parse(
  readFileSync(new URL('../../../scripts/territorio/meta.json', import.meta.url), 'utf8'),
) as Record<string, string>;
const count = (kind: string) => tsv.filter(([k]) => k === kind).length;

describe('territorio dataset integrity', () => {
  it('matches the official snapshot counts (16 regiones)', () => {
    expect(getRegiones()).toHaveLength(count('R'));
    expect(getRegiones()).toHaveLength(16);
    expect(getProvincias()).toHaveLength(count('P'));
    expect(getComunas()).toHaveLength(count('C'));
  });

  it('documents its source', () => {
    expect(territorioSource).toEqual(meta);
    expect(data.source).toEqual(meta);
    expect(territorioSource.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(territorioSource.url).toMatch(/^https:\/\/www\.subdere\.gov\.cl\//);
    expect(territorioSource.retrievedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('has unique, well-formed codes', () => {
    const codes = (list: readonly { code: string }[], pattern: RegExp) => {
      expect(new Set(list.map((x) => x.code)).size).toBe(list.length);
      for (const x of list) expect(x.code).toMatch(pattern);
    };
    codes(getRegiones(), /^\d{2}$/);
    codes(getProvincias(), /^\d{3}$/);
    codes(getComunas(), /^\d{5}$/);
  });

  it('has no orphans and consistent code prefixes', () => {
    const regionCodes = new Set(getRegiones().map((r) => r.code));
    const provinciaCodes = new Set(getProvincias().map((p) => p.code));
    for (const p of getProvincias()) {
      expect(regionCodes).toContain(p.regionCode);
      expect(p.code.startsWith(p.regionCode)).toBe(true);
    }
    for (const c of getComunas()) {
      expect(provinciaCodes).toContain(c.provinciaCode);
      expect(c.code.startsWith(c.provinciaCode)).toBe(true);
      expect(c.provinciaCode.startsWith(c.regionCode)).toBe(true);
    }
    // every region has provincias and every provincia has comunas
    for (const r of getRegiones())
      expect(getProvincias().some((p) => p.regionCode === r.code)).toBe(true);
    for (const p of getProvincias())
      expect(getComunas().some((c) => c.provinciaCode === p.code)).toBe(true);
  });

  it('has clean, unique names (also unique as search keys)', () => {
    for (const x of [...getRegiones(), ...getProvincias(), ...getComunas()]) {
      expect(x.name).toBe(x.name.trim());
      expect(x.name).toBe(x.name.normalize('NFC'));
      expect(x.name.length).toBeGreaterThan(0);
    }
    const keys = getComunas().map((c) => searchKey(c.name));
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('reproduces the snapshot line by line', () => {
    const expected = tsv
      .filter(([k]) => k === 'C')
      .map(([, code, name]) => `${code} ${name}`)
      .sort();
    expect(getComunas().map((c) => `${c.code} ${c.name}`)).toEqual(expected);
  });
});

describe('dataset pipeline (scripts/territorio)', () => {
  it('territorio.json is exactly what generate.ts produces from the snapshot', async () => {
    const { tsvToDataset } = await import('../../../scripts/territorio/dataset.ts');
    const snapshot = readFileSync(
      new URL('../../../scripts/territorio/cut.tsv', import.meta.url),
      'utf8',
    );
    expect(tsvToDataset(snapshot, meta as never)).toEqual(data);
  });

  it('sheetToTsv validates the header and extracts one line per entity', async () => {
    const { sheetToTsv, EXPECTED_HEADER } = await import('../../../scripts/territorio/dataset.ts');
    const sheet = [
      [...EXPECTED_HEADER],
      ['13', 'Metropolitana de Santiago', 'RM', '131', 'Santiago', '13101', ' Santiago '],
      ['13', 'Metropolitana de Santiago', 'RM', '131', 'Santiago', '13102', 'Cerrillos'],
      ['', '', '', '', '', '', ''],
    ];
    expect(sheetToTsv(sheet)).toBe(
      'R\t13\tMetropolitana de Santiago\tRM\nP\t131\tSantiago\nC\t13101\tSantiago\nC\t13102\tCerrillos\n',
    );
    expect(() => sheetToTsv([['Region', 'x']])).toThrow(/Unexpected header/);
    expect(() =>
      sheetToTsv([[...EXPECTED_HEADER], ['13', 'X', 'RM', '131', 'S', '', 'Y']]),
    ).toThrow(/Incomplete/);
  });

  it('tsvToDataset rejects orphans, duplicates and malformed codes', async () => {
    const { tsvToDataset } = await import('../../../scripts/territorio/dataset.ts');
    const m = meta as never;
    expect(() => tsvToDataset('P\t131\tSantiago\n', m)).toThrow(/Orphan provincia/);
    expect(() => tsvToDataset('R\t13\tRM\tRM\nC\t13101\tSantiago\n', m)).toThrow(/Orphan comuna/);
    expect(() => tsvToDataset('R\t13\tA\tB\nR\t13\tA\tB\n', m)).toThrow(/Duplicate/);
    expect(() => tsvToDataset('R\t1\tA\tB\n', m)).toThrow(/Bad region/);
    expect(() => tsvToDataset('X\t1\n', m)).toThrow(/Unknown line/);
  });
});
