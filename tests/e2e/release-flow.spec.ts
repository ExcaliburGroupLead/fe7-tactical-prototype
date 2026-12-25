import { expect, type Locator, type Page } from "@playwright/test";
import { test as base } from "./localChrome";
import { playTutorialGate } from "./prologueTutorial";
import { originalReleasePlans } from "./originalReleasePlans";
import type { OriginalPlannedOrder, OriginalTrialPlan } from "../helpers/originalTrialPlanner";
import type { OriginalCampaign } from "../../src/got-pov/originalCampaign";

const SAVE = "got-original:save:v1";
const TUTORIAL = "got-prologue:release:v1";
const LEGACY_KEYS = ["got-pov:save:v1", "got-prologue:save:v2", "got-prologue:save:v1", "got-pov:release:v1", "got-pov:fe7:v1"];
const activate = (control: Locator) => test.info().project.use.hasTouch ? control.tap() : control.click();
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const tile = (page: Page, x: number, y: number) => page.locator('.pov-tile[data-x="' + x + '"][data-y="' + y + '"]');
const screen = (page: Page, name: string) => expect(page.locator("body")).toHaveAttribute("data-pov-screen", name);
const idle = (page: Page) => expect(page.locator("body")).toHaveAttribute("data-pov-playback", "idle", { timeout: 15000 });
const rawSave = (page: Page) => page.evaluate(key => localStorage.getItem(key), SAVE);
const legacy = (page: Page) => page.evaluate(keys => keys.map(key => localStorage.getItem(key)), LEGACY_KEYS);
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
    if (await page.locator("#original-error").count()) await expect(page.locator("#original-error")).toBeEmpty();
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
  await screen(page, "briefing");
  if (trials) {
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

const campaign = async (page: Page): Promise<OriginalCampaign> => JSON.parse((await rawSave(page))!);
const unitTile = (page: Page, id: string) => page.locator(`#pov-board .pov-tile:has([data-unit-id="${id}"])`);

async function prepareOrder(page: Page, order: OriginalPlannedOrder) {
  await expect(page.locator("#pov-phase")).toHaveText(/^Player Phase/, { timeout: 15000 });
  await idle(page);
  await activate(unitTile(page, order.unitId));
  await expect(page.locator("body")).toHaveAttribute("data-pov-mode", "move");
  await activate(tile(page, order.to.x, order.to.y));
  await expect(page.locator("body")).toHaveAttribute("data-pov-mode", "command");
  if (order.action.type === "attack" || order.action.type === "staff") {
    if (order.action.type === "attack") await activate(page.locator("#original-attack"));
    await activate(page.locator(`#original-panel [data-item-id="${order.action.itemId}"]`));
    await expect(page.locator("body")).toHaveAttribute("data-pov-mode", order.action.type === "attack" ? "target" : "staff");
    await activate(unitTile(page, order.action.targetId));
    if (order.action.type === "attack") await expect(page.locator("body")).toHaveAttribute("data-pov-mode", "forecast");
  }
}

async function confirmOrder(page: Page, order: OriginalPlannedOrder) {
  if (order.action.type === "attack") await activate(page.locator("#pov-confirm-attack"));
  else if (order.action.type === "wait" || order.action.type === "seize") await activate(button(page, order.action.type === "wait" ? "Wait" : "Seize"));
  // Original staff targeting commits immediately. It does not use a custom
  // care confirmation, three-charge supply or separate healing formula.
  await idle(page);
}

async function playPlan(page: Page, plan: OriginalTrialPlan) {
  for (const order of plan.orders) {
    await prepareOrder(page, order);
    await confirmOrder(page, order);
  }
  // Ridge Patrol wins on a real enemy-phase counter, not the final player hit.
  await screen(page, "results");
  await expect(page.locator("#pov-original-result")).toHaveText("Victory");
  const saved = await campaign(page);
  expect(saved.stageIndex).toBe(plan.stageIndex);
  for (const unit of Object.values(saved.battle.units).filter(unit => unit.faction === "player")) expect(unit.stats.hp).toBeGreaterThan(0);
  await expect(page.locator("#pov-promotions")).toHaveCount(0);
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
      await activate(button(page, "Resume archived White Walker tutorial"));
      await screen(page, "prologue");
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

test("release completes the archived tutorial and three original-controller trials, preserving saves and retries", async ({ game: page }) => {
  test.setTimeout(600000);
  const old = await legacy(page);
  await expect(page.locator("#pov-continue")).toHaveCount(0);
  await start(page);
  await page.goto("/got-game.html?archive=prologue");
  await activate(button(page, "Resume archived White Walker tutorial"));
  await screen(page, "prologue");
  await playTutorial(page);
  expect(await legacy(page)).toEqual(old);
  await activate(button(page, "Start training encounter"));
  await expect(page.locator("body")).toHaveAttribute("data-pov-combat-model", "original");
  await playPlan(page, originalReleasePlans[0]);
  const first = await campaign(page);
  expect(first.gameId).toBe("got-original");
  expect(first.battle.log.some(line => /healed/.test(line))).toBe(true);
  expect(first.battle.log.some(line => /miss/.test(line))).toBe(true);
  await activate(page.locator("#pov-home"));
  await page.reload();
  await continueGame(page, "results");
  expect(await campaign(page)).toEqual(first);
  await activate(button(page, "Continue to Ridge Patrol"));
  await page.reload();
  await continueGame(page, "briefing");
  const secondStart = await campaign(page);
  expect(secondStart.stageIndex).toBe(1);
  expect(secondStart.battle.rngState).toBe(first.battle.rngState);
  await activate(button(page, "Start training encounter"));

  // Saving an original-controller movement preview retains its committed
  // origin, RNG and equipment rather than turning the ghost move into progress.
  const beforePreview = await campaign(page);
  await activate(unitTile(page, "lord"));
  await activate(tile(page, 1, 4));
  await activate(button(page, "Save game"));
  await page.reload();
  await continueGame(page, "battle");
  expect(await campaign(page)).toEqual(beforePreview);
  await expect(tile(page, 1, 5)).toHaveAttribute("aria-label", /Rowan/);
  await expect(tile(page, 1, 4)).not.toHaveAttribute("aria-label", /Rowan/);
  await playPlan(page, originalReleasePlans[1]);
  const second = await campaign(page);
  expect(second.battle.log.some(line => /critical/.test(line))).toBe(true);
  expect(second.battle.phase).toBe("enemy");
  await activate(button(page, "Replay from checkpoint"));
  await chooseDialog(page, "Cancel");
  expect(await campaign(page)).toEqual(second);
  await activate(button(page, "Replay from checkpoint"));
  await chooseDialog(page, "Confirm");
  await screen(page, "battle");
  expect((await campaign(page)).battle).toEqual(secondStart.battle);
  await playPlan(page, originalReleasePlans[1]);
  expect(await campaign(page)).toEqual(second);

  await activate(button(page, "Continue to Beacon Road"));
  await page.reload();
  await continueGame(page, "briefing");
  expect((await campaign(page)).stageIndex).toBe(2);
  await activate(button(page, "Start training encounter"));
  await playPlan(page, originalReleasePlans[2]);
  await expect(page.locator("#pov-campaign-complete")).toBeVisible();
  await expect(page.locator("#pov-campaign-complete")).toHaveText("All three trials complete. Your final battle state is saved.");
  await expect(page.locator("#pov-next-encounter")).toHaveCount(0);
  const finished = await campaign(page);
  await activate(button(page, "Save game"));
  await activate(page.locator("#pov-home"));
  await page.reload();
  await continueGame(page, "results");
  for (let repeat = 0; repeat < 2; repeat++) {
    await activate(button(page, "Load saved game"));
    expect(await campaign(page)).toEqual(finished);
    await expect(page.locator("#pov-campaign-complete")).toBeVisible();
    await expect(page.locator("#pov-campaign-complete")).toHaveText("All three trials complete. Your final battle state is saved.");
  }
  expect(await legacy(page)).toEqual(old);
  await page.screenshot({ path: test.info().outputPath("release-finished-original-company.png"), fullPage: true });
  await activate(page.locator("#pov-home"));
  await activate(page.locator("#pov-start-campaign"));
  await chooseDialog(page, "Cancel");
  await continueGame(page, "results");
  expect(await campaign(page)).toEqual(finished);
  await activate(page.locator("#pov-home"));
  await activate(page.locator("#pov-start-campaign"));
  await chooseDialog(page, "Confirm");
  await screen(page, "briefing");
  const fresh = await campaign(page);
  expect(fresh.stageIndex).toBe(0);
  expect(fresh.battle.rngState).toBe(7);
  expect(fresh.battle.units.knight.stats.hp).toBe(18);
  expect(await legacy(page)).toEqual(old);
});

test("release forecasts cancel without changing original movement, RNG or equipment", async ({ game: page }) => {
  await start(page, true);
  const plan = originalReleasePlans[0];
  for (const order of plan.orders.slice(0, 2)) {
    await prepareOrder(page, order); await confirmOrder(page, order);
  }
  const before = await rawSave(page);
  await prepareOrder(page, plan.orders[2]);
  await expect(page.locator("#pov-forecast")).not.toContainText("Final HP:");
  await expect(page.locator('#pov-forecast [data-stat="hit"] [data-side="attacker"]')).toHaveText(/\d+%/);
  await expect(page.locator('#pov-forecast [data-stat="crit"] [data-side="defender"]')).toHaveText(/\d+%/);
  await activate(page.locator("#pov-forecast-details summary"));
  await expect(page.locator('#pov-exchange-order [data-strike-role="counter"]')).toBeVisible();
  await activate(button(page, "Cancel attack"));
  for (let backs = 0; backs < 3; backs++) await activate(button(page, "Back"));
  await expect(page.locator("body")).toHaveAttribute("data-pov-mode", "idle");
  await expect(tile(page, 2, 4)).toHaveAttribute("aria-label", /Mara/);
  expect(await rawSave(page)).toBe(before);
  await page.reload();
  await continueGame(page, "battle");
  expect(await rawSave(page)).toBe(before);
});

test("original resolved counters, skip, Home interruption and reload never reroll or repeat combat", async ({ game: page }) => {
  test.setTimeout(180000);
  await start(page, true);
  const plan = originalReleasePlans[0];
  for (const order of plan.orders.slice(0, 2)) {
    await prepareOrder(page, order); await confirmOrder(page, order);
  }
  const motion = page.locator("#pov-reduced-motion");
  if (await motion.isChecked()) await activate(motion);
  await prepareOrder(page, plan.orders[2]);
  const counter = page.waitForFunction(() => {
    const scene = document.querySelector<HTMLElement>("#pov-combat");
    return scene?.dataset.busy === "true" && scene.dataset.strikeRole === "counter" ? {
      actor: document.querySelector("#pov-combat-actor-name")?.textContent,
      exchangeId: scene.dataset.exchangeId, locked: document.querySelector<HTMLElement>("#pov-view")?.inert
    } : false;
  }, undefined, { polling: "raf", timeout: 10000 });
  await activate(page.locator("#pov-confirm-attack"));
  const handle = await counter, reaction = await handle.jsonValue();
  await handle.dispose();
  if (!reaction) throw new Error("The original engine's resolved counter frame was not observed");
  expect(reaction.actor).toBe("Raider");
  expect(reaction.exchangeId).toBeTruthy();
  expect(reaction.locked).toBe(true);
  const resolved = await rawSave(page);
  expect((await campaign(page)).battle.log).toContain("Raider: miss to Mara.");
  await activate(page.locator("#pov-combat-skip"));
  await idle(page);
  expect(await rawSave(page)).toBe(resolved);
  await page.reload();
  await continueGame(page, "battle");
  expect(await rawSave(page)).toBe(resolved);

  await prepareOrder(page, plan.orders[3]);
  await activate(page.locator("#pov-confirm-attack"));
  await expect(page.locator("body")).toHaveAttribute("data-pov-playback", "playing");
  const interrupted = await rawSave(page);
  await activate(page.locator("#pov-home"));
  await continueGame(page, "battle");
  await idle(page);
  expect(await rawSave(page)).toBe(interrupted);
  // A subsequent action must not receive the canceled animation's callback.
  if (!(await motion.isChecked())) await activate(motion);
  for (const order of plan.orders.slice(4, 7)) {
    await prepareOrder(page, order); await confirmOrder(page, order);
  }
  await prepareOrder(page, plan.orders[7]);
  await activate(page.locator("#pov-forecast-details summary"));
  await expect(page.locator('#pov-exchange-order [data-strike-role="followup"]')).toBeVisible();
  await expect(page.locator('#pov-exchange-order [data-strike-role="counter"]')).toBeVisible();
  await confirmOrder(page, plan.orders[7]);
  const followup = await rawSave(page);
  await activate(button(page, "Load saved game"));
  await idle(page);
  expect(await rawSave(page)).toBe(followup);
});

test("release storage failures and corrupt data report recovery without replacing committed progress", async ({ game: page }) => {
  await start(page, true);
  await activate(button(page, "Save game"));
  const committed = await rawSave(page);
  const old = await legacy(page);
  const archived = "older interactive tutorial bytes";
  await page.evaluate(({key,value}) => localStorage.setItem(key,value), {key:TUTORIAL,value:archived});
  // Fault the isolated context's storage API, not the game's campaign state.
  await page.evaluate(() => { Storage.prototype.setItem = function () { throw new DOMException("Storage full", "QuotaExceededError"); }; });
  await activate(button(page, "Save game"));
  await expect(page.locator("#pov-save-error")).toContainText("did not accept");
  expect(await rawSave(page)).toBe(committed);
  await activate(page.locator("#pov-new"));
  await chooseDialog(page, "Confirm");
  await screen(page, "battle");
  expect(await rawSave(page)).toBe(committed);
  expect(await page.evaluate(key=>localStorage.getItem(key),TUTORIAL)).toBe(archived);
  await page.reload();
  await continueGame(page, "battle");
  await activate(button(page, "Save game"));
  await expect(page.locator("#pov-save-error")).toBeEmpty();
  expect(await legacy(page)).toEqual(old);
  await activate(page.locator("#pov-new")); await chooseDialog(page, "Confirm");
  await screen(page, "briefing");
  expect(await rawSave(page)).not.toBe(committed);
  expect((await campaign(page)).screen).toBe("briefing");
  expect(await page.evaluate(key=>localStorage.getItem(key),TUTORIAL)).toBe(archived);

  const broken = "{corrupt release checkpoint";
  // Only invalid bytes are supplied for this explicit recovery edge case.
  await page.evaluate(({ key, value }) => localStorage.setItem(key, value), { key: SAVE, value: broken });
  await page.reload();
  await activate(button(page, "Recover original save"));
  await screen(page, "recovery");
  expect(await rawSave(page)).toBe(broken);
  await activate(button(page, "Replace invalid save"));
  await chooseDialog(page, "Cancel");
  expect(await rawSave(page)).toBe(broken);
  await activate(button(page, "Replace invalid save"));
  await chooseDialog(page, "Confirm");
  await screen(page, "briefing");
  expect(await rawSave(page)).not.toBe(broken);
  expect(await legacy(page)).toEqual(old);
});

test("release standalone entry and keyboard map controls resume the same checkpoints", async ({ game: page }) => {
  const old = await legacy(page);
  // Source uses a release query; the packaged page also has a release build
  // marker. Both are actual player entry URLs, not a fabricated checkpoint.
  await page.goto(process.env.GOT_RELEASE_PACKAGE ? "/the-others-return.html?archive=1" : "/the-others-return.html?campaign=release&archive=1");
  await expect(page.locator("#asset-state")).toHaveText("The patrol is ready.", { timeout: 20000 });
  await expect(page.locator("#continue-tactical")).toHaveAttribute("href", "./got-game.html?encounter=1");
  await activate(page.locator("#begin"));
  await expect(page.locator("#advance")).toBeEnabled({ timeout: 15000 });
  await activate(page.locator("#advance"));
  await expect(page.locator("#passage-count")).toHaveText("2 / 28");
  const tutorial = await page.evaluate(key => localStorage.getItem(key), TUTORIAL);
  await page.goto("/got-game.html");
  await activate(button(page, "Resume archived White Walker tutorial"));
  await screen(page, "prologue");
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
  for (let y = from.y; y !== 5; y += y < 5 ? 1 : -1) await page.keyboard.press(y < 5 ? "ArrowDown" : "ArrowUp");
  await expect(tile(page, 1, 5)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("body")).toHaveAttribute("data-pov-mode", "move");
  await expect(tile(page, 1, 5)).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(tile(page, 1, 4)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("body")).toHaveAttribute("data-pov-mode", "command");
  await page.keyboard.press("Escape");
  await expect(page.locator("body")).toHaveAttribute("data-pov-mode", "move");
  await page.keyboard.press("Escape");
  await expect(page.locator("body")).toHaveAttribute("data-pov-mode", "idle");
  await expect(tile(page, 1, 5)).toHaveAttribute("aria-label", /Rowan/);
  expect(await rawSave(page)).toBe(committed);
  expect(await legacy(page)).toEqual(old);
});
