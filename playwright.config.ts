import { defineConfig } from '@playwright/test';

const externalUrl = process.env.FIZZBUZZ_BASE_URL;

export default defineConfig({
  testDir: './tests',
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: externalUrl ?? 'http://localhost:5000',
    extraHTTPHeaders: { Accept: 'application/json' },
  },
  webServer: externalUrl ? undefined : {
    command: 'node mock-server.cjs',
    port: 5000,
    reuseExistingServer: !process.env.CI,
  },
});