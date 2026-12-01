import { playwright } from '@vitest/browser-playwright';
import { defineProject } from 'vitest/config';

/**
 * Runs the Intl parity tests in real browsers so CLP/UF formatting is proven identical in
 * Node and in Chromium, Firefox and WebKit. Locally only Chromium is required:
 *   BROWSERS=chromium pnpm test:browser
 */
const browsers = (process.env['BROWSERS'] ?? 'chromium,firefox,webkit').split(',') as (
  'chromium' | 'firefox' | 'webkit'
)[];

export default defineProject({
  test: {
    name: 'chile-utils-browser',
    include: ['test/moneda.intl.test.ts', 'test/rut.property.test.ts'],
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(
        process.env['PW_CHROMIUM_PATH'] === undefined
          ? {}
          : { launchOptions: { executablePath: process.env['PW_CHROMIUM_PATH'] } },
      ),
      instances: browsers.map((browser) => ({ browser })),
    },
  },
});
