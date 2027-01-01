import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'pruebas/e2e',
  fullyParallel: true,
  // Las máquinas de GitHub son más lentas y no tienen tarjeta gráfica.
  timeout: process.env.CI ? 45_000 : 15_000,
  expect: { timeout: process.env.CI ? 10_000 : 3_000 },
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: 'http://localhost:4173', locale: 'es-PE' },
  webServer: { command: 'npm run build && npm run preview -- --port 4173 --strictPort', url: 'http://localhost:4173', reuseExistingServer: !process.env.CI },
  projects: [
    { name: 'computadora', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } } },
    { name: 'celular', use: { ...devices['Pixel 7'] } },
  ],
});
