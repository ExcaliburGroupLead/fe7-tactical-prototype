import { expect, type Locator, type Page } from "@playwright/test";
import { test as base } from "./localChrome";
import { playTutorialGate, TUTORIAL_KEY } from "./prologueTutorial";

const SAVE_KEY = "got-pov:save:v1";
type Point = readonly [number, number];
type Member = "guard" | "bow" | "medic";

const test = base.extend<{ game: Page }>({
  game: async ({ page }, use) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto("/got-pov.html");
    await expect(page.getByRole("heading", { name: "GoT proof-of-value", exact: true })).toBeVisible();
    await expect(page.getByText("Prologue: The Others Return", { exact: true })).toBeVisible();
    await openMechanics(page);
    if (test.info().project.use.hasTouch) expect(await page.evaluate(() => navigator.maxTouchPoints)).toBeGreaterThan(0);
    await noOverflow(page);
    await use(page);
    expect(errors).toEqual([]);
    await expect(page.locator("#pov-error")).toBeEmpty();
    await expect(page.locator("#pov-save-error")).toBeEmpty();
    await noOverflow(page);
  }
});

const activate = (locator: Locator) => test.info().project.use.hasTouch ? locator.tap() : locator.click();
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const tile = (page: Page, [x, y]: Point) => page.locator(`.pov-tile[data-x="${x}"][data-y="${y}"]`);
const member = (page: Page, id: Member) => page.locator(`#pov-party article[data-unit-id="${id}"]`);
const stat = (page: Page, id: Member, key: string) => member(page, id).locator(`dd[data-stat="${key}"]`);
const screen = (page: Page, value: string) => expect(page.locator("body")).toHaveAttribute("data-pov-screen", value);
const mode = (page: Page, value: string) => expect(page.locator("body")).toHaveAttribute("data-pov-mode", value);
const noOverflow = (page: Page) => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
const rawSave = (page: Page) => page.evaluate(key => localStorage.getItem(key), SAVE_KEY);
const back = (page: Page) => activate(button(page, "Back"));

async function openMechanics(page: Page) {
  if (await page.locator("body").getAttribute("data-pov-screen") === "prologue") {
    await activate(button(page, "Open mechanics encounter"));
  }
}

async function dialogChoice(page: Page, choice: "Confirm" | "Cancel") {
  const dialog = page.locator("#pov-dialog");
  await expect(dialog).toBeVisible();
  await activate(dialog.getByRole("button", { name: choice, exact: true }));
  await expect(dialog).not.toBeVisible();
}

async function playerTurn(page: Page, turn: number) {
  await screen(page, "battle");
  await expect(page.locator("#pov-phase")).toHaveText(`Player Phase · Turn ${turn}/20`, { timeout: 10000 });
  await expect(page.locator("body")).toHaveAttribute("data-pov-playback", "idle", { timeout: 12000 });
  await mode(page, "idle");
}

async function chooseDestination(page: Page, from: Point, to: Point) {
  await expect(page.locator("body")).toHaveAttribute("data-pov-playback", "idle", { timeout: 12000 });
  await activate(tile(page, from));
  await mode(page, "move");
  await activate(tile(page, to));
  await mode(page, "command");
}

async function attack(page: Page, from: Point, to: Point, target: Point, damage: number, remainingHp: number) {
  await chooseDestination(page, from, to);
  await activate(button(page, "Attack"));
  await activate(tile(page, target));
  await mode(page, "attack-confirm");
  await expect(page.locator("#pov-forecast-damage")).toHaveText(String(damage));
  await expect(page.locator("#pov-forecast-after")).toHaveText(String(remainingHp));
  await activate(button(page, "Confirm attack"));
  if (remainingHp > 0) await expect(tile(page, target)).toHaveAttribute("aria-label", new RegExp(`, ${remainingHp}/\\d+ HP`));
  else await expect(tile(page, target)).not.toHaveAttribute("aria-label", / HP/);
}

async function careerXp(page: Page, values: Record<Member, number>, level: number) {
  for (const id of ["guard", "bow", "medic"] as const) {
    await expect(stat(page, id, "xp")).toHaveText(String(values[id]));
    await expect(stat(page, id, "level")).toHaveText(String(level));
  }
}

async function partySnapshot(page: Page) {
  const result: Record<string, string[]> = {};
  for (const id of ["guard", "bow", "medic"] as const) result[id] = await member(page, id).locator("dd[data-stat]").allTextContents();
  return result;
}

async function completeMission(page: Page, resetCampaign = true) {
  await activate(button(page, "Start training encounter"));
  await playerTurn(page, 1);
  await careerXp(page, { guard: 300, bow: 300, medic: 300 }, 4);

  // Movement is still a preview. Both Back and loading a committed save must
  // restore the original tile rather than persist an unconfirmed destination.
  await chooseDestination(page, [1, 4], [4, 4]);
  await expect(tile(page, [4, 4])).toHaveAttribute("aria-label", /Shieldbearer/);
  await back(page);
  await mode(page, "move");
  await expect(tile(page, [1, 4])).toHaveAttribute("aria-label", /Shieldbearer/);
  await activate(tile(page, [4, 4]));
  await activate(button(page, "Save game"));
  await expect(page.locator("#pov-status")).toContainText("Pending movement and menus were not saved");
  await activate(button(page, "Load saved game"));
  await playerTurn(page, 1);
  await expect(tile(page, [1, 4])).toHaveAttribute("aria-label", /Shieldbearer/);

  await chooseDestination(page, [1, 5], [1, 5]);
  await expect(page.locator("#pov-panel")).toContainText("Care supplies: 3");
  await activate(button(page, "Provide care"));
  await activate(tile(page, [1, 4]));
  await mode(page, "heal-confirm");
  await expect(page.locator("#pov-panel")).toContainText("Restore 4 HP");
  await back(page);
  await expect(stat(page, "guard", "hp")).toHaveText("20/24");
  await expect(stat(page, "medic", "pending")).toHaveText("0");
  await activate(tile(page, [1, 4]));
  await activate(button(page, "Confirm care"));
  await expect(stat(page, "guard", "hp")).toHaveText("24/24");
  await expect(stat(page, "medic", "pending")).toHaveText("15");
  await expect(stat(page, "medic", "xp")).toHaveText("300");
  await attack(page, [1, 4], [4, 4], [5, 4], 7, 7);
  await attack(page, [0, 5], [3, 5], [5, 4], 7, 0);
  await playerTurn(page, 2);
  await expect(stat(page, "bow", "hp")).toHaveText("11/19");
  await expect(page.locator("#pov-log")).toContainText("Training Bow dealt 8 damage to Bowhand");

  await activate(button(page, "Save game"));
  await expect(page.locator("#pov-status")).toHaveText("Saved locally.");
  const midMission = await partySnapshot(page);
  await page.reload();
  await playerTurn(page, 2);
  expect(await partySnapshot(page)).toEqual(midMission);
  await activate(button(page, "Load saved game"));
  expect(await partySnapshot(page)).toEqual(midMission);
  await expect(tile(page, [5, 5])).toHaveAttribute("aria-label", /Training Bow, 12\/12 HP/);

  await attack(page, [3, 5], [3, 5], [5, 5], 8, 4);
  await attack(page, [4, 4], [5, 4], [5, 5], 4, 0);
  await chooseDestination(page, [1, 5], [3, 4]);
  await expect(page.locator("#pov-panel")).toContainText("Care supplies: 2");
  await activate(button(page, "Provide care"));
  await activate(tile(page, [3, 5]));
  await expect(page.locator("#pov-panel")).toContainText("Restore 8 HP");
  await activate(button(page, "Confirm care"));
  await playerTurn(page, 3);
  await expect(stat(page, "bow", "hp")).toHaveText("19/19");

  await attack(page, [5, 4], [6, 2], [6, 1], 5, 15);
  await attack(page, [3, 5], [4, 2], [6, 1], 5, 10);
  await chooseDestination(page, [3, 4], [5, 2]);
  await expect(page.locator("#pov-panel")).toContainText("Care supplies: 1");
  await activate(button(page, "Wait"));
  await playerTurn(page, 4);
  await expect(stat(page, "guard", "hp")).toHaveText("21/24");
  await careerXp(page, { guard: 300, bow: 300, medic: 300 }, 4);
  await expect(page.locator("#pov-promotions")).toHaveCount(0);

  await attack(page, [6, 2], [6, 2], [6, 1], 5, 5);
  await attack(page, [4, 2], [4, 2], [6, 1], 5, 0);
  await chooseDestination(page, [5, 2], [5, 1]);
  await activate(button(page, "Secure beacon"));
  await mode(page, "interact-confirm");
  await back(page);
  await screen(page, "battle");
  await expect(stat(page, "medic", "pending")).toHaveText("30");
  await activate(button(page, "Secure beacon"));
  await activate(button(page, "Confirm objective"));
  await screen(page, "results");
  await expect(page.locator("#pov-result").getByRole("heading", { name: "Victory", exact: true })).toBeVisible();
  await careerXp(page, { guard: 460, bow: 475, medic: 455 }, 5);
  for (const [id, xp] of [["guard", 160], ["bow", 175], ["medic", 155]] as const) await expect(stat(page, id, "pending")).toHaveText(String(xp));

  await activate(button(page, "Save game"));
  await page.reload();
  await screen(page, "results");
  for (let load = 0; load < 2; load++) {
    await activate(button(page, "Load saved game"));
    await careerXp(page, { guard: 460, bow: 475, medic: 455 }, 5);
  }
  await activate(button(page, "Promote Shieldbearer to Veteran Foot Soldier"));
  await expect(member(page, "guard")).toContainText("Veteran Foot Soldier");
  await expect(button(page, "Promote Shieldbearer to Veteran Foot Soldier")).toHaveCount(0);
  await careerXp(page, { guard: 460, bow: 475, medic: 455 }, 5);
  await activate(button(page, "Save game"));
  await page.reload();
  await screen(page, "results");
  await expect(member(page, "guard")).toContainText("Veteran Foot Soldier");
  await careerXp(page, { guard: 460, bow: 475, medic: 455 }, 5);
  await page.screenshot({ path: test.info().outputPath("neutral-victory.png"), fullPage: true });

  if (resetCampaign) {
    await activate(button(page, "New campaign"));
    await dialogChoice(page, "Cancel");
    await screen(page, "results");
    await expect(stat(page, "guard", "xp")).toHaveText("460");
    await activate(button(page, "New campaign"));
    await dialogChoice(page, "Confirm");
    await screen(page, "prologue");
    await openMechanics(page);
    await screen(page, "briefing");
    await careerXp(page, { guard: 300, bow: 300, medic: 300 }, 4);
  }
}

test("neutral mission earns XP through care, combat and victory, then saves and promotes exactly once", async ({ game: page }) => {
  test.setTimeout(120_000);
  await completeMission(page);
});

test("full opening continues into a real victory, saved progression and replay without duplicating rewards", async ({ page }) => {
  // The authored 28 passages include about 47 seconds of minimum choreography.
  // Keep those real waits and then play the complete encounter through input.
  test.setTimeout(240_000);
  const errors: string[] = [];
  const externalRequests: string[] = [];
  const assetFailures: string[] = [];
  const origin = new URL(test.info().project.use.baseURL ?? "http://127.0.0.1:5173").origin;
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => {
    if (/^https?:/.test(request.url()) && new URL(request.url()).origin !== origin) externalRequests.push(request.url());
  });
  page.on("response", response => {
    if (response.status() >= 400 && /\.(png|jpe?g|webp|js|css)(\?|$)/i.test(response.url())) assetFailures.push(`${response.status()} ${response.url()}`);
  });
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    return !["http:", "https:"].includes(url.protocol) || url.origin === origin ? route.continue() : route.abort();
  });
  await page.goto("/got-pov.html");
  await screen(page, "prologue");
  if (test.info().project.use.hasTouch) expect(await page.evaluate(() => navigator.maxTouchPoints)).toBeGreaterThan(0);
  const story = page.frameLocator("#pov-prologue-frame");
  await expect(story.locator("#asset-state")).toHaveText("The patrol is ready.", { timeout: 20000 });
  await expect(story.locator("#resource-error")).not.toBeVisible();
  await expect(story.locator("#prologue-canvas canvas")).toBeVisible();
  await expect.poll(() => story.locator("body").evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await noOverflow(page);
  await page.screenshot({ path: test.info().outputPath("prologue-title.png"), fullPage: true });
  await activate(story.locator("#begin"));
  for (let passage = 1; passage <= 28; passage++) {
    await expect(story.locator("#passage-count")).toHaveText(`${passage} / 28`);
    // End-phase confirmation advances directly to the authored enemy response.
    if (await playTutorialGate(page, passage - 1, true)) continue;
    await expect(story.locator("#advance")).toBeEnabled({ timeout: 15000 });
    if (passage === 16) {
      await expect(story.locator("body")).toHaveAttribute("data-stage", "challenge");
      await story.locator("#prologue-canvas").screenshot({ path: test.info().outputPath("white-walker-encounter.png") });
    }
    await activate(story.locator("#advance"));
  }
  await expect(story.locator("body")).toHaveAttribute("data-stage", "ending");
  await expect(story.locator("#ending-overlay")).toBeVisible();
  await expect(story.locator(".fates")).toContainText("Escaped");
  await expect(story.locator(".fates")).toContainText("Fallen");
  await expect(story.locator(".fates")).toContainText("Lost");
  const finished = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), TUTORIAL_KEY);
  expect(finished).toMatchObject({ schemaVersion: 2, contentVersion: "others-return-bcb7860", tutorialVersion: "forest-tutorial-v1", passageIndex: 28,
    tutorialProgress: { approach: 2, clash: 1, endTurn: 1, escape: 1 } });
  // Reload the actual completed checkpoint before handing off, without a skip
  // or a fabricated completion message.
  await page.reload();
  await screen(page, "prologue");
  await expect(story.locator("#asset-state")).toHaveText("The patrol is ready.", { timeout: 20000 });
  await expect(story.locator("body")).toHaveAttribute("data-stage", "ending");
  await expect(story.locator("#prologue-save-status")).toContainText("restored");
  await activate(story.locator("#continue-tactical"));
  await screen(page, "briefing");
  await expect(page.locator("#pov-prologue-frame")).toHaveCount(0);
  await expect(page.locator("#pov-status")).toContainText("Prologue complete");
  // The standalone route must use its real ending link to enter the encounter
  // directly instead of trapping the reader in the saved ending a second time.
  await page.goto("/the-others-return.html");
  await expect(page.locator("#asset-state")).toHaveText("The patrol is ready.", { timeout: 20000 });
  await expect(page.locator("body")).toHaveAttribute("data-stage", "ending");
  await expect(page.locator("#continue-tactical")).toHaveAttribute("href", "./got-pov.html?encounter=1");
  await activate(page.locator("#continue-tactical"));
  await screen(page, "briefing");
  await expect(page).toHaveURL(url => url.pathname.endsWith("/got-pov.html") && !url.searchParams.has("encounter"));
  await expect(page.locator("#pov-prologue-frame")).toHaveCount(0);
  await completeMission(page, false);

  // Replaying the opening after victory must leave the real tactical save and
  // its once-applied reward/promotion checkpoint intact.
  const victorySave = await rawSave(page);
  await activate(button(page, "View prologue"));
  await screen(page, "prologue");
  await expect(story.locator("#asset-state")).toHaveText("The patrol is ready.", { timeout: 20000 });
  await expect(story.locator("body")).toHaveAttribute("data-stage", "ending");
  await activate(story.locator("#replay"));
  await expect(story.locator("#passage-count")).toHaveText("1 / 28");
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), TUTORIAL_KEY)).toMatchObject({
    passageIndex: 0, tutorialProgress: { approach: 0, clash: 0, endTurn: 0, escape: 0 }
  });
  expect(await rawSave(page)).toBe(victorySave);
  await activate(button(page, "Return to encounter"));
  await screen(page, "results");
  await careerXp(page, { guard: 460, bow: 475, medic: 455 }, 5);
  await expect(member(page, "guard")).toContainText("Veteran Foot Soldier");
  await page.reload();
  await screen(page, "results");
  await careerXp(page, { guard: 460, bow: 475, medic: 455 }, 5);
  await activate(button(page, "New campaign"));
  await dialogChoice(page, "Confirm");
  await screen(page, "prologue");
  await expect(story.locator("#title-overlay")).toBeVisible();
  await expect(story.locator("#asset-state")).toHaveText("The patrol is ready.", { timeout: 20000 });
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), TUTORIAL_KEY)).toMatchObject({
    schemaVersion: 2, passageIndex: -1, tutorialProgress: { approach: 0, clash: 0, endTurn: 0, escape: 0 }
  });
  expect(errors).toEqual([]);
  expect(externalRequests).toEqual([]);
  expect(assetFailures).toEqual([]);
  await expect(page.locator("#pov-error")).toBeEmpty();
  await expect(page.locator("#pov-save-error")).toBeEmpty();
  await noOverflow(page);
});

test("natural defeat and saved results retry restore the original party without mission XP", async ({ game: page }) => {
  test.setTimeout(120_000);
  await activate(button(page, "Start training encounter"));
  for (let turn = 1; turn <= 11; turn++) {
    await playerTurn(page, turn);
    await activate(button(page, "End player phase"));
    await dialogChoice(page, "Confirm");
  }
  await screen(page, "results");
  await expect(page.locator("#pov-result").getByRole("heading", { name: "Defeat", exact: true })).toBeVisible();
  await careerXp(page, { guard: 300, bow: 300, medic: 300 }, 4);
  for (const id of ["guard", "bow", "medic"] as const) {
    await expect(stat(page, id, "hp")).toHaveText(/^0\//);
    await expect(stat(page, id, "pending")).toHaveText("0");
  }
  await activate(button(page, "Save game"));
  await page.reload();
  await screen(page, "results");
  await expect(page.locator("#pov-result")).toContainText("Defeat");
  await activate(button(page, "Retry encounter"));
  await playerTurn(page, 1);
  await careerXp(page, { guard: 300, bow: 300, medic: 300 }, 4);
  await expect(tile(page, [1, 4])).toHaveAttribute("aria-label", /Shieldbearer, 20\/24 HP/);
  await expect(tile(page, [0, 5])).toHaveAttribute("aria-label", /Bowhand, 19\/19 HP/);
  await expect(tile(page, [1, 5])).toHaveAttribute("aria-label", /Field Medic, 19\/19 HP/);
  await chooseDestination(page, [1, 5], [1, 5]);
  await expect(page.locator("#pov-panel")).toContainText("Care supplies: 3");
  await activate(button(page, "Provide care"));
  await activate(tile(page, [1, 4]));
  await activate(button(page, "Confirm care"));
  await expect(stat(page, "guard", "hp")).toHaveText("24/24");
  await expect(stat(page, "medic", "pending")).toHaveText("15");
  await expect(stat(page, "medic", "xp")).toHaveText("300");
});

test("invalid saved data stays intact through recovery and unsaved play until replacement is confirmed", async ({ game: page }) => {
  await activate(button(page, "Start training encounter"));
  await activate(button(page, "Save game"));
  const authentic = JSON.parse((await rawSave(page))!);
  expect(authentic.screen).toBe("battle");
  const malformedEnum = JSON.stringify({ ...authentic, screen: ["battle"] });
  // Change only an enum's type in an authentic UI-produced save. An array must
  // never become valid because coercing it to text happens to spell "battle".
  await page.evaluate(({ key, value }) => localStorage.setItem(key, value), { key: SAVE_KEY, value: malformedEnum });
  await page.reload();
  await screen(page, "recovery");
  expect(await rawSave(page)).toBe(malformedEnum);

  const invalid = "{broken neutral test save";
  // Corrupt only this isolated browser context's storage. No battle/progression
  // state is supplied by a fixture; earned gameplay is tested through input.
  await page.evaluate(({ key, value }) => localStorage.setItem(key, value), { key: SAVE_KEY, value: invalid });
  await page.reload();
  await screen(page, "recovery");
  await expect(page.locator("#pov-save-error")).toContainText("preserved");
  expect(await rawSave(page)).toBe(invalid);
  await activate(button(page, "Replace invalid save"));
  await dialogChoice(page, "Cancel");
  expect(await rawSave(page)).toBe(invalid);
  await activate(button(page, "Continue without saving"));
  await openMechanics(page);
  await activate(button(page, "Start training encounter"));
  await playerTurn(page, 1);
  await expect(page.locator("#pov-status")).toContainText("without saving");
  expect(await rawSave(page)).toBe(invalid);
  await activate(button(page, "Load saved game"));
  await screen(page, "recovery");
  expect(await rawSave(page)).toBe(invalid);
  await activate(button(page, "Replace invalid save"));
  await dialogChoice(page, "Confirm");
  await screen(page, "prologue");
  await openMechanics(page);
  await screen(page, "briefing");
  await expect(page.locator("#pov-status")).toHaveText("Saved locally.");
  const replacement = await rawSave(page);
  expect(replacement).not.toBe(invalid);
  expect(JSON.parse(replacement!).schemaVersion).toBe(1);
  await page.reload();
  await openMechanics(page);
  await screen(page, "briefing");
  await careerXp(page, { guard: 300, bow: 300, medic: 300 }, 4);
});

test("a rejected browser storage write reports failure and can recover without claiming a save", async ({ game: page }) => {
  expect(await rawSave(page)).toBeNull();
  // Inject a storage API failure rather than modifying production state or
  // giving test-only access to campaign actions. Reload restores the native API.
  await page.evaluate(() => {
    Storage.prototype.setItem = function () { throw new DOMException("Simulated full storage", "QuotaExceededError"); };
  });
  await activate(button(page, "Save game"));
  await expect(page.locator("#pov-save-error")).toContainText("did not accept");
  await expect(page.locator("#pov-status")).toContainText("save failed");
  await expect(page.locator("#pov-status")).not.toContainText("Saved locally");
  expect(await rawSave(page)).toBeNull();
  await page.reload();
  await openMechanics(page);
  await activate(button(page, "Save game"));
  await expect(page.locator("#pov-status")).toHaveText("Saved locally.");
  expect(await rawSave(page)).not.toBeNull();
  await expect(page.locator("#pov-save-error")).toBeEmpty();
});
