import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    // localhost, pas 127.0.0.1 : l'API n'accepte que les origines de SOCKET_ALLOWED_ORIGINS
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:8080',
    browserName: 'chromium',
    headless: true,
  },
});
