import { fileURLToPath } from 'node:url';
import { defineProject } from 'vitest/config';

export default defineProject({
  resolve: {
    alias: [
      // The core is consumed from source: no build needed to test the adapter.
      {
        find: /^@planofocal\/chile-utils(\/.*)?$/,
        replacement: fileURLToPath(new URL('../chile-utils/src$1/index.ts', import.meta.url)),
      },
    ],
  },
  test: {
    name: 'nestjs-chile',
    include: ['test/**/*.test.ts'],
    environment: 'node',
    setupFiles: ['reflect-metadata'],
  },
});
