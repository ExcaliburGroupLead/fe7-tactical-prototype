import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";

const base = "http://127.0.0.1:5193";
const route = "/dev/level-design/wolfswood.html";
const server = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "--host", "127.0.0.1", "--port", "5193", "--strictPort"], { stdio: "pipe" });
let browser;
try {
  for (let n = 0; ; n++) {
    assert.equal(server.exitCode, null, "Vite did not start (port 5193 must be free)");
    if (n === 60) throw new Error("Timed out waiting for the development preview");
    if (await fetch(base + route).then(response => response.ok).catch(() => false)) break;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
  for (const [name, viewport, routeTiles] of [
    ["desktop", { width: 1100, height: 850 }, ["F6","H4"]],
    ["touch", { width: 390, height: 650 }, ["B4","C2","E2","G2","H4"]]
  ]) {
    const mobile = name === "touch";
    const context = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile });
    try {
      const page = await context.newPage(), errors = [];
      page.on("pageerror", err => errors.push(err.message));
      await page.addInitScript(() => {
        const key = "__test_preserved_campaign__";
        if (localStorage.getItem(key) === null) localStorage.setItem(key, "untouched");
        window.previewStorageAttempts = [];
        for (const method of ["setItem", "removeItem", "clear"]) {
          const original = Storage.prototype[method];
          Storage.prototype[method] = function (...args) {
            window.previewStorageAttempts.push([method, ...args]);
            return original.apply(this, args);
          };
        }
      });
      await page.goto(base + route);
      const board = page.locator("#board");
      await board.waitFor({ state: "visible" });
      const box = await board.boundingBox();
      assert.ok(box.x >= 0 && box.x + box.width <= viewport.width);
      const tile = coord => board.locator(`[data-tile="${coord}"]`);
      const status = page.getByRole("status");
      const wait = page.getByRole("button", { name: "Wait", exact: true });
      const inspect = page.getByRole("button", { name: "Inspect clearing", exact: true });
      const tap = element => mobile ? element.tap() : element.click();
      await tap(tile("B6"));
      assert.equal(await tile("C5").getAttribute("aria-disabled"), "true");
      await tap(tile("B5"));
      await tap(page.getByRole("button", { name: "Back", exact: true }));
      assert.match(await status.innerText(), /Scout at B6/);
      assert.equal(await inspect.isEnabled(), false);
      await tap(page.getByRole("button", { name: "Back", exact: true }));
      let scout = "B6";
      for (const [idx, coord] of routeTiles.entries()) {
        await tap(tile(scout));
        await tap(tile(coord));
        assert.match(await status.innerText(), new RegExp(`Turn ${idx + 1} · Scout at ${coord}`));
        scout = coord;
        if (idx < routeTiles.length - 1) await tap(wait);
      }
      assert.equal(await inspect.isEnabled(), true);
      assert.doesNotMatch(await status.innerText(), /inspected/);
      await tap(inspect);
      assert.equal(await status.innerText(), `Clearing inspected on turn ${routeTiles.length}.`);
      assert.equal(await inspect.isEnabled(), false);
      await tap(page.getByRole("button", { name: "Reset", exact: true }));
      assert.match(await status.innerText(), /Turn 1 · Scout at B6/);
      assert.deepEqual(await page.evaluate(() => window.previewStorageAttempts), []);
      await page.reload();
      await board.waitFor({ state: "visible" });
      assert.match(await status.innerText(), /Turn 1 · Scout at B6/);
      assert.deepEqual(await page.evaluate(() => Object.fromEntries(Object.entries(localStorage))), { __test_preserved_campaign__: "untouched" });
      assert.deepEqual(await page.evaluate(() => Object.fromEntries(Object.entries(sessionStorage))), {});
      assert.deepEqual(await page.evaluate(() => window.previewStorageAttempts), []);
      assert.deepEqual(errors, []);
      console.log(`PASS ${name}: ${routeTiles.length} turns, explicit Inspect, Back/Reset, no storage writes`);
    } finally {
      await context.close();
    }
  }
  console.log("Chromium", browser.version());
} finally {
  if (browser) await browser.close();
  server.kill();
}
