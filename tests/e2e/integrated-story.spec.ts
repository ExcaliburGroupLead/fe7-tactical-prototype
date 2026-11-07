import { expect, type FrameLocator, type Locator, type Page } from "@playwright/test";
import { test as base } from "./localChrome";
import { STORY_CONTENT } from "../../src/got-story/bridge";
import { STORY_SAVE_KEYS } from "../../src/got-story/persistence";
import { TIMELINE } from "../../src/got-wolves/model";
import { CLIMB_INDEX, PASSAGES } from "../../src/got-secrets/story";

type Chapter = "wolves" | "secrets";
const TACTICAL_KEY = "got-pov:release:v1";
const LEGACY_KEY = "got-pov:save:v1";
const activate = (control: Locator) => test.info().project.use.hasTouch ? control.tap() : control.click();
const story = (page: Page) => page.frameLocator("#pov-story-frame");
const screen = (page: Page, expected: string) => expect(page.locator("body")).toHaveAttribute("data-pov-screen", expected);
const raw = (page: Page, key: string) => page.evaluate(name => localStorage.getItem(name), key);
const count = (chapter: Chapter) => chapter === "wolves" ? TIMELINE.length : PASSAGES.length;
async function checkpoint(page: Page, chapter: Chapter) {
  const saved = await raw(page, STORY_SAVE_KEYS[chapter]);
  expect(saved).not.toBeNull();
  return JSON.parse(saved!) as { chapter: Chapter; passageIndex: number };
}
async function noOverflow(page: Page, frame?: FrameLocator) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  if (frame) await expect.poll(() => frame.locator("body").evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}

const test = base.extend<{ game: Page }>({
  game: async ({ page }, use) => {
    const errors: string[] = [], assets: string[] = [], external: string[] = [];
    const origin = new URL(test.info().project.use.baseURL ?? "http://127.0.0.1:5173").origin;
    page.on("pageerror", error => errors.push(error.message));
    page.on("request", request => {
      if (/^https?:/.test(request.url()) && new URL(request.url()).origin !== origin) external.push(request.url());
    });
    page.on("response", response => {
      if (response.status() >= 400 && /\.(?:html|ts|js|css|png|webp|jpe?g)(?:\?|$)/i.test(response.url()))
        assets.push(`${response.status()} ${response.url()}`);
    });
    await page.goto("/got-game.html");
    await screen(page, "home");
    await expect(page.locator("#pov-story-menu-panel")).toBeVisible();
    if (test.info().project.use.hasTouch) expect(await page.evaluate(() => navigator.maxTouchPoints)).toBeGreaterThan(0);
    await use(page);
    await expect(page.locator("#pov-error")).toBeEmpty();
    await expect(page.locator("#pov-save-error")).toBeEmpty();
    expect(errors, "page errors from the host or any chapter iframe").toEqual([]);
    expect(assets, "missing/failed real source or runtime assets").toEqual([]);
    expect(external, "unexpected external application requests").toEqual([]);
    await noOverflow(page);
  }
});

/** A real saved battle, produced through the shipped route and Start button, not fabricated save data. */
async function tacticalSentinel(page: Page) {
  await page.goto("/got-game.html?encounter=1");
  await screen(page, "briefing");
  await activate(page.getByRole("button", { name: "Start training encounter", exact: true }));
  await screen(page, "battle");
  const saved = await raw(page, TACTICAL_KEY);
  expect(saved).not.toBeNull();
  const legacy = await raw(page, LEGACY_KEY);
  await activate(page.locator("#pov-home"));
  await screen(page, "home");
  return async () => {
    expect(await raw(page, TACTICAL_KEY), "story navigation must preserve exact tactical-save bytes").toBe(saved);
    expect(await raw(page, LEGACY_KEY), "legacy tactical data remains independent").toBe(legacy);
  };
}
async function readyChapter(page: Page, chapter: Chapter) {
  await screen(page, chapter);
  const frame = story(page);
  await expect(frame.locator("#asset-state")).toHaveText("The chapter is ready.", { timeout: 20000 });
  await expect(frame.locator("#resource-error")).toBeHidden();
  await expect(frame.locator(`#${chapter}-canvas canvas`)).toBeVisible();
  await noOverflow(page, frame);
  return frame;
}
async function openChapter(page: Page, chapter: Chapter) {
  await screen(page, "home");
  await activate(page.getByRole("button", { name: chapter === "wolves" ? "Wolves of Winterfell" : "Winterfell Secrets", exact: true }));
  return readyChapter(page, chapter);
}
async function home(page: Page) {
  await activate(page.locator("#pov-home"));
  await screen(page, "home");
  await expect(page.locator("#pov-story-frame, #pov-prologue-frame")).toHaveCount(0);
}
async function advance(frame: FrameLocator) {
  await expect(frame.locator("#advance")).toBeEnabled({ timeout: 15000 });
  await activate(frame.locator("#advance"));
}
async function begin(frame: FrameLocator, chapter: Chapter) {
  await activate(frame.locator("#begin"));
  await expect(frame.locator("#passage-count")).toHaveText(`1 / ${count(chapter)}`);
}
async function completeWolves(page: Page) {
  const frame = story(page);
  for (let passage = 1; passage <= TIMELINE.length; passage++) {
    await expect(frame.locator("#passage-count")).toHaveText(`${passage} / ${TIMELINE.length}`);
    await advance(frame);
  }
  await expect(frame.locator("body")).toHaveAttribute("data-stage", "ending");
  await expect(frame.locator("#ending-overlay")).toBeVisible();
  expect((await checkpoint(page, "wolves")).passageIndex).toBe(TIMELINE.length);
}

test("integrated menu opens tutorial, both chapters, workshop and trials without rewriting a real tactical save", async ({ game: page }) => {
  test.setTimeout(120000);
  await page.goto("/got-game.html?encounter=1");
  await screen(page, "briefing");
  await activate(page.getByRole("button", { name: "Continue story: Wolves of Winterfell", exact: true }));
  await readyChapter(page, "wolves");
  await activate(page.getByRole("button", { name: "Go to trials", exact: true }));
  await screen(page, "briefing");
  const unchanged = await tacticalSentinel(page);
  await activate(page.getByRole("button", { name: "The Others Return · tutorial", exact: true }));
  await screen(page, "prologue");
  const prologue = page.frameLocator("#pov-prologue-frame");
  await expect(prologue.locator("#asset-state")).toHaveText("The patrol is ready.", { timeout: 20000 });
  await noOverflow(page, prologue);
  await home(page);
  const wolves = await openChapter(page, "wolves");
  await activate(wolves.locator("#credits-open"));
  await expect(wolves.locator("#menu-dialog")).toBeVisible();
  await activate(wolves.locator("#panel-credits").getByRole("link", { name: "The Others Return", exact: true }));
  await screen(page, "prologue");
  await expect(page.locator("#pov-story-frame")).toHaveCount(0);
  await home(page);
  const secrets = await openChapter(page, "secrets");
  await activate(secrets.locator("#credits-open"));
  await activate(secrets.locator("#panel-credits").getByRole("link", { name: "Return to The Wolves of Winterfell", exact: true }));
  await readyChapter(page, "wolves");
  await activate(page.getByRole("button", { name: "Return to chapter menu", exact: true }));
  await screen(page, "home");
  await activate(page.getByRole("button", { name: "Combat visual workshop", exact: true }));
  await screen(page, "workshop");
  const workshop = story(page);
  await expect(workshop.getByRole("link", { name: "Open game", exact: true })).toHaveCount(0);
  await expect(workshop.locator(".wordmark")).not.toHaveAttribute("href", /.+/);
  for (const id of ["duel", "wight", "defeat", "bow", "care", "exchange"]) {
    await activate(workshop.locator(`[data-case="${id}"]`));
    await expect(workshop.locator("#pov-combat")).toHaveAttribute("data-busy", "false", { timeout: 15000 });
    if (["duel", "wight", "defeat"].includes(id)) {
      const sprites = workshop.locator("#pov-combat .combat-native-sprite");
      expect(await sprites.count()).toBeGreaterThan(0);
      expect(await sprites.evaluateAll(images => images.every(image => (image as HTMLImageElement).naturalWidth === 64))).toBe(true);
    }
    await noOverflow(page, workshop);
  }
  await activate(page.getByRole("button", { name: "Go to trials", exact: true }));
  await screen(page, "battle");
  await expect(page.locator("#pov-story-frame")).toHaveCount(0);
  await unchanged();
  await home(page);
});

test("each chapter resumes, rewinds and resets only its own real passage checkpoint", async ({ game: page }) => {
  test.setTimeout(120000);
  const unchanged = await tacticalSentinel(page);
  let wolvesSaved: string | null = null;
  for (const chapter of ["wolves", "secrets"] as const) {
    let frame = await openChapter(page, chapter);
    await begin(frame, chapter);
    for (let n = 0; n < 3; n++) await advance(frame);
    const saved = await raw(page, STORY_SAVE_KEYS[chapter]);
    expect((await checkpoint(page, chapter)).passageIndex).toBe(3);
    await home(page);
    await page.reload();
    await screen(page, "home");
    await activate(page.getByRole("button", { name: "Continue story chapter", exact: true }));
    frame = await readyChapter(page, chapter);
    await expect(frame.locator("#passage-count")).toHaveText(`4 / ${count(chapter)}`);
    await expect(frame.locator("#story-save-status")).toContainText("Resumed");
    expect(await raw(page, STORY_SAVE_KEYS[chapter])).toBe(saved);
    await activate(frame.locator("#previous"));
    await expect(frame.locator("#passage-count")).toHaveText(`3 / ${count(chapter)}`);
    expect((await checkpoint(page, chapter)).passageIndex).toBe(2);
    await activate(frame.locator("#pause-open"));
    await expect(frame.locator("#menu-dialog")).toBeVisible();
    await activate(frame.locator("#restart"));
    await expect(frame.locator("body")).toHaveAttribute("data-stage", "title");
    expect((await checkpoint(page, chapter)).passageIndex).toBe(-1);
    await begin(frame, chapter);
    expect((await checkpoint(page, chapter)).passageIndex).toBe(0);
    await unchanged();
    if (chapter === "wolves") wolvesSaved = await raw(page, STORY_SAVE_KEYS.wolves);
    else expect(await raw(page, STORY_SAVE_KEYS.wolves)).toBe(wolvesSaved);
    await home(page);
  }
});

test("full Wolves playthrough reloads the ending, replays, then hands off to Secrets through its real ending action", async ({ game: page }) => {
  test.setTimeout(300000);
  const unchanged = await tacticalSentinel(page);
  let frame = await openChapter(page, "wolves");
  await begin(frame, "wolves");
  await completeWolves(page);
  await expect(frame.locator(".pup-pairings > div")).toHaveCount(6);
  await expect(frame.locator(".pup-pairings")).toContainText("Unnamed");
  await expect(frame.locator(".pup-pairings")).toContainText("later Summer");
  await noOverflow(page, frame);
  const completedSave = await raw(page, STORY_SAVE_KEYS.wolves);
  await page.reload();
  await screen(page, "home");
  await activate(page.getByRole("button", { name: "Continue story chapter", exact: true }));
  frame = await readyChapter(page, "wolves");
  await expect(frame.locator("body")).toHaveAttribute("data-stage", "ending");
  expect(await raw(page, STORY_SAVE_KEYS.wolves)).toBe(completedSave);
  await activate(frame.locator("#previous"));
  await expect(frame.locator("body")).toHaveAttribute("data-stage", "home");
  await advance(frame);
  await activate(frame.locator("#replay"));
  await expect(frame.locator("#passage-count")).toHaveText(`1 / ${TIMELINE.length}`);
  expect((await checkpoint(page, "wolves")).passageIndex).toBe(0);
  await completeWolves(page);
  await activate(frame.locator("#story-continue"));
  const secrets = await readyChapter(page, "secrets");
  await expect(secrets.locator("body")).toHaveAttribute("data-stage", "title");
  await expect(page.locator("#pov-view")).toBeInViewport();
  await expect(secrets.locator("#begin")).toBeEnabled();
  expect((await checkpoint(page, "wolves")).passageIndex).toBe(TIMELINE.length);
  expect(await raw(page, STORY_SAVE_KEYS.secrets)).toBeNull();
  await unchanged();
  await home(page);
});

test("chapter shell rejects forged, malformed, foreign-origin and stale-frame bridge events", async ({ game: page }) => {
  test.setTimeout(90000);
  const unchanged = await tacticalSentinel(page);
  await openChapter(page, "wolves");
  const height = await page.locator("#pov-story-frame").evaluate(node => (node as HTMLIFrameElement).style.height);
  // This test alone fabricates MessageEvents to exercise the hostile-input boundary.
  // Normal story progression and saves are never fabricated.
  await page.evaluate(({ contentId }) => {
    const frame = document.querySelector<HTMLIFrameElement>("#pov-story-frame")!;
    const base = { type: "got-story-complete", version: 1, chapter: "wolves", contentId, target: "secrets" };
    Reflect.set(window, "__staleStoryWindowForTest", frame.contentWindow);
    const send = (data: unknown, source: Window | null, origin = location.origin) =>
      window.dispatchEvent(new MessageEvent("message", { data, source, origin }));
    send(base, window);
    send(base, frame.contentWindow, "https://foreign.example");
    send({ ...base, version: 99 }, frame.contentWindow);
    send({ ...base, contentId: "different-content" }, frame.contentWindow);
    send({ ...base, target: "tactics" }, frame.contentWindow);
    send({ ...base, url: "https://foreign.example" }, frame.contentWindow);
    send({ type: "got-story-height", version: 1, chapter: "wolves", contentId, height: 100000 }, frame.contentWindow);
    send({ type: "got-story-height", version: 1, chapter: "wolves", contentId, height: 900, command: "reset" }, frame.contentWindow);
  }, { contentId: STORY_CONTENT.wolves });
  await screen(page, "wolves");
  await expect(story(page).locator("body")).toHaveAttribute("data-stage", "title");
  expect(await page.locator("#pov-story-frame").evaluate(node => (node as HTMLIFrameElement).style.height)).toBe(height);
  await home(page);
  await openChapter(page, "secrets");
  await page.evaluate(({ contentId }) => {
    const stale = Reflect.get(window, "__staleStoryWindowForTest") as Window;
    window.dispatchEvent(new MessageEvent("message", { origin: location.origin, source: stale,
      data: { type: "got-story-complete", version: 1, chapter: "secrets", contentId, target: "tactics" } }));
    Reflect.deleteProperty(window, "__staleStoryWindowForTest");
  }, { contentId: STORY_CONTENT.secrets });
  await screen(page, "secrets");
  await expect(story(page).locator("body")).toHaveAttribute("data-stage", "title");
  await unchanged();
  await home(page);
  await expect(page.locator("#pov-story-frame")).toHaveCount(0);
});

/** Native held mouse/touch input. CDP supplies Chromium touch-down/up, absent from Playwright's tap-only API. */
async function holdClimbToFirstBalcony(page: Page, frame: FrameLocator) {
  const control = frame.locator('[data-control="climb"]');
  await control.scrollIntoViewIfNeeded();
  const box = await control.boundingBox();
  expect(box).not.toBeNull();
  const x = box!.x + box!.width / 2, y = box!.y + box!.height / 2;
  if (test.info().project.use.hasTouch) {
    const client = await page.context().newCDPSession(page);
    try {
      await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1, radiusX: 2, radiusY: 2, force: 1 }] });
      await expect(control).toHaveAttribute("aria-pressed", "true");
      await expect(frame.locator("#checkpoint-note")).toContainText("Safe balcony 1 / 5", { timeout: 10000 });
    } finally { await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await client.detach(); }
  } else {
    await page.mouse.move(x, y); await page.mouse.down();
    try {
      await expect(control).toHaveAttribute("aria-pressed", "true");
      await expect(frame.locator("#checkpoint-note")).toContainText("Safe balcony 1 / 5", { timeout: 10000 });
    } finally { await page.mouse.up(); }
  }
  await expect(control).toHaveAttribute("aria-pressed", "false");
}

test("Secrets earns a balcony through held input but reload and reentry never invent climb or listening completion", async ({ game: page }) => {
  test.setTimeout(150000);
  const unchanged = await tacticalSentinel(page);
  let frame = await openChapter(page, "secrets");
  await begin(frame, "secrets");
  for (let index = 0; index < CLIMB_INDEX; index++) await advance(frame);
  await expect(frame.locator("body")).toHaveAttribute("data-stage", "climb");
  await expect(frame.locator("#advance")).toBeDisabled();
  await expect(frame.locator("#heard-lines li")).toHaveCount(0);
  await holdClimbToFirstBalcony(page, frame);
  const save = await raw(page, STORY_SAVE_KEYS.secrets);
  expect((await checkpoint(page, "secrets")).passageIndex).toBe(CLIMB_INDEX);
  await activate(frame.locator("#pause-open"));
  await expect(frame.locator("#menu-dialog")).toBeVisible();
  await expect(frame.locator('[data-control="climb"]')).toHaveAttribute("aria-pressed", "false");
  await activate(frame.locator("#resume"));
  await page.reload();
  await screen(page, "home");
  await activate(page.getByRole("button", { name: "Continue story chapter", exact: true }));
  frame = await readyChapter(page, "secrets");
  await expect(frame.locator("body")).toHaveAttribute("data-stage", "climb");
  await expect(frame.locator("#checkpoint-note")).toContainText("Ground");
  await expect(frame.locator("#heard-lines li")).toHaveCount(0);
  await expect(frame.locator("#advance")).toBeDisabled();
  await expect(frame.locator("#story-save-status")).toContainText("restart from the ground");
  expect(await raw(page, STORY_SAVE_KEYS.secrets)).toBe(save);
  await activate(frame.locator("#previous"));
  await expect(frame.locator("body")).toHaveAttribute("data-stage", "tower");
  await advance(frame);
  await expect(frame.locator("body")).toHaveAttribute("data-stage", "climb");
  await expect(frame.locator("#checkpoint-note")).toContainText("Ground");
  await expect(frame.locator("#heard-lines li")).toHaveCount(0);
  await expect(frame.locator("#advance")).toBeDisabled();
  await unchanged();
  await home(page);
});
