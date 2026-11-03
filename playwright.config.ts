import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const executablePath = process.env.FE7_CHROME_PATH ?? (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined);

export default defineConfig({
  testDir: "tests/e2e",
  // Keep the historical "prototype.spec 2.ts" outside the current UI suite.
  testMatch: "**/*.spec.ts",
  // The finite release has its own cross-browser projects/configuration.
  testIgnore: "**/release-*.spec.ts",
  timeout: 30_000,
  workers: 1,
  use: {
    baseURL: process.env.FE7_URL ?? "http://127.0.0.1:5173",
    trace: "retain-on-failure",
    reducedMotion: "reduce",
    launchOptions: {
      executablePath,
      args: ["--disable-dev-shm-usage"],
      env: { XDG_CONFIG_HOME: join(tmpdir(), "fe7-playwright-config"), XDG_CACHE_HOME: join(tmpdir(), "fe7-playwright-cache") }
    }
  },
  projects: [
    { name: "desktop", use: { browserName: "chromium", viewport: { width: 1280, height: 1000 } } },
    { name: "mobile-touch", use: { browserName: "chromium", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } }
  ],
  webServer: process.env.FE7_URL ? undefined : {
    command: "npm run dev -- --port 5173 --strictPort",
    url: "http://127.0.0.1:5173",
    reuseExistingServer: true,
    timeout: 20_000
  }
});
