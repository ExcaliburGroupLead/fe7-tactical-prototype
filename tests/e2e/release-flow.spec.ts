import { expect, type Locator, type Page } from "@playwright/test";
import { test as base } from "./localChrome";
import { playTutorialGate } from "./prologueTutorial";
import { releasePlans, type ReleaseMember, type ReleaseOrder, type ReleasePlan } from "./releasePlans";

const SAVE = "got-pov:fe7:v1";
const TUTORIAL = "got-prologue:release:v1";
const LEGACY_KEYS = ["got-pov:save:v1", "got-prologue:save:v2", "got-prologue:save:v1", "got-pov:release:v1"];
const activate = (control: Locator) => test.info().project.use.hasTouch ? control.tap() : control.click();
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const tile = (page: Page, x: number, y: number) => page.locator('.pov-tile[data-x="' + x + '"][data-y="' + y + '"]');
const screen = (page: Page, name: string) => expect(page.locator("body")).toHaveAttribute("data-pov-screen", name);
const idle = (page: Page) => expect(page.locator("body")).toHaveAttribute("data-pov-playback", "idle", { timeout: 15000 });
const rawSave = (page: Page) => page.evaluate(key => localStorage.getItem(key), SAVE);
const legacy = (page: Page) => page.evaluate(keys => keys.map(key => localStorage.getItem(key)), LEGACY_KEYS);
const member = (page: Page, id: ReleaseMember) => page.locator('#pov-party article[data-unit-id="' + id + '"]');
const noOverflow = (page: Page) => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

const test = base.extend<{ game: Page }>({
  game: async ({ page }, use) => {
    const errors: string[] = [], external: string[] = [], assets: string[] = [];
    const origin = new URL(test.info().project.use.baseURL ?? "http://127.0.0.1:5173").origin;
    page.on("pageerror", error => errors.push(error.message));
    page.on("request", request => {
      if (/^https?:/.test(request.url()) && new URL(request.url()).origin !== origin) external.push(request.url());
    });
    page.on("response", response => {
      if (response.status() >= 400 && /\.(js|css|png|webp)(\?|$)/i.test(response.url())) assets.push(response.status() + " " + response.url());
    });
    await page.goto("/got-game.html");
    await screen(page, "home");
    await expect(page.getByRole("heading", { name: "The Others Return", exact: true })).toBeVisible();
    if (test.info().project.use.hasTouch) {
      const points = await page.evaluate(() => navigator.maxTouchPoints);
      if (points > 0) expect(points).toBeGreaterThan(0);
      else {
        // Linux WPE WebKit reports maxTouchPoints=0 even with real emulated
        // touch enabled. Observe a trusted native input event instead of
        // treating that hardware-reporting API as the capability itself.
        const proof = page.evaluate(() => new Promise<{ trusted: boolean; touches: number; maxTouchPoints: number }>((resolve, reject) => {
          const listener = (event: TouchEvent) => {
            window.clearTimeout(timeout);
            resolve({ trusted: event.isTrusted, touches: event.touches.length, maxTouchPoints: navigator.maxTouchPoints });
          };
          const timeout = window.setTimeout(() => {
            document.removeEventListener("touchstart", listener, true);
            reject(new Error("No actual touch input was observed"));
          }, 5000);
          document.addEventListener("touchstart", listener, { once: true, capture: true });
        }));
        await page.getByRole("heading", { name: "The Others Return", exact: true }).tap();
        const observed = await proof;
        expect(observed.trusted).toBe(true);
        expect(observed.touches).toBeGreaterThan(0);
        await test.info().attach("native-touch-observation", { body: JSON.stringify(observed), contentType: "application/json" });
      }
    }
    await noOverflow(page);
    await use(page);
    expect(errors).toEqual([]);
    expect(external).toEqual([]);
    expect(assets).toEqual([]);
    await expect(page.locator("#pov-error")).toBeEmpty();
    await expect(page.locator("#pov-save-error")).toBeEmpty();
    await noOverflow(page);
  }
});

async function chooseDialog(page: Page, choice: "Confirm" | "Cancel") {
  const dialog = page.locator("#pov-dialog");
  await expect(dialog).toBeVisible();
  await activate(dialog.getByRole("button", { name: choice, exact: true }));
  await expect(dialog).not.toBeVisible();
}

async function start(page: Page, trials = false) {
  await activate(page.locator("#pov-start-campaign"));
  await screen(page, "prologue");
  if (trials) {
    await activate(page.locator("#pov-prologue"));
    await screen(page, "briefing");
    await activate(button(page, "Start training encounter"));
    await screen(page, "battle");
    await idle(page);
  }
}

async function continueGame(page: Page, destination: string) {
  await screen(page, "home");
  await activate(page.locator("#pov-continue"));
  await screen(page, destination);
}

async function position(page: Page, name: string) {
  const escaped = name.replace(/[.*+?^{}()|[\]\\$]/g, "\\$&");
  const target = page.locator("#pov-board .pov-tile").and(page.getByRole("button", {
    name: new RegExp(", " + escaped + ", \\d+/\\d+ HP")
  }));
  await expect(target).toHaveCount(1);
  return { x: Number(await target.getAttribute("data-x")), y: Number(await target.getAttribute("data-y")) };
}

async function prepareOrder(page: Page, plan: ReleasePlan, order: ReleaseOrder) {
  await expect(page.locator("#pov-phase")).toHaveText(/^Player Phase/, { timeout: 15000 });
  await idle(page);
  const [id, x, y, kind, targetId] = order;
  const from = await position(page, plan.names[id]);
  await activate(tile(page, from.x, from.y));
  await expect(page.locator("body")).toHaveAttribute("data-pov-mode", "move");
  await activate(tile(page, x, y));
  await expect(page.locator("body")).toHaveAttribute("data-pov-mode", "command");
  if (kind === "attack" || kind === "heal") {
    await activate(button(page, kind === "attack" ? "Attack" : "Provide care"));
    const target = await position(page, plan.names[targetId!]);
    await activate(tile(page, target.x, target.y));
    await expect(page.locator("body")).toHaveAttribute("data-pov-mode", kind === "attack" ? "attack-confirm" : "heal-confirm");
  } else if (kind === "interact") await activate(button(page, "Secure beacon"));
}

async function confirmOrder(page: Page, order: ReleaseOrder) {
  const label = ({ attack: "Confirm attack", heal: "Confirm care", interact: "Confirm objective", wait: "Wait" })[order[3]];
  await activate(button(page, label));
  await idle(page);
}

async function playPlan(page: Page, plan: ReleasePlan) {
  for (const order of plan.orders) {
    await prepareOrder(page, plan, order);
    await confirmOrder(page, order);
  }
  await screen(page, "results");
  await expect(page.locator("#pov-result").getByRole("heading", { name: "Victory", exact: true })).toBeVisible();
  for (const id of ["guard", "bow", "medic"] as const) {
    const hp = await member(page, id).locator('[data-stat="hp"]').innerText();
    expect(Number(hp.split("/")[0])).toBeGreaterThan(0);
  }
}

async function company(page: Page) {
  const state = {} as Record<ReleaseMember, { xp: string; className: string }>;
  for (const id of ["guard", "bow", "medic"] as const) state[id] = {
    xp: await member(page, id).locator('[data-stat="xp"]').innerText(),
    className: await member(page, id).locator("p").first().innerText()
  };
  return state;
}

async function playTutorial(page: Page) {
  const story = page.frameLocator("#pov-prologue-frame");
  await expect(story.locator("#asset-state")).toHaveText("The patrol is ready.", { timeout: 20000 });
  await activate(story.locator("#begin"));
  for (let passage = 1; passage <= 28; passage++) {
    await expect(story.locator("#passage-count")).toHaveText(passage + " / 28");
    if (passage === 9) {
      const saved = await page.evaluate(key => localStorage.getItem(key), TUTORIAL);
      await activate(page.locator("#pov-home"));
      await page.reload();
      await continueGame(page, "prologue");
      await expect(story.locator("#asset-state")).toHaveText("The patrol is ready.", { timeout: 20000 });
      await expect(story.locator("#passage-count")).toHaveText("9 / 28");
      expect(await page.evaluate(key => localStorage.getItem(key), TUTORIAL)).toBe(saved);
    }
    if (await playTutorialGate(page, passage - 1, false, TUTORIAL)) continue;
    await expect(story.locator("#advance")).toBeEnabled({ timeout: 15000 });
    await activate(story.locator("#advance"));
  }
  await expect(story.locator("#ending-overlay")).toBeVisible();
  const checkpoint = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), TUTORIAL);
  expect(checkpoint).toMatchObject({ schemaVersion: 2, passageIndex: 28,
    tutorialProgress: { approach: 2, clash: 1, endTurn: 1, escape: 1 } });
  await activate(story.locator("#continue-tactical"));
  await screen(page, "briefing");
}

test("release starts, completes the real tutorial and all three trials, and continues without duplicate progression", async ({ game: page }) => {
  test.setTimeout(600000);
  const old = await legacy(page);
  await expect(page.locator("#pov-continue")).toHaveCount(0);
  await start(page);
  await playTutorial(page);
  expect(await legacy(page)).toEqual(old);
  await activate(button(page, "Start training encounter"));
  await playPlan(page, releasePlans[0]);
  for (const label of ["Promote Shieldbearer to Veteran Foot Soldier", "Promote Bowhand to Marksman", "Promote Field Medic to Veteran Medic"]) {
    await activate(button(page, label));
  }
  const first = await company(page);
  expect(Object.values(first).every(row => Number(row.xp) >= 400)).toBe(true);
  await activate(page.locator("#pov-home"));
  await page.reload();
  await continueGame(page, "results");
  expect(await company(page)).toEqual(first);
  await activate(button(page, "Continue to Ridge Patrol"));
  await page.reload();
  await continueGame(page, "briefing");
  expect(await company(page)).toEqual(first);
  await expect(page.locator("#pov-campaign-progress")).toHaveAttribute("data-stage", "2");
  await activate(button(page, "Start training encounter"));

  // Save during an uncommitted preview: Continue restores the committed tile.
  await activate(tile(page, 1, 4));
  await activate(tile(page, 1, 3));
  await activate(button(page, "Save game"));
  await page.reload();
  await continueGame(page, "battle");
  await expect(tile(page, 1, 4)).toHaveAttribute("aria-label", /Shieldbearer/);
  await expect(tile(page, 1, 3)).not.toHaveAttribute("aria-label", /Shieldbearer/);
  await playPlan(page, releasePlans[1]);
  const second = await company(page);
  for (const id of ["guard", "bow", "medic"] as const) expect(Number(second[id].xp)).toBeGreaterThan(Number(first[id].xp));
  await activate(button(page, "Replay from checkpoint"));
  await chooseDialog(page, "Cancel");
  expect(await company(page)).toEqual(second);
  await activate(button(page, "Replay from checkpoint"));
  await chooseDialog(page, "Confirm");
  await screen(page, "battle");
  expect(await company(page)).toEqual(first);
  await playPlan(page, releasePlans[1]);
  expect(await company(page)).toEqual(second);
  await activate(button(page, "Continue to Beacon Road"));
  await page.reload();
  await continueGame(page, "briefing");
  await expect(page.locator("#pov-campaign-progress")).toHaveAttribute("data-stage", "3");
  await activate(button(page, "Start training encounter"));
  await playPlan(page, releasePlans[2]);
  await expect(page.locator("#pov-campaign-complete")).toBeVisible();
  await expect(page.locator("#pov-next-encounter")).toHaveCount(0);
  const finished = await company(page);
  await activate(button(page, "Save game"));
  await activate(page.locator("#pov-home"));
  await page.reload();
  await continueGame(page, "results");
  for (let repeat = 0; repeat < 2; repeat++) {
    await activate(button(page, "Load saved game"));
    expect(await company(page)).toEqual(finished);
    await expect(page.locator("#pov-campaign-complete")).toBeVisible();
  }
  expect(await legacy(page)).toEqual(old);
  await page.screenshot({ path: test.info().outputPath("release-finished-company.png"), fullPage: true });
  await activate(page.locator("#pov-home"));
  await activate(page.locator("#pov-start-campaign"));
  await chooseDialog(page, "Cancel");
  await continueGame(page, "results");
  expect(await company(page)).toEqual(finished);
  await activate(page.locator("#pov-home"));
  await activate(page.locator("#pov-start-campaign"));
  await chooseDialog(page, "Confirm");
  await screen(page, "prologue");
  const fresh = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), SAVE);
  expect(Object.values(fresh.party).map((entry: unknown) => (entry as { progression: { xp: number } }).progression.xp)).toEqual([300, 300, 300]);
  expect(await legacy(page)).toEqual(old);
});

test("release help, forecasts, criticals, reactions and interruption preserve the committed exchange", async ({ game: page }) => {
  test.setTimeout(180000);
  await activate(page.locator("#pov-help"));
  await expect(page.locator("#pov-help-dialog")).toContainText("four more attack speed");
  await activate(page.locator("#pov-help-close"));
  await start(page, true);
  await expect(page.locator("body")).toHaveAttribute("data-pov-combat-model", "fe7");
  const plan = releasePlans[0];
  const before = await rawSave(page);
  await prepareOrder(page, plan, plan.orders[0]);
  await expect(page.locator("#pov-forecast")).not.toContainText("Final HP:");
  await activate(page.locator("#pov-forecast-details summary"));
  await expect(page.locator('#pov-exchange-order [data-strike-role="initial"]')).toBeVisible();
  await expect(page.locator('#pov-exchange-order [data-strike-role="counter"]')).toBeVisible();
  // The counter is eligibility, not a promise: the default stream resolves
  // this opening as a critical defeat before the defender can act.
  await activate(button(page, "Cancel attack"));
  for (let backs = 0; backs < 3; backs++) await activate(button(page, "Back"));
  expect(await rawSave(page)).toBe(before);
  await expect(tile(page, 1, 4)).toHaveAttribute("aria-label", /Shieldbearer/);

  await activate(page.locator("#pov-reduced-motion"));
  await expect(page.locator("#pov-reduced-motion")).not.toBeChecked();
  await prepareOrder(page, plan, plan.orders[0]);
  await activate(button(page, "Confirm attack"));
  await expect(page.locator("body")).toHaveAttribute("data-pov-playback", "playing");
  const criticalCommit = await rawSave(page);
  const firstState = JSON.parse(criticalCommit!);
  expect(firstState.battle.units.find((unit: { id: string }) => unit.id === "foe-scout").hp).toBe(0);
  expect(firstState.battle.log.some((line: string) => /critical/i.test(line))).toBe(true);
  await activate(page.locator("#pov-combat-skip"));
  await idle(page);
  expect(await rawSave(page)).toBe(criticalCommit);
  await page.reload();
  await continueGame(page, "battle");
  expect(await rawSave(page)).toBe(criticalCommit);
  for (const order of plan.orders.slice(1, 3)) {
    await prepareOrder(page, plan, order);
    await confirmOrder(page, order);
  }
  await expect(page.locator("#pov-phase")).toHaveText(/^Player Phase · Turn 2/, { timeout: 15000 });

  // Home during an actual attack clears callbacks without rerolling or
  // consuming another weapon use when the committed checkpoint is continued.
  await prepareOrder(page, plan, plan.orders[3]);
  await activate(button(page, "Confirm attack"));
  await expect(page.locator("body")).toHaveAttribute("data-pov-playback", "playing");
  const interrupted = await rawSave(page);
  await activate(page.locator("#pov-home"));
  await continueGame(page, "battle");
  expect(await rawSave(page)).toBe(interrupted);
  for (const order of plan.orders.slice(4, 6)) {
    await prepareOrder(page, plan, order);
    await confirmOrder(page, order);
  }

  // Observe a genuinely resolved counter in the later leader exchange. The
  // first attack's critical cannot be replaced with a guaranteed counter.
  await prepareOrder(page, plan, plan.orders[6]);
  const counter = page.waitForFunction(() => {
    const scene = document.querySelector<HTMLElement>("#pov-combat");
    return scene?.dataset.busy === "true" && scene.dataset.strikeRole === "counter" ?
      { actor: document.querySelector("#pov-combat-actor-name")?.textContent, exchangeId: scene.dataset.exchangeId,
        locked: document.querySelector<HTMLElement>("#pov-view")?.inert } : false;
  }, undefined, { polling: "raf", timeout: 10000 });
  await activate(button(page, "Confirm attack"));
  const handle = await counter, reaction = await handle.jsonValue();
  await handle.dispose();
  if (!reaction) throw new Error("The resolved leader counterattack frame was not observed");
  expect(reaction.actor).toBe("Training Captain");
  expect(reaction.exchangeId).toBeTruthy();
  expect(reaction.locked).toBe(true);
  const committedCounter = await rawSave(page);
  await activate(page.locator("#pov-combat-skip"));
  await idle(page);
  expect(await rawSave(page)).toBe(committedCounter);

  await activate(page.locator("#pov-reduced-motion"));
  await expect(page.locator("#pov-reduced-motion")).toBeChecked();
  await prepareOrder(page, plan, plan.orders[7]);
  await activate(page.locator("#pov-forecast-details summary"));
  await expect(page.locator('#pov-exchange-order [data-strike-role="followup"]')).toBeVisible();
  await expect(page.locator('#pov-exchange-order [data-strike-role="counter"]')).toHaveCount(0);
  await expect(page.locator("#pov-forecast")).toContainText("No counterattack");
  await confirmOrder(page, plan.orders[7]);
  const afterFollowup = await rawSave(page);
  await activate(button(page, "Load saved game"));
  expect(await rawSave(page)).toBe(afterFollowup);
});

test("release storage failures and corrupt data report recovery without replacing committed progress", async ({ game: page }) => {
  await start(page, true);
  await activate(button(page, "Save game"));
  const committed = await rawSave(page);
  const old = await legacy(page);
  // Fault the isolated context's storage API, not the game's campaign state.
  await page.evaluate(() => { Storage.prototype.setItem = function () { throw new DOMException("Storage full", "QuotaExceededError"); }; });
  await activate(button(page, "Save game"));
  await expect(page.locator("#pov-save-error")).toContainText("did not accept");
  expect(await rawSave(page)).toBe(committed);
  await activate(page.locator("#pov-new"));
  await chooseDialog(page, "Confirm");
  await screen(page, "battle");
  expect(await rawSave(page)).toBe(committed);
  await page.reload();
  await continueGame(page, "battle");
  await activate(button(page, "Save game"));
  await expect(page.locator("#pov-save-error")).toBeEmpty();
  expect(await legacy(page)).toEqual(old);

  const broken = "{corrupt release checkpoint";
  // Only invalid bytes are supplied for this explicit recovery edge case.
  await page.evaluate(({ key, value }) => localStorage.setItem(key, value), { key: SAVE, value: broken });
  await page.reload();
  await screen(page, "recovery");
  expect(await rawSave(page)).toBe(broken);
  await activate(button(page, "Replace invalid save"));
  await chooseDialog(page, "Cancel");
  expect(await rawSave(page)).toBe(broken);
  await activate(button(page, "Replace invalid save"));
  await chooseDialog(page, "Confirm");
  await screen(page, "prologue");
  expect(await rawSave(page)).not.toBe(broken);
  expect(await legacy(page)).toEqual(old);
});

test("release standalone entry and keyboard map controls resume the same checkpoints", async ({ game: page }) => {
  const old = await legacy(page);
  // Source uses a release query; the packaged page also has a release build
  // marker. Both are actual player entry URLs, not a fabricated checkpoint.
  await page.goto(process.env.GOT_RELEASE_PACKAGE ? "/the-others-return.html" : "/the-others-return.html?campaign=release");
  await expect(page.locator("#asset-state")).toHaveText("The patrol is ready.", { timeout: 20000 });
  await expect(page.locator("#continue-tactical")).toHaveAttribute("href", "./got-game.html?encounter=1");
  await activate(page.locator("#begin"));
  await expect(page.locator("#advance")).toBeEnabled({ timeout: 15000 });
  await activate(page.locator("#advance"));
  await expect(page.locator("#passage-count")).toHaveText("2 / 28");
  const tutorial = await page.evaluate(key => localStorage.getItem(key), TUTORIAL);
  await page.goto("/got-game.html");
  await continueGame(page, "prologue");
  const story = page.frameLocator("#pov-prologue-frame");
  await expect(story.locator("#asset-state")).toHaveText("The patrol is ready.", { timeout: 20000 });
  await expect(story.locator("#passage-count")).toHaveText("2 / 28");
  expect(await page.evaluate(key => localStorage.getItem(key), TUTORIAL)).toBe(tutorial);
  await activate(page.locator("#pov-prologue"));
  await activate(button(page, "Start training encounter"));
  await screen(page, "battle");
  const committed = await rawSave(page);

  // Navigate from native Tab focus, without focus(), DOM-dispatched events or
  // direct calls to the game. Arrow keys move focus across actual map buttons.
  let onMap = false;
  for (let tabs = 0; tabs < 100 && !onMap; tabs++) {
    await page.keyboard.press("Tab");
    onMap = await page.evaluate(() => !!document.activeElement?.closest("#pov-board"));
  }
  expect(onMap).toBe(true);
  const from = await page.evaluate(() => ({
    x: Number(document.activeElement?.getAttribute("data-x")),
    y: Number(document.activeElement?.getAttribute("data-y"))
  }));
  for (let x = from.x; x !== 1; x += x < 1 ? 1 : -1) await page.keyboard.press(x < 1 ? "ArrowRight" : "ArrowLeft");
  for (let y = from.y; y !== 4; y += y < 4 ? 1 : -1) await page.keyboard.press(y < 4 ? "ArrowDown" : "ArrowUp");
  await expect(tile(page, 1, 4)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("body")).toHaveAttribute("data-pov-mode", "move");
  await expect(tile(page, 1, 4)).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(tile(page, 1, 3)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("body")).toHaveAttribute("data-pov-mode", "command");
  await page.keyboard.press("Escape");
  await expect(page.locator("body")).toHaveAttribute("data-pov-mode", "move");
  await page.keyboard.press("Escape");
  await expect(page.locator("body")).toHaveAttribute("data-pov-mode", "idle");
  await expect(tile(page, 1, 4)).toHaveAttribute("aria-label", /Shieldbearer/);
  expect(await rawSave(page)).toBe(committed);
  expect(await legacy(page)).toEqual(old);
});
