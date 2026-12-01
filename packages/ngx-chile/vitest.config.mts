import { fileURLToPath } from 'node:url';
import { defineProject } from 'vitest/config';

const here = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

// NGX_CHILE_TARGET=dist runs the suite against the AOT-linked build output
// (see scripts/link-dist.mjs) instead of the sources compiled in JIT mode.
const target =
  process.env['NGX_CHILE_TARGET'] === 'dist'
    ? here('dist-linked/index.mjs')
    : here('src/public-api.ts');

export default defineProject({
  resolve: {
    alias: [
      { find: /^@planofocal\/ngx-chile$/, replacement: target },
      // The core is consumed from source: no build needed to test the adapter.
      {
        find: /^@planofocal\/chile-utils(\/.*)?$/,
        replacement: here('../chile-utils/src$1/index.ts'),
      },
    ],
  },
  test: {
    name: 'ngx-chile',
    include: ['test/**/*.test.ts'],
    environment: 'jsdom',
    setupFiles: ['test/setup.ts'],
  },
});
