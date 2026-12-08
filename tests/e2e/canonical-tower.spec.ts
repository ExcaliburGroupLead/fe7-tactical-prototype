import { expect, type FrameLocator, type Locator, type Page } from "@playwright/test";
import { test as base } from "./localChrome";
import { ORIGINAL_SAVE_KEY } from "../../src/got-pov/originalCampaign";
import { STORY_SAVE_KEYS } from "../../src/got-story/persistence";
import { CLIMB_INDEX, EXCHANGES, PASSAGES, STORY } from "../../src/got-secrets/story";
import { TACTICAL_TOWER_CONTENT_ID } from "../../src/got-secrets/tacticalTower";
import { CANONICAL_SECRETS_SAVE_KEY, type CanonicalSecretsState } from "../../src/got-secrets/tacticalTowerPersistence";

// Progress is earned exclusively through shipped buttons, grid tiles and native
// mouse/touch input. Storage is read-only except the invalid recovery fixture.
const activate = (control: Locator) => test.info().project.use.hasTouch ? control.tap() : control.click();
const story = (page: Page) => page.frameLocator("#pov-story-frame");
const screen = (page: Page, value: string) => expect(page.locator("body")).toHaveAttribute("data-pov-screen", value);
const raw = (page: Page, key = CANONICAL_SECRETS_SAVE_KEY) => page.evaluate(name => localStorage.getItem(name), key);
const tower = (frame: FrameLocator) => frame.locator("#canonical-tower .tactical-tower");
const tile = (frame: FrameLocator, x: number, y: number) => frame.locator(`#canonical-tower .pov-tile[data-x="${x}"][data-y="${y}"]`);
const otherKeys = [STORY_SAVE_KEYS.secrets, STORY_SAVE_KEYS.wolves, ORIGINAL_SAVE_KEY,
  "got-pov:save:v1", "got-pov:release:v1", "got-pov:fe7:v1"] as const;

async function saved(page: Page): Promise<CanonicalSecretsState> {
  const value = await raw(page);
  expect(value, "a checkpoint was earned through actual input").not.toBeNull();
  const checkpoint = JSON.parse(value!) as CanonicalSecretsState;
  expect(checkpoint.schemaVersion).toBe(1);
  expect(checkpoint.contentId).toBe(TACTICAL_TOWER_CONTENT_ID);
  return checkpoint;
}

async function fits(frame: FrameLocator, selectors: string[]) {
  const documentFits = await frame.locator("body").evaluate(() => ({
    width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight,
    viewportWidth: innerWidth, viewportHeight: innerHeight
  }));
  expect(documentFits.width).toBeLessThanOrEqual(documentFits.viewportWidth + 1);
  expect(documentFits.height).toBeLessThanOrEqual(documentFits.viewportHeight + 1);
  for (const selector of selectors) {
    const control = frame.locator(selector);
    await expect(control).toBeVisible();
    expect(await control.evaluate(node => {
      const r = node.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
    }), `${selector} fits without scrolling the page`).toBe(true);
  }
}

async function fittedBoard(frame: FrameLocator, mode: "idle" | "move" | "command") {
  await expect(frame.locator("#original-panel")).toHaveAttribute("data-mode", mode);
  await expect(frame.locator("#pov-board .pov-tile")).toHaveCount(56);
  await fits(frame, ["#scene-region", ".masthead", "#canonical-tower", "#pov-board", "#original-panel", "#original-journal", "#original-end-turn"]);
  expect(await frame.locator("#pov-board").evaluate(node => {
    const board = node.getBoundingClientRect();
    const panel = document.querySelector("#original-panel")!.getBoundingClientRect();
    return board.right <= panel.left + 1 || panel.right <= board.left + 1 || board.bottom <= panel.top + 1 || panel.bottom <= board.top + 1;
  }), "the command panel never covers the tactical grid").toBe(true);
  const tiles = await frame.locator("#pov-board .pov-tile").evaluateAll(nodes => nodes.map(node => {
    const r = node.getBoundingClientRect();
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return {coordinate: `${(node as HTMLElement).dataset.x},${(node as HTMLElement).dataset.y}`, width: r.width, height: r.height,
      target: top?.tagName + ":" + top?.id, receivesInput: r.width > 0 && r.height > 0 && top !== null && node.contains(top)};
  }));
  expect(tiles.filter(tile => !tile.receivesInput), "every tile center is visible and receives real pointer input").toEqual([]);
  if (test.info().project.use.hasTouch)
    expect(Math.min(...tiles.map(tile => Math.min(tile.width, tile.height))), "embedded touch route keeps readable, distinct grid cells").toBeGreaterThanOrEqual(20);
}

async function capture(page: Page, name: string) {
  const path = test.info().outputPath(`canonical-tower-${name}.png`);
  await page.screenshot({path});
  await test.info().attach(`canonical-tower-${name}-${test.info().project.name}`, {path, contentType: "image/png"});
}

const test = base.extend<{ game: Page }>({
  game: async ({ page }, use) => {
    const errors: string[] = [], failures: string[] = [], external: string[] = [];
    const origin = new URL(test.info().project.use.baseURL ?? "http://127.0.0.1:5173").origin;
    page.on("pageerror", error => errors.push(error.message));
    page.on("request", request => {
      if (/^https?:/.test(request.url()) && new URL(request.url()).origin !== origin) external.push(request.url());
    });
    page.on("response", response => {
      if (response.status() >= 400 && /\.(?:html|ts|js|css|png|webp|jpe?g)(?:\?|$)/i.test(response.url()))
        failures.push(`${response.status()} ${response.url()}`);
    });
    await page.goto("/got-game.html?tower=canonical");
    await screen(page, "home");
    if (test.info().project.use.hasTouch) expect(await page.evaluate(() => navigator.maxTouchPoints)).toBeGreaterThan(0);
    await use(page);
    await expect(page.locator("#pov-error")).toBeEmpty();
    await expect(page.locator("#pov-save-error")).toBeEmpty();
    expect(errors, "host and iframe JavaScript errors").toEqual([]);
    expect(failures, "failed actual runtime or artwork requests").toEqual([]);
    expect(external, "unexpected external application requests").toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  }
});

// Persist failure pixels for the small private CI artifact, not only the trace.
test.use({screenshot: "only-on-failure"});

async function home(page: Page) {
  await activate(page.locator("#pov-home"));
  await screen(page, "home");
  await expect(page.locator("#pov-story-frame")).toHaveCount(0);
}

async function openSecrets(page: Page, edition: "canonical" | "legacy" = "canonical") {
  await screen(page, "home");
  await activate(page.getByRole("button", { name: "Winterfell Secrets", exact: true }));
  await screen(page, "secrets");
  const frame = story(page);
  await expect(frame.locator("body")).toHaveAttribute("data-tower-edition", edition);
  await expect(frame.locator("#resource-error")).toBeHidden();
  // A restored canonical tower intentionally has no Phaser scene to load.
  if (await frame.locator("body").getAttribute("data-stage") !== "climb")
    await expect(frame.locator("#asset-state")).toHaveText("The chapter is ready.", { timeout: 20000 });
  return frame;
}

async function advance(frame: FrameLocator) {
  await expect(frame.locator("#advance")).toBeEnabled({ timeout: 15000 });
  await activate(frame.locator("#advance"));
}

async function enterTower(frame: FrameLocator) {
  expect(CLIMB_INDEX).toBe(15);
  await expect(frame.locator("body")).toHaveAttribute("data-stage", "title");
  await expect(frame.locator("#begin")).toBeEnabled();
  await activate(frame.locator("#begin"));
  for (let index = 0; index < CLIMB_INDEX; index++) {
    const passage = PASSAGES[index];
    await expect(frame.locator("#passage-count")).toHaveText(`${index + 1} / ${PASSAGES.length}`);
    await expect(frame.locator("#dialogue-text")).toHaveText(STORY[passage.stage].lines[passage.lineIndex].text);
    await advance(frame);
  }
  await expect(frame.locator("body")).toHaveAttribute("data-stage", "climb");
  await expect(tower(frame)).toHaveAttribute("data-tower-mode", "climb");
  await expect(frame.locator("#secrets-canvas canvas")).toHaveCount(0);
  await expect(frame.locator("#tower-controls")).toBeHidden();
  await expect(frame.locator("#story-controls")).toBeHidden();
  await expect(frame.locator("#advance")).toBeDisabled();
  await expect(frame.locator("#previous")).toHaveCount(0);
}

/** Populated legacy and original tactical saves, both earned by actual inputs. */
async function earnOtherSaves(page: Page) {
  await page.goto("/got-game.html?encounter=1&tower=legacy");
  await screen(page, "briefing");
  await activate(page.getByRole("button", { name: "Start training encounter", exact: true }));
  await screen(page, "battle");
  expect(JSON.parse((await raw(page, ORIGINAL_SAVE_KEY))!).gameId).toBe("got-original");
  await home(page);
  const legacy = await openSecrets(page, "legacy");
  await expect(legacy.locator("#begin")).toBeEnabled();
  await activate(legacy.locator("#begin"));
  for (let index = 0; index < 3; index++) await advance(legacy);
  expect(JSON.parse((await raw(page, STORY_SAVE_KEYS.secrets))!).passageIndex).toBe(3);
  expect(await raw(page)).toBeNull();
  await home(page);
  const sentinels = await Promise.all(otherKeys.map(key => raw(page, key)));
  await page.goto("/got-game.html?tower=canonical");
  await screen(page, "home");
  return async () => {
    for (const [index, key] of otherKeys.entries())
      expect(await raw(page, key), `${key} retains its exact independently earned bytes`).toBe(sentinels[index]);
  };
}

async function position(frame: FrameLocator, x: number, y: number) {
  await expect(tile(frame, x, y).locator('[data-unit-id="bran"]')).toBeVisible();
  await expect(frame.locator('#pov-board [data-unit-id="bran"]')).toHaveCount(1);
}

async function preview(frame: FrameLocator, from: readonly [number, number], to: readonly [number, number]) {
  await position(frame, ...from);
  await activate(tile(frame, ...from));
  await expect(frame.locator("#original-panel")).toHaveAttribute("data-mode", "move");
  await expect(tile(frame, ...to)).toHaveClass(/reachable/);
  await activate(tile(frame, ...to));
  await position(frame, ...to);
  await expect(frame.locator("#original-panel")).toHaveAttribute("data-mode", "command");
  await expect(frame.locator("#original-error")).toBeEmpty();
}

async function reloadTower(page: Page, mode: "climb" | "listening" | "complete") {
  const before = await raw(page);
  await page.reload();
  await screen(page, "home");
  await activate(page.getByRole("button", { name: "Continue story chapter", exact: true }));
  await screen(page, "secrets");
  const frame = story(page);
  await expect(tower(frame)).toHaveAttribute("data-tower-mode", mode);
  await expect(frame.locator("#story-save-status")).toContainText("Resumed the committed tower route");
  await expect(frame.locator("#secrets-canvas canvas")).toHaveCount(0);
  expect(await raw(page), "mounting never commits or acknowledges anything").toBe(before);
  return frame;
}

async function checkJournal(page: Page, frame: FrameLocator, heard: number) {
  const before = await raw(page);
  await activate(frame.locator("#journal-open"));
  await expect(frame.locator("#canonical-tower-journal")).toBeVisible();
  await expect(frame.locator("#canonical-tower-exchanges li")).toHaveText(EXCHANGES.slice(0, heard).map(line => `${line.speaker}: ${line.text}`));
  await expect(frame.locator("#canonical-tower-actions")).toContainText("provisional scenario profile");
  await fits(frame, ["#canonical-tower-journal", "#canonical-tower-journal-close"]);
  await activate(frame.locator("#canonical-tower-journal h2"));
  await page.keyboard.press("ArrowRight");
  expect(await raw(page), "reading Journal cannot move Bran or acknowledge a line").toBe(before);
  await capture(page, `journal-${heard}`);
  await page.keyboard.press("Escape");
  await expect(frame.locator("#canonical-tower-journal")).toBeHidden();
  await expect(frame.locator("#menu-dialog")).toBeHidden();
  expect(await raw(page)).toBe(before);
}

test("canonical Secrets earns the whole route, resumes commits and acknowledges exactly three exchanges before the unchanged ending", async ({ game: page }) => {
  test.setTimeout(240000);
  const unchanged = await earnOtherSaves(page);
  let frame = await openSecrets(page);
  await enterTower(frame);
  await capture(page, "initial-grid");
  await fittedBoard(frame, "idle");
  const branArt = frame.locator('#pov-board .tactical-bran-frame[data-frame="0"]');
  await expect(branArt).toBeVisible();
  await expect.poll(() => branArt.evaluate(node => (node as HTMLImageElement).naturalWidth)).toBe(64);
  await expect(branArt).toHaveAttribute("alt", "Bran, existing character sprite");
  const opening = await raw(page), initial = await saved(page);
  expect(initial.passageIndex).toBe(CLIMB_INDEX);
  expect(initial.events).toEqual({ heard: 0 });
  expect(initial.battle.units.bran.position).toEqual({ x: 1, y: 6 });
  expect(initial.battle.turn).toBe(1);
  await checkJournal(page, frame, 0);

  await preview(frame, [1, 6], [5, 5]);
  await expect(frame.locator("#original-seize")).toHaveCount(0);
  await fittedBoard(frame, "command");
  await fits(frame, ["#original-wait", "#pov-back"]);
  expect(await raw(page), "preview does not replace the committed save").toBe(opening);
  await capture(page, "move-preview");
  await activate(frame.locator("#pov-back"));
  await position(frame, 1, 6);
  expect(await raw(page), "Back rolls movement back without changing raw save bytes").toBe(opening);

  // A second preview is abandoned by navigation, not by test-side restoration.
  await activate(frame.locator("#pov-back"));
  await preview(frame, [1, 6], [5, 5]);
  frame = await reloadTower(page, "climb");
  await position(frame, 1, 6);
  expect(await raw(page)).toBe(opening);

  await preview(frame, [1, 6], [5, 5]);
  await activate(frame.locator("#original-wait"));
  await expect(frame.locator("#pov-phase")).toHaveText("Player Phase · Turn 2");
  await position(frame, 5, 5);
  const committed = await raw(page);
  expect(committed).not.toBe(opening);
  expect((await saved(page)).battle.units.bran.position).toEqual({ x: 5, y: 5 });
  frame = await reloadTower(page, "climb");
  await position(frame, 5, 5);
  await expect(frame.locator("#pov-phase")).toHaveText("Player Phase · Turn 2");

  await activate(frame.locator("#pause-open"));
  await expect(frame.locator("#menu-dialog")).toBeVisible();
  await expect(tower(frame)).toHaveJSProperty("inert", true);
  await fits(frame, ["#menu-dialog", "#menu-close", "#resume"]);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("w");
  await page.keyboard.press("e");
  expect(await raw(page), "pause suppresses story and old platforming input").toBe(committed);
  await position(frame, 5, 5);
  await capture(page, "paused");
  await activate(frame.locator("#resume"));
  await expect(tower(frame)).toHaveJSProperty("inert", false);
  await fittedBoard(frame, "idle");

  const legs = [
    { from: [5, 5], to: [4, 3], turn: 3 },
    { from: [4, 3], to: [1, 1], turn: 4 },
    { from: [1, 1], to: [6, 1], turn: 5 }
  ] as const;
  for (const leg of legs) {
    await preview(frame, leg.from, leg.to);
    await expect(frame.locator("#original-seize")).toHaveCount(0);
    await activate(frame.locator("#original-wait"));
    await expect(frame.locator("#pov-phase")).toHaveText(`Player Phase · Turn ${leg.turn}`);
    const state = await saved(page);
    expect(state.battle.units.bran.position).toEqual({ x: leg.to[0], y: leg.to[1] });
    expect(state.events.heard).toBe(0);
    expect(state.passageIndex).toBe(CLIMB_INDEX);
  }
  await preview(frame, [6, 1], [6, 0]);
  await expect(frame.locator("#original-seize")).toHaveText("Listen at window");
  await fits(frame, ["#pov-board", "#original-seize", "#pov-back"]);
  await capture(page, "window-command");
  await activate(frame.locator("#original-seize"));
  await expect(tower(frame)).toHaveAttribute("data-tower-mode", "listening");
  const seized = await saved(page);
  expect(seized.battle.turn).toBe(5);
  expect(seized.battle.units.bran.position).toEqual({ x: 6, y: 0 });
  expect(seized.battle.victoryAchieved).toBe("seize");
  expect(seized.events.heard).toBe(0);
  expect(seized.battle.rngState).toBe(initial.battle.rngState);
  expect(seized.battle.units.bran.stats.hp).toBe(initial.battle.units.bran.stats.hp);

  await expect(frame.locator("#canonical-tower-speech")).toHaveText(EXCHANGES[0].text);
  await checkJournal(page, frame, 0);
  await fits(frame, ["#canonical-tower-dialogue", "#canonical-tower-speech", "#canonical-tower-next", "#canonical-tower-journal-open"]);
  await expect(frame.locator(".canonical-tower-portrait")).toHaveAttribute("alt", /^Cersei,/);
  await expect.poll(() => frame.locator(".canonical-tower-portrait").evaluate(node => (node as HTMLImageElement).naturalWidth)).toBe(160);
  await capture(page, "first-exchange");
  // On mobile this is a native text tap, including its compatibility click.
  // It must acknowledge exactly one exchange, never two during rerender.
  await activate(frame.locator("#canonical-tower-speech"));
  await expect(frame.locator("#canonical-tower-speech")).toHaveText(EXCHANGES[1].text);
  expect((await saved(page)).events.heard).toBe(1);
  await checkJournal(page, frame, 1);
  frame = await reloadTower(page, "listening");
  await expect(frame.locator("#canonical-tower-speech")).toHaveText(EXCHANGES[1].text);
  await expect(frame.locator(".canonical-tower-portrait")).toHaveAttribute("alt", /^Jaime,/);
  expect((await saved(page)).events.heard).toBe(1);
  await expect(frame.locator("#previous")).toHaveCount(0);
  await expect(frame.locator("#canonical-tower-continue")).toHaveCount(0);
  await activate(frame.locator("#canonical-tower-next"));
  await expect(frame.locator("#canonical-tower-speech")).toHaveText(EXCHANGES[2].text);
  expect((await saved(page)).events.heard).toBe(2);
  await activate(frame.locator("#canonical-tower-next"));
  await expect(tower(frame)).toHaveAttribute("data-tower-mode", "complete");
  await expect(frame.locator("#canonical-tower-next")).toHaveCount(0);
  const heard = await saved(page);
  expect(heard.events.heard).toBe(3);
  expect(heard.passageIndex, "the third acknowledgment cannot also skip the chapter passage").toBe(CLIMB_INDEX);
  expect(heard.battle, "dialogue never reapplies Seize, changes HP or consumes RNG").toEqual(seized.battle);
  await checkJournal(page, frame, 3);
  frame = await reloadTower(page, "complete");
  await fits(frame, ["#canonical-tower-dialogue", "#canonical-tower-continue"]);
  await capture(page, "complete");
  await activate(frame.locator("#canonical-tower-continue"));

  // Verify every remaining authored line, including the slip, rescue, push and
  // surviving coma/afterward, without importing a helper that completes them.
  for (let index = CLIMB_INDEX + 1; index < PASSAGES.length; index++) {
    const passage = PASSAGES[index];
    await expect(frame.locator("body")).toHaveAttribute("data-stage", passage.stage);
    await expect(frame.locator("#dialogue-text")).toHaveText(STORY[passage.stage].lines[passage.lineIndex].text);
    expect((await saved(page)).passageIndex).toBe(index);
    await expect(frame.locator("#secrets-canvas canvas")).toBeVisible();
    await expect(tower(frame)).toHaveCount(0);
    await advance(frame);
  }
  await expect(frame.locator("body")).toHaveAttribute("data-stage", "ending");
  await expect(frame.locator("#ending-overlay")).toContainText("He lies in a coma, with Catelyn at his bedside.");
  await expect(frame.locator("#ending-overlay")).toContainText("The fall will leave him unable to use his legs.");
  await expect(frame.locator(".fates")).toContainText("Alive");
  expect((await saved(page)).passageIndex).toBe(PASSAGES.length);
  expect((await saved(page)).battle).toEqual(seized.battle);
  await fits(frame, ["#scene-region", "#ending-overlay", "#story-continue"]);
  await capture(page, "unchanged-ending");
  await unchanged();
  const ending = await raw(page);
  await page.reload();
  await screen(page, "home");
  frame = await openSecrets(page);
  await expect(frame.locator("body")).toHaveAttribute("data-stage", "ending");
  expect(await raw(page)).toBe(ending);
  await activate(frame.locator("#story-continue"));
  await screen(page, "battle");
  await expect(page.locator("#pov-story-frame")).toHaveCount(0);
  await unchanged();
  await home(page);
});

test("a malformed canonical save survives real story and tower input until an explicit confirmed restart", async ({ game: page }) => {
  test.setTimeout(180000);
  const unchanged = await earnOtherSaves(page);
  const invalid = '{"schemaVersion":1,"contentId":"incompatible-save"';
  // Deliberately invalid boundary input, never a fabricated gameplay checkpoint.
  await page.evaluate(({ key, value }) => localStorage.setItem(key, value), { key: CANONICAL_SECRETS_SAVE_KEY, value: invalid });
  const frame = await openSecrets(page);
  await expect(frame.locator("#story-save-status")).toContainText("damaged or incompatible");
  await enterTower(frame);
  await expect(frame.locator("#canonical-tower-save")).toHaveAttribute("data-failed", "true");
  await capture(page, "protected-save-recovery");
  await fittedBoard(frame, "idle");
  await preview(frame, [1, 6], [5, 5]);
  await activate(frame.locator("#original-wait"));
  await expect(frame.locator("#pov-phase")).toHaveText("Player Phase · Turn 2");
  await expect(frame.locator("#canonical-tower-save")).toContainText("It was preserved");
  expect(await raw(page)).toBe(invalid);
  await unchanged();

  // A protected save must not cover the upper route or require replacement to play.
  for (const leg of [
    { from: [5, 5], to: [4, 3], turn: 3 },
    { from: [4, 3], to: [1, 1], turn: 4 },
    { from: [1, 1], to: [6, 1], turn: 5 }
  ] as const) {
    await preview(frame, leg.from, leg.to);
    await activate(frame.locator("#original-wait"));
    await expect(frame.locator("#pov-phase")).toHaveText(`Player Phase · Turn ${leg.turn}`);
    expect(await raw(page)).toBe(invalid);
  }
  await fittedBoard(frame, "idle");
  await activate(frame.locator("#pause-open"));
  const replace = frame.getByRole("button", { name: "Replace saved chapter and restart", exact: true });
  await expect(replace).toBeVisible();
  await replace.scrollIntoViewIfNeeded();
  await fits(frame, ["#menu-dialog", "#story-save-status", "#panel-pause .story-checkpoint button:not([hidden])"]);
  await capture(page, "protected-save-menu");
  await activate(replace);
  const confirmation = frame.locator("#story-recovery-confirm");
  await expect(confirmation).toBeVisible();
  await expect(confirmation).toContainText("Other chapter and tactical saves will not change");
  await activate(confirmation.getByRole("button", {name: "Cancel", exact: true}));
  await position(frame, 6, 1);
  expect(await raw(page), "Cancel preserves the invalid checkpoint and current session").toBe(invalid);

  await activate(replace);
  await expect(confirmation).toBeVisible();
  await activate(confirmation.getByRole("button", {name: "Replace checkpoint", exact: true}));
  await expect(frame.locator("body")).toHaveAttribute("data-stage", "title");
  await expect(frame.locator("#asset-state")).toHaveText("The chapter is ready.", { timeout: 20000 });
  const fresh = await saved(page);
  expect(fresh.passageIndex).toBe(-1);
  expect(fresh.events).toEqual({ heard: 0 });
  expect(fresh.battle.turn).toBe(1);
  expect(fresh.battle.units.bran.position).toEqual({ x: 1, y: 6 });
  await expect(replace).toBeHidden();
  await expect(tower(frame)).toHaveCount(0);
  await activate(frame.locator("#begin"));
  expect((await saved(page)).passageIndex).toBe(0);
  await unchanged();
  await home(page);
});
