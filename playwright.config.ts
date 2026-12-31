import { defineConfig } from '@playwright/test';

const port = 4390;

// Checks the built site under its real base path. Run `npm run build` first.
export default defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: { baseURL: `http://localhost:${port}/LondonDataService.docs/`, trace: 'off' },
  webServer: {
    // --ignore-lock keeps the server in the foreground, so Playwright can stop it.
    command: `npx astro preview --port ${port} --ignore-lock`,
    url: `http://localhost:${port}/LondonDataService.docs/`,
    reuseExistingServer: false,
  },
});
