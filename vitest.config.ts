import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Browser projects need Playwright browsers installed; opt in with VITEST_BROWSER=1.
    projects: [
      'packages/*/vitest.config.{ts,mts}',
      ...(process.env['VITEST_BROWSER'] === '1' ? ['packages/*/vitest.browser.config.ts'] : []),
    ],
    coverage: {
      provider: 'v8',
      include: ['packages/*/src/**/*.ts'],
      exclude: ['**/index.ts', '**/public-api.ts', '**/*.d.ts'],
      reporter: ['text', 'json-summary', 'lcov'],
      thresholds: {
        'packages/chile-utils/src/**': { statements: 95, branches: 95, functions: 95, lines: 95 },
        'packages/{ngx,nestjs}-chile/src/**': {
          statements: 90,
          branches: 90,
          functions: 90,
          lines: 90,
        },
      },
    },
  },
});
