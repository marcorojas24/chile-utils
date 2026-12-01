/**
 * Downloads the official SUBDERE CUT workbook, verifies it and refreshes the snapshot
 * (cut.tsv + meta.json). Then run generate.ts. Used by .github/workflows/data-refresh.yml.
 *
 *   node scripts/territorio/fetch-cut.ts [--url <xls url>]
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { sheetToTsv, type SourceMeta } from './dataset.ts';
import { readXls } from './xls.ts';

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const previous = JSON.parse(readFileSync(here('./meta.json'), 'utf8')) as SourceMeta;
const urlFlag = process.argv.indexOf('--url');
const url = urlFlag === -1 ? previous.url : (process.argv[urlFlag + 1] ?? previous.url);

const res = await fetch(url, { headers: { 'user-agent': 'chile-utils-data-refresh' } });
if (!res.ok) throw new Error(`GET ${url} → ${res.status}`);
const bytes = new Uint8Array(await res.arrayBuffer());
const sha256 = createHash('sha256').update(bytes).digest('hex');

const [sheet] = readXls(bytes);
if (sheet === undefined) throw new Error('Workbook has no sheets');
writeFileSync(here('./cut.tsv'), sheetToTsv(sheet));

const lastModifiedHeader = res.headers.get('last-modified');
const meta: SourceMeta = {
  ...previous,
  url,
  sha256,
  lastModified:
    lastModifiedHeader === null
      ? previous.lastModified
      : new Date(lastModifiedHeader).toISOString().slice(0, 10),
  // Only bump retrievedAt when the content changed, so unchanged runs produce no diff.
  retrievedAt:
    sha256 === previous.sha256 ? previous.retrievedAt : new Date().toISOString().slice(0, 10),
};
writeFileSync(here('./meta.json'), JSON.stringify(meta, null, 2) + '\n');
console.log(sha256 === previous.sha256 ? 'Source unchanged.' : `Source changed: ${sha256}`);
