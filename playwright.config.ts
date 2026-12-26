import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  /** One browser at a time: the machine is shared (AGENTS.md). */
  workers: 1,
  use: {
    baseURL: 'http://localhost:4636',
    locale: 'fr-FR',
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  /** The production build on a port of its own, never a `make start` left running. */
  webServer: {
    command: 'npm run build && npx vite preview --port 4636 --strictPort',
    url: 'http://localhost:4636',
    reuseExistingServer: false,
    timeout: 180_000,
  },
})
