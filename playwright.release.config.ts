import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// On another machine, install browsers into Playwright's normal cache. The
// managed Linux task can select its workspace cache with PLAYWRIGHT_BROWSERS_PATH.
const chromiumPath = process.env.GOT_RELEASE_CHROME_PATH ?? process.env.FE7_CHROME_PATH ??
  (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined);
const baseURL = process.env.GOT_RELEASE_URL ?? process.env.FE7_URL ?? "http://127.0.0.1:5173";
const browserEnvironment = {
  XDG_CONFIG_HOME: join(tmpdir(), "got-release-browser-config"),
  XDG_CACHE_HOME: join(tmpdir(), "got-release-browser-cache")
};
const chromiumLaunch = { executablePath: chromiumPath, args: ["--disable-dev-shm-usage"], env: browserEnvironment };

export default defineConfig({
  testDir: "tests/e2e",
  testMatch: "**/release-*.spec.ts",
  // The portable release omits the old demo entry. Its populated-save bridge
  // is checked once on source; all release game flows run on the package too.
  testIgnore: process.env.GOT_RELEASE_PACKAGE ? "**/release-legacy.spec.ts" : undefined,
  timeout: 180_000,
  workers: 1,
  use: {
    baseURL,
    trace: "retain-on-failure",
    reducedMotion: "reduce",
    launchOptions: {
      env: browserEnvironment
    }
  },
  projects: [
    { name: "chromium-desktop", use: { browserName: "chromium", viewport: { width: 1280, height: 1000 }, launchOptions: chromiumLaunch } },
    { name: "chromium-touch", testIgnore: "**/release-legacy.spec.ts", use: { browserName: "chromium", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, launchOptions: chromiumLaunch } },
    { name: "firefox-desktop", testIgnore: "**/release-legacy.spec.ts", use: { browserName: "firefox", viewport: { width: 1280, height: 1000 } } },
    // These are Linux WebKit runs, including emulated touch. They do not verify
    // Safari, Finder/Gatekeeper, a physical Mac, or a physical mobile device.
    { name: "webkit-desktop", testIgnore: "**/release-legacy.spec.ts", use: { browserName: "webkit", viewport: { width: 1280, height: 1000 } } },
    { name: "webkit-touch", testIgnore: "**/release-legacy.spec.ts", use: { browserName: "webkit", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } }
  ],
  webServer: process.env.GOT_RELEASE_URL || process.env.FE7_URL ? undefined : {
    command: "npm run dev -- --port 5173 --strictPort",
    url: `${baseURL}/got-game.html`,
    reuseExistingServer: true,
    timeout: 20_000
  }
});
