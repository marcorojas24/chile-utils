// Post-processes ng-packagr's output in dist/:
// - `publishConfig.directory` only makes sense at the package root (it tells pnpm to
//   publish `dist`), so it is dropped from the copied manifest.
// - `"type": "module"`: the build only ships ESM (.mjs) and the .d.ts typings must be read
//   as ESM too; newer ng-packagr versions emit this field themselves.
// - Relative specifiers in .d.ts files get an explicit `.js` extension so the typings also
//   resolve under `moduleResolution: node16/nodenext`, not only `bundler`. (ng-packagr 17
//   cannot bundle sources written with `.js` specifiers, so this is done after the build.)
import { readdir, readFile, writeFile } from 'node:fs/promises';

const dist = new URL('../dist/', import.meta.url);

const manifestUrl = new URL('package.json', dist);
const manifest = JSON.parse(await readFile(manifestUrl, 'utf8'));
delete manifest.publishConfig?.directory;
const { name, version, ...rest } = manifest;
await writeFile(
  manifestUrl,
  `${JSON.stringify({ name, version, type: 'module', ...rest }, null, 2)}\n`,
);

const RELATIVE_SPECIFIER = /(from\s+|import\s*\(\s*)(['"])(\.{1,2}\/[^'"]+?)(?<!\.js)\2/g;
for (const entry of await readdir(dist, { recursive: true })) {
  if (!entry.endsWith('.d.ts')) continue;
  const fileUrl = new URL(entry, dist);
  const source = await readFile(fileUrl, 'utf8');
  const fixed = source.replace(RELATIVE_SPECIFIER, '$1$2$3.js$2');
  if (fixed !== source) await writeFile(fileUrl, fixed);
}
