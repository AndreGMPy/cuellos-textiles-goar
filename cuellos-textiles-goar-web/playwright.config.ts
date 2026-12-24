import { defineConfig } from '@playwright/test';
// Firefox se corre con: npx playwright install firefox && npx playwright test --project=firefox
export default defineConfig({
  testDir: 'pruebas/navegador', outputDir: 'pruebas/resultados', fullyParallel: true, workers: 6, timeout: 45_000, expect: { timeout: 8_000 }, reporter: 'line',
  use: { baseURL: 'http://localhost:4430', locale: 'es-MX', trace: 'off' },
  projects: [{ name: 'chrome', use: { channel: 'chrome' } }, { name: 'webkit', use: { browserName: 'webkit', launchOptions: { executablePath: process.env.RUTA_WEBKIT } } }, { name: 'firefox', use: { browserName: 'firefox' } }],
  webServer: { command: 'npx astro preview --port 4430', url: 'http://localhost:4430', reuseExistingServer: true },
});
