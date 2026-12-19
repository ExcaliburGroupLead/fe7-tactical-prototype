import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";

const base = "http://127.0.0.1:5194";
const route = "/dev/level-design/winterfell.html";
const server = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "--host", "127.0.0.1", "--port", "5194", "--strictPort"], { stdio: "pipe" });
let browser;
try {
  for (let n = 0; ; n++) {
    assert.equal(server.exitCode, null, "Vite did not start (port 5194 must be free)");
    if (n === 60) throw new Error("Timed out waiting for the development preview");
    if (await fetch(base + route).then(response => response.ok).catch(() => false)) break;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
  const cases = [
    { mode: "keyboard", viewport: { width: 1100, height: 850 } },
    { mode: "touch", viewport: { width: 390, height: 650 } }
  ];
  for (const { mode, viewport } of cases) {
    const mobile = mode === "touch";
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
      const board = page.locator("#board"), status = page.getByRole("status");
      const tile = coord => board.locator(`[data-tile="${coord}"]`);
      const original = page.getByRole("button", { name: "A · Original", exact: true });
      const handhold = page.getByRole("button", { name: "B · Handhold", exact: true });
      const button = name => page.getByRole("button", { name, exact: true });
      const listen = button("Listen at window"), wait = button("Wait");
      const reset = button("Reset"), next = page.locator("#acknowledge");
      const input = async element => {
        if (mobile) await element.tap();
        else { await element.focus(); await page.keyboard.press("Enter"); }
      };
      const focused = async element => assert.equal(await element.evaluate(el => el === document.activeElement), true);
      await board.waitFor({ state: "visible" });
      const box = await board.boundingBox();
      assert.ok(box.x >= 0 && box.x + box.width <= viewport.width);
      assert.equal(await original.getAttribute("aria-pressed"), "true");
      if (!mobile) {
        await page.keyboard.press("Tab");
        await focused(original);
        await page.keyboard.press("Tab");
        await focused(handhold);
        await page.keyboard.press("Tab");
        await focused(tile("B7"));
      }

      for (const [layout, points] of [
        ["original", ["F6","E4","B2","G2","G1"]],
        ["handhold", ["D4","C2","G1"]]
      ]) {
        if (layout === "handhold") await input(handhold);
        assert.equal(await (layout === "original" ? original : handhold).getAttribute("aria-pressed"), "true");
        assert.match(await tile("D5").getAttribute("aria-label"), layout === "original" ? /wall/ : /climbable handhold/);
        assert.equal(await tile("D5").innerText(), layout === "original" ? "■" : "＋");
        assert.match(await status.innerText(), /Turn 1 · Bran at B7/);
        assert.equal(await listen.isEnabled(), false);
        assert.equal(await next.isVisible(), false);

        await input(tile("B7"));
        await input(tile("B6"));
        assert.equal(await listen.isEnabled(), false);
        await input(button("Back"));
        assert.match(await status.innerText(), /Turn 1 · Bran at B7/);
        if (!mobile) await focused(tile("B7"));
        await input(button("Back"));

        let bran = "B7";
        for (const [index, point] of points.entries()) {
          await input(tile(bran));
          if (layout === "handhold" && index === 0) {
            assert.equal(await tile("D5").getAttribute("aria-disabled"), "false");
            assert.match(await tile("D5").getAttribute("aria-label"), /reachable/);
          }
          await input(tile(point));
          bran = point;
          assert.match(await status.innerText(), new RegExp(`Turn ${index + 1} · Bran at ${point}`));
          assert.equal(await next.isVisible(), false);
          const command = index < points.length - 1 ? wait : listen;
          if (!mobile) await focused(command);
          if (command === wait) await input(wait);
        }

        await input(listen);
        assert.equal(await listen.isEnabled(), false);
        if (!mobile) await focused(next);
        for (const index of [1,2,3]) {
          assert.match(await page.locator("#exchange-heading").innerText(), new RegExp(`Exchange ${index} of 3`));
          assert.ok((await page.locator("#spoken").innerText()).trim());
          await input(next);
        }
        assert.equal(await next.isVisible(), false);
        assert.equal(await status.innerText(), `Climb complete on turn ${points.length}. Heard all 3 exchanges.`);
        if (!mobile) await focused(reset);
        console.log(`PASS ${mode} ${layout}: ${points.length} turns, explicit Listen + 3 exchanges`);
      }

      await input(reset);
      assert.match(await status.innerText(), /Turn 1 · Bran at B7/);
      assert.equal(await handhold.getAttribute("aria-pressed"), "true");
      await input(original);
      assert.match(await tile("D5").getAttribute("aria-label"), /wall/);
      assert.deepEqual(await page.evaluate(() => window.previewStorageAttempts), []);
      await page.reload();
      await board.waitFor({ state: "visible" });
      assert.equal(await original.getAttribute("aria-pressed"), "true");
      assert.match(await status.innerText(), /Turn 1 · Bran at B7/);
      assert.deepEqual(await page.evaluate(() => Object.fromEntries(Object.entries(localStorage))), { __test_preserved_campaign__: "untouched" });
      assert.deepEqual(await page.evaluate(() => Object.fromEntries(Object.entries(sessionStorage))), {});
      assert.deepEqual(await page.evaluate(() => window.previewStorageAttempts), []);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  }
  console.log("Chromium", browser.version());
} finally {
  if (browser) await browser.close();
  server.kill();
}
