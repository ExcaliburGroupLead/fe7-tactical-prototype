import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";

const origin = "http://127.0.0.1:5197";
const server = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "--host", "127.0.0.1", "--port", "5197", "--strictPort"], { stdio: "ignore" });
let browser;
const forecastCase = async (page, activate, ranged = false) => {
  const tile = id => page.locator(`[data-tile="${id}"]`);
  const side = ranged ? ["B4", "D4", "F4"] : ["C3", "F3", "F2"];
  const expected = await page.evaluate(async ranged => {
    const { HighRoadEscape } = await import("/dev/level-design/high-road-scenario.ts");
    const { battle } = new HighRoadEscape();
    const [source, move, target] = ranged
      ? [{x:1,y:3}, {x:3,y:3}, {x:5,y:3}]
      : [{x:2,y:2}, {x:5,y:2}, {x:5,y:1}];
    battle.clickTile(source);
    battle.clickTile(move);
    const before = JSON.stringify(battle.state);
    battle.chooseWeapon(battle.state.units[battle.selectedId].equippedItemId);
    battle.clickTile(target);
    const f = battle.forecast();
    if (!f || JSON.stringify(battle.state) !== before) throw new Error("Independent engine preview mutated battle state");
    return f;
  }, ranged);
  const row = (name, f) => f.canCounter
    ? `${name}: ${f.damage} damage · ${f.hit}% hit · ${f.crit}% crit · ${f.attackCount} ${f.attackCount === 1 ? "strike" : "strikes"}`
    : `${name}: No counter`;
  const expectRows = async () => {
    const forecast = page.locator("#forecast");
    assert.equal(await forecast.isVisible(), true);
    assert.match(await forecast.innerText(), new RegExp(`Range ${ranged ? 2 : 1}`, "i"));
    assert.equal(expected.defender.canCounter, !ranged);
    assert.equal(await forecast.getByText(row(ranged ? "Road raider" : "North raider", expected.defender), { exact: true }).count(), 1, "Defender must show its own engine values or No counter");
    assert.equal(await forecast.getByText(row(ranged ? "Morrec" : "Bronn", expected.attacker), { exact: true }).count(), 1, "Attacker must show its own engine values");
    assert.equal(await page.locator("#confirm").isEnabled(), true);
    assert.equal(await tile(side[2]).getAttribute("aria-disabled"), "true");
    assert.match(await tile(side[2]).getAttribute("class"), /forecast-target/);
    for (const selector of ["#forecast p:nth-child(2)", "#forecast p:nth-child(3)", "#back", "#confirm"]) {
      const bounds = await page.locator(selector).boundingBox();
      const viewport = page.viewportSize();
      assert.ok(bounds && viewport && bounds.y >= 0 && bounds.y + bounds.height <= viewport.height, `${selector} outside viewport`);
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  };
  await activate(side[0], tile(side[0]));
  await activate(side[1], tile(side[1]));
  const readBoard = () => page.locator("#board button").evaluateAll(nodes =>
    nodes.map(n => [n.textContent, n.getAttribute("aria-label").split(/, (attack target|forecast defender)/)[0]]));
  const board = await readBoard();
  await activate("attack", page.locator("#attack"));
  await activate(side[2], tile(side[2]));
  await expectRows();
  assert.deepEqual(await readBoard(), board);
  assert.equal(await page.locator("#status").getAttribute("data-escaped"), "0");
  await activate("back", page.locator("#back"));
  assert.equal(await page.locator("#forecast").isHidden(), true);
  assert.equal(await page.locator("#confirm").isDisabled(), true);
  await activate(side[2], tile(side[2]));
  await expectRows();
  assert.deepEqual(await readBoard(), board);
};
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
        const active = await focusKey();
        await key(/^[A-Z]\d+$/.test(id) && /^[A-Z]\d+$/.test(active ?? "") ? "ArrowRight" : via);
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
    assert.equal(await keyboardPage.locator('#board button[tabindex="0"]').count(), 1);
    assert.equal(await tile("A1").isDisabled(), true);
    const initialStatus = await status.innerText();
    await tile("A1").evaluate(el => { el.click(); el.dispatchEvent(new MouseEvent("click", {bubbles:true})); });
    assert.equal(await status.innerText(), initialStatus);
    assert.match(await tile("B4").getAttribute("class"), /unit-support/);
    assert.match(await tile("B4").getAttribute("aria-label"), /Chapter support · Must escape/);
    assert.equal(await tile("B4").getAttribute("aria-disabled"), "false");
    assert.match(await keyboardPage.locator(".support-legend").innerText(), /Morrec · Chapter support · Must escape/);
    // A bow moved out of range has no legal target tiles. The UI tells
    // players to go Back; keyboard focus must actually reach that control.
    const boardSnapshot = () => keyboardPage.locator("#board button").evaluateAll(nodes =>
      nodes.map(n => [n.textContent, n.getAttribute("aria-label")]));
    const emptyBefore = await boardSnapshot();
    await move("B4", "C4");
    await enter("attack");
    assert.match(await status.innerText(), /No targets in weapon range.*Back/);
    assert.equal(await keyboardPage.locator("#board button:not(:disabled)").count(), 0);
    assert.equal(await focusKey(), "back", "Empty weapon range should focus the instructed Back control");
    await key("Enter");
    assert.equal(await keyboardPage.locator("#wait").isEnabled(), true);
    await enter("back");
    await enter("back");
    assert.deepEqual(await boardSnapshot(), emptyBefore, "Canceling empty-range selection must restore the original board");
    assert.equal(await status.getAttribute("data-escaped"), "0");
    assert.match(await status.innerText(), /Turn 1/);
    await forecastCase(keyboardPage, id => enter(id));
    assert.equal(await focusKey(), "confirm");
    await enter("reset");
    await forecastCase(keyboardPage, id => enter(id), true);
    await enter("reset");
    await wait("C3", "F3");
    await wait("B3", "E3");
    await wait("B4", "D4");
    await wait("A4", "C3");
    await move("F3", "H3");
    await atExit("Bronn", 0);
    await reach("wait", "Shift+Tab");
    await reach("back", "Shift+Tab");
    await key("Enter");
    assert.equal(await status.getAttribute("data-escaped"), "0");
    assert.match(await tile("F3").getAttribute("aria-label"), /Bronn/);
    await enter("H3");
    await atExit("Bronn", 0);
    await key("Enter");
    await departed(1, "C3");
    await move("C3", "H3");
    await atExit("Tyrion", 1);
    await key("Enter");
    await departed(2, "E3");
    await move("E3", "H3");
    await atExit("Catelyn", 2);
    await key("Enter");
    await departed(3, "D4");
    assert.equal(await status.getAttribute("data-outcome"), "in-progress");
    await move("D4", "H3");
    await atExit("Morrec", 3);
    await key("Enter");
    await departed(4, "reset");
    assert.equal(await status.getAttribute("data-outcome"), "escaped");
    assert.match(await tile("F2").getAttribute("aria-label"), /North raider/);
    console.log("PASS keyboard-only: two-sided melee forecast and no-counter bow, Back/reselect, ordinary Wait, explicit Escape cue/focus, tentative arrival and Back, one departure per activation, next unit and final Reset focus");
  } finally { await keyboardPage.close(); }
  for (const viewport of [{width:320,height:568},{width:844,height:390}]) {
    const page = await browser.newPage({ viewport, hasTouch: true });
    try {
      await page.goto(origin + "/dev/level-design/high-road.html");
      const picker = page.locator(".tactical-tile-picker");
      await picker.locator("summary").tap();
      const select = picker.locator("select"), choose = picker.getByRole("button", {name:"Select tile"});
      for(const loc of [select, choose]) { const box=await loc.boundingBox(); assert(box && box.height>=44 && box.width>=44); }
      await select.selectOption("C3"); await choose.tap();
      assert.match(await page.locator("#status").innerText(), /reachable tile/);
      await select.selectOption("F3"); await choose.tap();
      assert.equal(await page.locator("#wait").isEnabled(),true);
      await page.locator("#reset").tap();
      await forecastCase(page, (_, loc) => loc.tap());
      await page.locator("#reset").tap();
      await forecastCase(page, (_, loc) => loc.tap(), true);
      console.log(`PASS ${viewport.width}×${viewport.height}: visible two-sided forecast and controls`);
    } finally { await page.close(); }
  }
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

    await forecastCase(page, (_, loc) => tap(loc));
    await cmd("reset");
    // Explicit no-counter control, then commit the real range-two bow attack.
    await forecastCase(page, (_, loc) => tap(loc), true);
    await cmd("confirm");
    assert.match(await status.innerText(), /Morrec (dealt|missed)/);
    await cmd("reset");

    // A committed movement alone isn't Escape; moving to the exit is tentative.
    await wait("C3", "F3");
    await wait("B3", "E3");
    await wait("B4", "D4");
    await wait("A4", "C3");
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
    await move("C3", "H3");
    await cmd("escape");
    assert.equal(await escaped(), "3");
    assert.equal(await outcome(), "in-progress");
    await move("D4", "H3");
    await cmd("escape");
    assert.equal(await escaped(), "4");
    assert.equal(await outcome(), "escaped");
    assert.equal(await page.locator("#escape").isDisabled(), true);
    assert.match(await tile("F2").getAttribute("aria-label"), /North raider/);
    assert.equal(await page.locator("#end").isDisabled(), true);

    // Alternative route: actually engage both enemies, then let support
    // depart first and Catelyn last. Clearing the road must not win by rout.
    await cmd("reset");
    await move("C3", "F3");
    await cmd("attack"); await tap(tile("F2")); await cmd("confirm");
    await wait("B3", "E3");
    await move("B4", "D4");
    await cmd("attack"); await tap(tile("F4")); await cmd("confirm");
    await wait("A4", "C3");
    assert.equal(await outcome(), "in-progress");
    assert.equal(await escaped(), "0");
    assert.equal(await page.locator("#board .unit-enemy").count(), 0);
    for (const [index, from] of ["D4", "C3", "F3", "E3"].entries()) {
      await move(from, "H3"); await cmd("escape");
      assert.equal(await escaped(), String(index + 1));
      assert.equal(await outcome(), index === 3 ? "escaped" : "in-progress");
    }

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
    console.log(`PASS ${hasTouch ? "320px emulated touch" : "desktop pointer"}: both forecast sides, ranged attack, cancel, all four escapes, combat/rout is not victory, alternate departure order, enemy-phase defeat, storage isolation`);
    await context.close();
  }
} finally {
  await browser?.close();
  server.kill();
}
