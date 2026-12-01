/**
 * Regenerates packages/chile-utils/src/territorio/data/territorio.json from the committed
 * snapshot (cut.tsv + meta.json). Deterministic: same inputs, byte-identical output.
 *
 *   node scripts/territorio/generate.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { tsvToDataset, type SourceMeta } from './dataset.ts';

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const tsv = readFileSync(here('./cut.tsv'), 'utf8');
const meta = JSON.parse(readFileSync(here('./meta.json'), 'utf8')) as SourceMeta;
const dataset = tsvToDataset(tsv, meta);
const out = here('../../packages/chile-utils/src/territorio/data/territorio.json');
writeFileSync(out, JSON.stringify(dataset, null, 2) + '\n');
const comunas = dataset.regiones.flatMap((r) => r.provincias.flatMap((p) => p.comunas)).length;
console.log(`Wrote ${out}: ${dataset.regiones.length} regiones, ${comunas} comunas`);
