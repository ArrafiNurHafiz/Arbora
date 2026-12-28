import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  timeout: 60000,
  expect: { timeout: 10000 },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4198 --strictPort',
    url: 'http://127.0.0.1:4198',
  },
  use: {
    baseURL: 'http://127.0.0.1:4198',
    launchOptions: { args: ['--enable-unsafe-swiftshader', '--renderer-process-limit=2'] },
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
})
