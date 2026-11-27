import { defineConfig, devices } from '@playwright/test';

/**
 * Recorrido e2e contra el despliegue completo (`docker compose up --build -d`), ADR002 §12.
 * La URL se cambia con E2E_BASE_URL, p. ej. `E2E_BASE_URL=http://localhost:8081 npm run e2e`.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost',
    locale: 'es-CO',
    timezoneId: 'America/Bogota',
    trace: 'retain-on-failure',
    screenshot: 'on',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
