// SPDX-License-Identifier: LicenseRef-AllRightsReserved
// SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich

import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4192';
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.mjs',
  fullyParallel: true,
  forbidOnly: true,
  workers: process.env.CI ? 3 : 2,
  retries: 0,
  timeout: 45_000,
  expect: { timeout: 4_000 },
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL, locale: 'de-AT', timezoneId: 'Europe/Vienna', serviceWorkers: 'block',
    actionTimeout: 5_000, navigationTimeout: 12_000, screenshot: 'only-on-failure'
  },
  webServer: { command: 'node tests/server.mjs', url: baseURL, reuseExistingServer: false },
  projects: ['chromium', 'firefox', 'webkit'].map(browserName => ({ name: browserName, use: { browserName } }))
});
