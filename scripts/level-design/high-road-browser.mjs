import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";

const origin = "http://127.0.0.1:5197";
const server = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "--host", "127.0.0.1", "--port", "5197", "--strictPort"], { stdio: "ignore" });
let browser;
try {
  for (let i = 0; i < 80; i++) {
    if (server.exitCode !== null) throw new Error("Isolated preview could not start");
    if (await fetch(origin).then(r => r.ok, () => false)) break;
    if (i === 79) throw new Error("Isolated preview was not ready");
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
  const keyboardPage = await browser.newPage();
  try {
    await keyboardPage.goto(origin + "/dev/level-design/high-road.html");
    const status = keyboardPage.locator("#status");
    const tile = id => keyboardPage.locator(`[data-tile="${id}"]`);
    const focusKey = () => keyboardPage.evaluate(() => document.activeElement?.id || document.activeElement?.getAttribute("data-tile"));
    const key = name => keyboardPage.keyboard.press(name);
    const reach = async (id, via = "Tab") => {
      for (let i = 0; i < 85; i++) {
        if (await focusKey() === id) return;
        await key(via);
      }
      throw new Error(`Keyboard focus did not reach ${id}`);
    };
    const enter = async id => { await reach(id); await key("Enter"); };
    const move = async (from, to) => { await enter(from); await enter(to); };
    const wait = async (from, to) => {
      await move(from, to);
      assert.equal(await focusKey(), "wait");
      await key("Enter");
    };
    const atExit = async (name, count) => {
      assert.equal(await status.getAttribute("data-escaped"), String(count));
      assert.match(await status.innerText(), new RegExp(`${name} reached the east exit.*Choose Escape.*Back`, "i"));
      assert.equal(await focusKey(), "escape");
      assert.match(await tile("H3").getAttribute("aria-label"), new RegExp(`Exit, ${name}`, "i"));
      assert.match(await tile("H3").getAttribute("class"), /\bexit\b/);
    };
    const departed = async (count, next) => {
      assert.equal(await status.getAttribute("data-escaped"), String(count));
      assert.equal(await focusKey(), next);
      assert.equal(await tile("H3").getAttribute("aria-label"), "H3, Exit");
      assert.equal(await tile("H3").innerText(), "X");
    };
    await status.waitFor();
    await wait("C3", "F3");
    await wait("B3", "E3");
    await wait("B4", "D4");
    await move("F3", "H3");
    await atExit("Sword escort", 0);
    await reach("wait", "Shift+Tab");
    await reach("back", "Shift+Tab");
    await key("Enter");
    assert.equal(await status.getAttribute("data-escaped"), "0");
    assert.match(await tile("F3").getAttribute("aria-label"), /Sword escort/);
    await enter("H3");
    await atExit("Sword escort", 0);
    await key("Enter");
    await departed(1, "E3");
    await move("E3", "H3");
    await atExit("Traveler", 1);
    await key("Enter");
    await departed(2, "D4");
    await move("D4", "H3");
    await atExit("Bow escort", 2);
    await key("Enter");
    await departed(3, "reset");
    assert.equal(await status.getAttribute("data-outcome"), "escaped");
    assert.match(await tile("F2").getAttribute("aria-label"), /North raider/);
    console.log("PASS keyboard-only: ordinary Wait, explicit Escape cue/focus, tentative arrival and Back, one departure per activation, next unit and final Reset focus");
  } finally { await keyboardPage.close(); }
  for (const hasTouch of [false, true]) {
    const context = await browser.newContext({ hasTouch, viewport: hasTouch ? { width: 320, height: 640 } : { width: 1100, height: 850 } });
    await context.addInitScript(() => {
      if (!sessionStorage.getItem("review-fixture")) {
        localStorage.setItem("existing-save", "untouched");
        sessionStorage.setItem("review-fixture", "untouched");
      }
      const seen = [];
      for (const name of ["setItem", "removeItem", "clear"]) {
        const native = Storage.prototype[name];
        Storage.prototype[name] = function (...args) { seen.push(name); return native.apply(this, args); };
      }
      Object.assign(window, { highRoadStorageWrites: seen });
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const go = () => page.goto(origin + "/dev/level-design/high-road.html");
    await go();
    const status = page.locator("#status");
    await status.waitFor();
    const tap = loc => hasTouch ? loc.tap() : loc.click();
    const cmd = id => tap(page.locator("#" + id));
    const tile = id => page.locator(`[data-tile="${id}"]`);
    const move = async (from, to) => { await tap(tile(from)); await tap(tile(to)); };
    const wait = async (from, to) => { await move(from, to); await cmd("wait"); };
    const outcome = () => status.getAttribute("data-outcome");
    const escaped = () => status.getAttribute("data-escaped");

    assert.match(await page.locator("#play").innerText(), /Get Catelyn’s party to safety/i);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.equal(await page.locator("#escape").isDisabled(), true);
    assert.equal(await tile("A1").getAttribute("aria-disabled"), "true");

    // Real range-two bow support; a reachable preview is not committed by Back.
    await move("B4", "D4");
    await cmd("attack");
    assert.equal(await tile("F4").getAttribute("aria-disabled"), "false");
    await tap(tile("F4"));
    assert.match(await page.locator("#forecast").innerText(), /range 2.*no counter/i);
    await cmd("confirm");
    assert.match(await status.innerText(), /Bow escort (dealt|missed)/);
    await cmd("reset");

    // A committed movement alone isn't Escape; moving to the exit is tentative.
    await wait("C3", "F3");
    await wait("B3", "E3");
    await wait("B4", "D4");
    await move("F3", "H3");
    assert.equal(await escaped(), "0");
    assert.equal(await page.locator("#escape").isEnabled(), true);
    await cmd("back");
    assert.equal(await page.locator("#escape").isDisabled(), true);
    await tap(tile("H3"));
    await cmd("escape");
    assert.equal(await escaped(), "1");
    assert.equal(await outcome(), "in-progress");
    await move("E3", "H3");
    await cmd("escape");
    assert.equal(await escaped(), "2");
    assert.equal(await outcome(), "in-progress");
    await move("D4", "H3");
    await cmd("escape");
    assert.equal(await escaped(), "3");
    assert.equal(await outcome(), "escaped");
    assert.match(await tile("F2").getAttribute("aria-label"), /North raider/);
    assert.equal(await page.locator("#end").isDisabled(), true);

    await cmd("reset");
    // Deliberately leave a fragile party member beside the raider. Actual
    // enemy phases (not browser fixtures) produce the scenario defeat.
    await wait("B3", "E2");
    for (let i = 0; i < 8 && await outcome() === "in-progress"; i++) await cmd("end");
    assert.equal(await outcome(), "defeat");
    assert.equal(await escaped(), "0");
    assert.match(await status.innerText(), /Escape failed/);
    assert.equal(await page.locator("#end").isDisabled(), true);
    assert.deepEqual(await page.evaluate(() => ({
      writes: window.highRoadStorageWrites,
      local: localStorage.getItem("existing-save"),
      session: sessionStorage.getItem("review-fixture")
    })), { writes: [], local: "untouched", session: "untouched" });
    await page.reload();
    assert.equal(await outcome(), "in-progress");
    assert.equal(await escaped(), "0");
    assert.deepEqual(errors, []);
    console.log(`PASS ${hasTouch ? "320px emulated touch" : "desktop pointer"}: ranged forecast/attack, cancel, all three escapes, enemy-phase defeat, storage isolation`);
    await context.close();
  }
} finally {
  await browser?.close();
  server.kill();
}
