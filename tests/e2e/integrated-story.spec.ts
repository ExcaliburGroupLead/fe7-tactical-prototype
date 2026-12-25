import { expect, type FrameLocator, type Locator, type Page } from "@playwright/test";
import { writeFile } from "node:fs/promises";
import { test as base } from "./localChrome";
import { STORY_CONTENT } from "../../src/got-story/bridge";
import { STORY_SAVE_KEYS } from "../../src/got-story/persistence";
import { TIMELINE } from "../../src/got-wolves/model";
import { CLIMB_INDEX, PASSAGES } from "../../src/got-secrets/story";
import { TOWER_CLIMB_ROUTE, towerRouteReached, towerRouteTarget, type TowerControl, type TowerRouteStep } from "../helpers/towerRoute";
import { POST_WOLFSWOOD_SAVE_KEY, POST_WOLFSWOOD_REVIEW_KEY } from "../../src/got-story/postWolfswood/checkpoint";
import { POST_WOLFSWOOD_PASSAGES, POST_WOLFSWOOD_END_INDEX } from "../../src/got-story/postWolfswood/story";
import { POST_HIGH_ROAD_SAVE_KEY, POST_HIGH_ROAD_REVIEW_KEY } from "../../src/got-story/postHighRoad/checkpoint";
import { POST_HIGH_ROAD_PASSAGES, POST_HIGH_ROAD_BRIEFING_INDEX } from "../../src/got-story/postHighRoad/story";
import { PASSAGES as KING_STREET_PASSAGES } from "../../src/got-story/kingsLanding/story";
import { ORIGINAL_SAVE_KEY } from "../../src/got-pov/originalCampaign";

type Chapter = "wolves" | "secrets";
// This suite preserves the authored platforming prototype. Canonical tower
// acceptance lives in canonical-tower.spec.ts and uses its separate save key.
const LEGACY_KEYS = ["got-pov:save:v1", "got-pov:release:v1", "got-pov:fe7:v1"] as const;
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
    await page.goto("/got-game.html?tower=legacy");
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
  await page.goto("/got-game.html?encounter=1&tower=legacy");
  await screen(page, "briefing");
  await activate(page.getByRole("button", { name: "Start training encounter", exact: true }));
  await screen(page, "battle");
  await expect(page.locator("body")).toHaveAttribute("data-pov-combat-model", "original");
  const saved = await raw(page, ORIGINAL_SAVE_KEY);
  expect(saved).not.toBeNull();
  expect(JSON.parse(saved!).gameId).toBe("got-original");
  const legacy = await Promise.all(LEGACY_KEYS.map(key => raw(page, key)));
  await activate(page.locator("#pov-home"));
  await screen(page, "home");
  return async () => {
    expect(await raw(page, ORIGINAL_SAVE_KEY), "story navigation must preserve exact original tactical-save bytes").toBe(saved);
    for (const [index, key] of LEGACY_KEYS.entries())
      expect(await raw(page, key), `${key} remains independently unchanged`).toBe(legacy[index]);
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

test("integrated menu opens the White Walker cutscene, both chapters, workshop and trials without rewriting a real tactical save", async ({ game: page }) => {
  test.setTimeout(120000);
  await page.goto("/got-game.html?encounter=1&tower=legacy");
  await screen(page, "briefing");
  // Canonical briefing uses the shared host, not the retired GoT briefing CTA.
  await home(page);
  await openChapter(page, "wolves");
  await activate(page.getByRole("button", { name: "Go to trials", exact: true }));
  await screen(page, "briefing");
  const unchanged = await tacticalSentinel(page);
  await activate(page.getByRole("button", { name: "The Others Return · cutscene", exact: true }));
  await screen(page, "prologue");
  const prologue = page.frameLocator("#pov-prologue-frame");
  await expect(prologue.locator("#asset-state")).toHaveText("The patrol is ready.", { timeout: 20000 });
  await noOverflow(page, prologue);
  await home(page);
  const wolves = await openChapter(page, "wolves");
  await activate(wolves.locator("#pause-open"));
  await activate(wolves.locator("#credits-open"));
  await expect(wolves.locator("#menu-dialog")).toBeVisible();
  await activate(wolves.locator("#panel-credits").getByRole("link", { name: "The Others Return", exact: true }));
  await screen(page, "prologue");
  await expect(page.locator("#pov-story-frame")).toHaveCount(0);
  await home(page);
  const secrets = await openChapter(page, "secrets");
  await activate(secrets.locator("#pause-open"));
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

test("each chapter resumes, reviews its journal and resets only its own real passage checkpoint", async ({ game: page }) => {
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
    await expect(frame.locator("#previous")).toHaveCount(0);
    await activate(frame.locator("#journal-open"));
    await expect(frame.locator("#journal-lines li")).toHaveCount(4);
    expect(await raw(page, STORY_SAVE_KEYS[chapter])).toBe(saved);
    await activate(frame.locator("#menu-close"));
    await page.keyboard.press("ArrowLeft");
    await expect(frame.locator("#passage-count")).toHaveText(`4 / ${count(chapter)}`);
    expect((await checkpoint(page, chapter)).passageIndex).toBe(3);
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
  await test.info().attach(`wolves-ending-${test.info().project.name}`, {
    body: await frame.locator("#scene-region").screenshot({ path: test.info().outputPath("wolves-ending.png") }), contentType: "image/png"
  });
  await noOverflow(page, frame);
  await fittedChapter(frame);
  const completedSave = await raw(page, STORY_SAVE_KEYS.wolves);
  await page.reload();
  await screen(page, "home");
  await activate(page.getByRole("button", { name: "Continue story chapter", exact: true }));
  frame = await readyChapter(page, "wolves");
  await expect(frame.locator("body")).toHaveAttribute("data-stage", "ending");
  expect(await raw(page, STORY_SAVE_KEYS.wolves)).toBe(completedSave);
  await expect(frame.locator("#previous")).toHaveCount(0);
  await activate(frame.locator("#ending-journal"));
  await expect(frame.locator("#journal-lines li")).toHaveCount(TIMELINE.length);
  await activate(frame.locator("#menu-close"));
  expect(await raw(page, STORY_SAVE_KEYS.wolves)).toBe(completedSave);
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
  await activate(frame.locator("#dialogue-text"));
  expect((await checkpoint(page, "secrets")).passageIndex).toBe(CLIMB_INDEX);
  await fittedChapter(frame);
  await holdClimbToFirstBalcony(page, frame);
  await activate(frame.locator("#journal-open"));
  await expect(frame.locator("#journal-lines")).toContainText("Reached safe balcony 1 of 5.");
  await fittedChapter(frame);
  await activate(frame.locator("#menu-close"));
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
  await expect(frame.locator("#previous")).toHaveCount(0);
  await activate(frame.locator("#journal-open"));
  await expect(frame.locator("#journal-lines")).not.toContainText("Reached safe balcony");
  await activate(frame.locator("#menu-close"));
  await page.keyboard.press("p");
  await expect(frame.locator("body")).toHaveAttribute("data-stage", "climb");
  await home(page);
  frame = await openChapter(page, "secrets");
  await expect(frame.locator("body")).toHaveAttribute("data-stage", "climb");
  await expect(frame.locator("#checkpoint-note")).toContainText("Ground");
  await expect(frame.locator("#heard-lines li")).toHaveCount(0);
  await expect(frame.locator("#advance")).toBeDisabled();
  await unchanged();
  await home(page);
});

/** Hold shipped controls without altering game state or its clock. */
async function towerControls(page: Page, frame: FrameLocator) {
  const touch = !!test.info().project.use.hasTouch;
  const client = touch ? await page.context().newCDPSession(page) : undefined;
  const keys: Record<TowerControl, string> = { left: "a", right: "d", jump: "Space", climb: "w", listen: "e" };
  const held = new Set<TowerControl>();
  const order = Object.keys(keys) as TowerControl[];
  type TouchPoint = { id: number; x: number; y: number; radiusX: number; radiusY: number; force: number };
  let touchPoints: Map<TowerControl, TouchPoint> | undefined;
  // Observe trusted browser input only. This log never changes controls,
  // controller state, clocks or event propagation.
  const recorder = await frame.locator("body").evaluateHandle(body => {
    const events: { time: number; type: string; control: string | null; key: string | null; pointerId: number | null; trusted: boolean }[] = [];
    const types = ["pointerdown", "pointerup", "pointercancel", "lostpointercapture", "keydown", "keyup"];
    const record = (event: Event) => {
      const control = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-control]")?.dataset.control ?? null : null;
      if (control || event instanceof KeyboardEvent) events.push({
        time: event.timeStamp, type: event.type, control, key: event instanceof KeyboardEvent ? event.key : null,
        pointerId: event instanceof PointerEvent ? event.pointerId : null, trusted: event.isTrusted
      });
    };
    types.forEach(type => body.addEventListener(type, record, true));
    return { events, stop: () => types.forEach(type => body.removeEventListener(type, record, true)) };
  });
  async function assertPressed(controls: TowerControl[]) {
    await expect.poll(() => frame.locator('[data-control][aria-pressed="true"]').evaluateAll(buttons =>
      buttons.map(button => button.getAttribute("data-control")).sort()
    ), { message: `Only real held controls remain pressed: ${controls.join(", ") || "none"}` }).toEqual([...controls].sort());
  }
  async function releaseExcept(controls: TowerControl[]) {
    for (const control of order) {
      if (held.has(control) && !controls.includes(control)) {
        await page.keyboard.up(keys[control]);
        held.delete(control);
      }
    }
  }
  async function set(controls: TowerControl[], verify = true) {
    if (touch) {
      // touchMove with fewer contacts did not release omitted contacts in the
      // actual CI trace. Measure every visible target before holding any
      // movement: preparing the next chord's bounds while Right was down
      // walked off balcony 1 before Jump arrived. Controls stay fixed during
      // the climb; an explicit release invalidates them for the listening UI.
      if (!touchPoints) {
        expect(held.size).toBe(0);
        await frame.locator(".touch-controls").scrollIntoViewIfNeeded();
        const boxes = await Promise.all(order.map(control => frame.locator(`[data-control="${control}"]`).boundingBox()));
        touchPoints = new Map(order.map((control, index) => {
          const box = boxes[index];
          if (!box) throw new Error(`The ${control} touch control has no visible bounds`);
          return [control, { id: index + 1, x: box.x + box.width / 2, y: box.y + box.height / 2, radiusX: 2, radiusY: 2, force: 1 }];
        }));
      }
      const points = controls.map(control => touchPoints!.get(control)!);
      if (held.size) await client!.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      held.clear();
      if (points.length) {
        await client!.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: points });
        controls.forEach(control => held.add(control));
      }
    } else {
      // Stop horizontal motion before preparing another chord. Keyboard can
      // retain Climb between grip acquisition and vertical ascent.
      await releaseExcept(controls.filter(control => control !== "left" && control !== "right"));
      const additions = controls.filter(control => !held.has(control));
      if (additions.length && !held.size) await frame.locator("#tower-objective").click();
      for (const control of additions) {
        await page.keyboard.down(keys[control]);
        held.add(control);
      }
    }
    if (verify) await assertPressed(controls);
  }
  async function reach(step: TowerRouteStep) {
    // Observe the painted DOM before pressing a moving chord. Sequential
    // pressed/coordinate queries delayed the first desktop observation until
    // Bran had already walked off balcony 1. This observer never changes
    // input, game state, clocks, event propagation or rendering.
    const watch = await frame.locator("#secrets-canvas canvas").evaluateHandle((canvas, { target, controls }) => {
      const wanted = [...controls].sort();
      const read = () => ({
        x: Number(canvas.getAttribute("data-bran-x")), y: Number(canvas.getAttribute("data-bran-y")),
        checkpoint: Number(document.querySelector("#checkpoint-note")?.textContent?.match(/Safe balcony (\d)/)?.[1] ?? 0),
        pressed: [...document.querySelectorAll('[data-control][aria-pressed="true"]')].map(button => button.getAttribute("data-control")!).sort()
      });
      let observer: MutationObserver, timer: ReturnType<typeof setTimeout>;
      const stop = () => { observer.disconnect(); clearTimeout(timer); };
      const result = new Promise<ReturnType<typeof read> & { timedOut: boolean }>(resolve => {
        const inspect = () => {
          const observed = read();
          if (JSON.stringify(observed.pressed) === JSON.stringify(wanted)
            && observed.x >= target.minX && observed.x <= target.maxX
            && observed.y >= target.minY && observed.y <= target.maxY && observed.checkpoint >= target.checkpoint) {
            stop(); resolve({ ...observed, timedOut: false });
          }
        };
        observer = new MutationObserver(inspect);
        observer.observe(canvas, { attributes: true, attributeFilter: ["data-bran-x", "data-bran-y"] });
        observer.observe(document.querySelector("#checkpoint-note")!, { childList: true, characterData: true, subtree: true });
        observer.observe(document.querySelector(".touch-controls")!, { attributes: true, attributeFilter: ["aria-pressed"], subtree: true });
        timer = setTimeout(() => { stop(); resolve({ ...read(), timedOut: true }); }, 10000);
        inspect();
      });
      return { result, stop };
    }, { target: towerRouteTarget(step.goal), controls: step.controls });
    try {
      await set(step.controls, false);
      const observed = await watch.evaluate(record => record.result);
      // Stop horizontal input before any more observations or preparation.
      // Native touch still uses complete end/start gestures, never fake ups.
      if (step.controls.some(control => control !== "climb")) await set(["climb"], false);
      expect(observed.pressed, "the real controls were held at the observed goal").toEqual([...step.controls].sort());
      expect(observed.timedOut, `Real tower input reaches ${JSON.stringify(step.goal)}; last ${JSON.stringify(observed)}`).toBe(false);
      expect(towerRouteReached(step.goal, observed)).toBe(true);
    } finally {
      await watch.evaluate(record => record.stop());
      await watch.dispose();
    }
  }
  async function release() {
    if (touch && held.size) {
      await client!.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      held.clear();
    } else if (!touch) await releaseExcept([]);
    touchPoints = undefined;
    await assertPressed([]);
  }
  async function hold(controls: TowerControl[], until: () => Promise<void>) {
    try { await set(controls); await until(); }
    finally { await release(); }
  }
  return { reach, release, hold, close: async () => {
    try { await release(); }
    finally {
      const events = await recorder.evaluate(record => { record.stop(); return record.events; });
      const path = test.info().outputPath("legacy-tower-native-input.json");
      await writeFile(path, JSON.stringify(events, null, 2));
      await test.info().attach("legacy-tower-native-input", { path, contentType: "application/json" });
      await recorder.dispose();
      await client?.detach();
    }
  } };
}

test("full Secrets climb, listening retry, surviving ending and repeated completion preserve the tactical checkpoint", async ({ game: page }) => {
  test.setTimeout(240000);
  const unchanged = await tacticalSentinel(page);
  let frame = await openChapter(page, "secrets");
  await begin(frame, "secrets");
  for (let index = 0; index < CLIMB_INDEX; index++) await advance(frame);
  await expect(frame.locator("body")).toHaveAttribute("data-stage", "climb");
  const input = await towerControls(page, frame);
  try {
    for (const step of TOWER_CLIMB_ROUTE) await input.reach(step);
    await input.release();
    await expect(frame.locator("#tower-objective")).toHaveText("Listen in the wind");
    await expect(frame.locator("#advance")).toBeDisabled();
    await expect(frame.locator("#heard-lines li")).toHaveCount(0);
    await expect(frame.locator('[data-control][aria-pressed="true"]')).toHaveCount(0);
    await page.screenshot({ path: test.info().outputPath("secrets-window-earned.png") });

    // Start in a new quiet interval, not an arbitrary late point in the initial interval.
    await expect(frame.locator("#listen-cue")).toHaveAttribute("data-cue", "footsteps", { timeout: 15000 });
    await expect(frame.locator("#listen-cue")).toHaveText(/Wind covers the tower/, { timeout: 15000 });
    // Keep the same legitimate hold after hearing the first exchange. Its
    // completion starts warning/danger itself, so this deliberately earns a
    // retry without racing the end of an independently observed footsteps cue.
    await input.hold(["listen"], async () => {
      await expect(frame.locator("#heard-lines li")).toHaveCount(1, { timeout: 15000 });
      await expect(frame.locator("#tower-notice")).toContainText("Someone turns toward the window", { timeout: 10000 });
    });
    await expect(frame.locator("#heard-lines li")).toHaveCount(1);
    await expect(frame.locator("#advance")).toBeDisabled();
    await expect(frame.locator("#story-controls")).toHaveAttribute("data-kind", "speech");
    await expect(frame.locator("#speaker-name")).toHaveText("Cersei");
    await expect(frame.locator("#portrait-image")).toHaveAttribute("alt", /^Cersei,/);
    await fittedChapter(frame);
    expect((await checkpoint(page, "secrets")).passageIndex).toBe(CLIMB_INDEX);

    for (const heard of [2, 3]) {
      await expect(frame.locator("#listen-cue")).toHaveAttribute("data-cue", "footsteps", { timeout: 15000 });
      await expect(frame.locator("#listen-cue")).toHaveText(/Wind covers the tower/, { timeout: 15000 });
      await input.hold(["listen"], async () => {
        await expect(frame.locator("#heard-lines li")).toHaveCount(heard, { timeout: 15000 });
      });
    }
  } catch (error) {
    await page.screenshot({ path: test.info().outputPath("secrets-climb-failure.png") }).catch(() => undefined);
    throw error;
  } finally { await input.close(); }
  await expect(frame.locator("#tower-objective")).toHaveText("Conversation heard");
  await expect(frame.locator("#advance")).toBeEnabled();
  await advance(frame);
  await expect(frame.locator("body")).toHaveAttribute("data-stage", "secret");
  expect((await checkpoint(page, "secrets")).passageIndex).toBe(CLIMB_INDEX + 1);
  await expect(frame.locator("#dialogue-text")).toContainText("fully dressed");
  await advance(frame);
  await advance(frame);
  await expect(frame.locator("body")).toHaveAttribute("data-stage", "push");
  await expect(frame.locator("#dialogue-text")).toContainText("pulls Bran back onto the sill");
  await advance(frame);
  await expect(frame.locator("#dialogue-text")).toContainText("Then Jaime pushes");
  await advance(frame);
  await expect(frame.locator("body")).toHaveAttribute("data-stage", "aftermath");
  await expect(frame.locator("#dialogue-text")).toContainText("He is breathing");
  await advance(frame);
  await expect(frame.locator("#dialogue-text")).toContainText("remains in a coma");
  await advance(frame);
  await expect(frame.locator("#dialogue-text")).toContainText("loss of the use of his legs");
  await advance(frame);
  await expect(frame.locator("body")).toHaveAttribute("data-stage", "ending");
  await expect(frame.locator("#ending-overlay")).toContainText("Alive");
  expect((await checkpoint(page, "secrets")).passageIndex).toBe(PASSAGES.length);
  await noOverflow(page, frame);
  await fittedChapter(frame);
  await test.info().attach(`secrets-ending-${test.info().project.name}`, {
    body: await frame.locator("#scene-region").screenshot({ path: test.info().outputPath("secrets-ending.png") }), contentType: "image/png"
  });
  await activate(frame.locator("#pause-open"));
  await expect(frame.locator("#menu-dialog")).toBeVisible();
  await expect(frame.locator("#menu-dialog")).toBeInViewport();
  await fittedChapter(frame);
  if (test.info().project.use.hasTouch) await test.info().attach("secrets-mobile-chapter-menu", {
    body: await page.screenshot({ path: test.info().outputPath("secrets-mobile-chapter-menu.png") }), contentType: "image/png"
  });
  await activate(frame.locator("#resume"));
  const endingSave = await raw(page, STORY_SAVE_KEYS.secrets);
  await page.reload();
  await screen(page, "home");
  await activate(page.getByRole("button", { name: "Continue story chapter", exact: true }));
  frame = await readyChapter(page, "secrets");
  await expect(frame.locator("body")).toHaveAttribute("data-stage", "ending");
  expect(await raw(page, STORY_SAVE_KEYS.secrets)).toBe(endingSave);
  await activate(frame.locator("#story-continue"));
  await screen(page, "battle");
  await expect(page.locator("#pov-story-frame")).toHaveCount(0);
  await unchanged();
  await home(page);
  frame = await openChapter(page, "secrets");
  await expect(frame.locator("body")).toHaveAttribute("data-stage", "ending");
  await activate(frame.locator("#story-continue"));
  await screen(page, "battle");
  await unchanged();
  await home(page);
});

test("standalone chapter Back and Forward restore a live scene and validated saved passage", async ({ game: page }) => {
  test.setTimeout(120000);
  const unchanged = await tacticalSentinel(page);
  for (const chapter of ["wolves", "secrets"] as const) {
    const entry = chapter === "wolves" ? "/wolves-of-winterfell.html" : "/winterfell-secrets.html?tower=legacy";
    const other = chapter === "wolves" ? "/the-others-return.html" : "/wolves-of-winterfell.html";
    await page.goto(entry);
    await expect(page.locator("#asset-state")).toHaveText("The chapter is ready.", { timeout: 20000 });
    await activate(page.locator("#begin"));
    for (let n = 0; n < 2; n++) {
      await expect(page.locator("#advance")).toBeEnabled({ timeout: 15000 });
      await activate(page.locator("#advance"));
    }
    expect((await checkpoint(page, chapter)).passageIndex).toBe(2);
    await activate(page.locator("#pause-open"));
    await activate(page.locator("#credits-open"));
    await activate(page.locator("#panel-credits").getByRole("link", {
      name: chapter === "wolves" ? "The Others Return" : "Return to The Wolves of Winterfell", exact: true
    }));
    await expect(page).toHaveURL(url => url.pathname === other);
    await expect(page.locator("#asset-state")).toHaveText(chapter === "wolves" ? "The patrol is ready." : "The chapter is ready.", { timeout: 20000 });
    await page.goBack();
    await expect(page).toHaveURL(url => url.pathname + url.search === entry);
    await expect(page.locator("#asset-state")).toHaveText("The chapter is ready.", { timeout: 20000 });
    await expect(page.locator("#passage-count")).toHaveText(`3 / ${count(chapter)}`);
    await expect(page.locator(`#${chapter}-canvas canvas`)).toBeVisible();
    // Real Next proves that the restored canvas is not a disposed BFCache shell.
    await expect(page.locator("#advance")).toBeEnabled({ timeout: 15000 });
    await activate(page.locator("#advance"));
    expect((await checkpoint(page, chapter)).passageIndex).toBe(3);
    await page.goForward();
    await expect(page).toHaveURL(url => url.pathname === other);
    await page.goBack();
    await expect(page).toHaveURL(url => url.pathname + url.search === entry);
    await expect(page.locator("#asset-state")).toHaveText("The chapter is ready.", { timeout: 20000 });
    await expect(page.locator("#passage-count")).toHaveText(`4 / ${count(chapter)}`);
    await expect(page.locator("#advance")).toBeEnabled({ timeout: 15000 });
    await noOverflow(page);
    await unchanged();
  }
  await page.goto("/got-game.html?tower=legacy");
  await screen(page, "home");
});

async function fittedChapter(frame: FrameLocator) {
  const bounds = await frame.locator("#scene-region").evaluate(node => {
    const r = node.getBoundingClientRect();
    return { top:r.top, left:r.left, right:r.right, bottom:r.bottom, width:innerWidth, height:innerHeight,
      scrollHeight:document.documentElement.scrollHeight, scrollWidth:document.documentElement.scrollWidth };
  });
  expect(bounds.top).toBeGreaterThanOrEqual(0); expect(bounds.left).toBeGreaterThanOrEqual(0);
  expect(bounds.right).toBeLessThanOrEqual(bounds.width+1); expect(bounds.bottom).toBeLessThanOrEqual(bounds.height+1);
  if (await frame.locator(".touch-controls").isVisible()) {
    expect(bounds.bottom - bounds.top, "tower playfield fills the actual iframe viewport").toBeGreaterThanOrEqual(bounds.height - 1);
    const tops = await frame.locator(".touch-controls button").evaluateAll(buttons => buttons.map(button => button.getBoundingClientRect().top));
    expect(Math.max(...tops) - Math.min(...tops), "all five tower controls share one visible row").toBeLessThanOrEqual(1);
  }
  if (await frame.locator("#ending-overlay").isVisible()) {
    const separation = await frame.locator("#ending-overlay > .eyebrow").evaluate(heading => {
      const save = document.querySelector(".story-checkpoint")!.getBoundingClientRect();
      return heading.getBoundingClientRect().top - save.bottom;
    });
    expect(separation, "ending heading remains below the visible save-status banner").toBeGreaterThanOrEqual(8);
  }
  expect(bounds.scrollHeight).toBeLessThanOrEqual(bounds.height+1); expect(bounds.scrollWidth).toBeLessThanOrEqual(bounds.width+1);
  for (const selector of [".masthead", "#story-controls", "#tower-controls", "#menu-dialog"]) {
    const control = frame.locator(selector);
    if (await control.count() && await control.isVisible()) {
      const fits = await control.evaluate(node => {
        const r=node.getBoundingClientRect();
        return r.left>=0 && r.top>=0 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1;
      });
      expect(fits, `${selector} stays over the viewport playfield`).toBe(true);
    }
  }
}

test("chapter dialogue advances on scenery or text, keeps controls inert, distinguishes speech and fits the viewport", async ({ game: page }) => {
  test.setTimeout(120000);
  const unchanged = await tacticalSentinel(page);
  for (const chapter of ["wolves", "secrets"] as const) {
    const frame = await openChapter(page, chapter);
    await begin(frame, chapter);
    await expect(frame.locator("#previous")).toHaveCount(0);
    await expect(frame.locator("#story-controls")).toHaveAttribute("data-kind", "narration");
    await expect(frame.locator("#speaker-name")).toHaveText("Narrator");
    await expect(frame.locator("#dialogue-portrait")).toBeHidden();
    const opening = await frame.locator("#dialogue-text").textContent();
    await expect(frame.locator("#advance")).toBeEnabled({timeout:15000});
    await activate(frame.locator("#dialogue-text"));
    await expect(frame.locator("#passage-count")).toHaveText(`2 / ${count(chapter)}`);
    if (chapter === "secrets") {
      await expect(frame.locator("#story-controls")).toHaveAttribute("data-kind", "speech");
      await expect(frame.locator("#speaker-name")).toHaveText("Robert");
      await expect(frame.locator("#portrait-image")).toHaveAttribute("alt", "Robert, portrait from the existing character sheet");
      await expect.poll(() => frame.locator("#portrait-image").evaluate(node => (node as HTMLImageElement).naturalWidth)).toBe(160);
    }
    await expect(frame.locator("#advance")).toBeEnabled({timeout:15000});
    const scenery=frame.locator(`#${chapter}-canvas`);
    const size=await scenery.boundingBox(); expect(size).not.toBeNull();
    const options={position:{x:20,y:Math.floor(size!.height/2)}};
    if (test.info().project.use.hasTouch) await scenery.tap(options); else await scenery.click(options);
    await expect(frame.locator("#passage-count")).toHaveText(`3 / ${count(chapter)}`);
    if (chapter === "wolves") {
      await expect(frame.locator("#story-controls")).toHaveAttribute("data-kind", "speech");
      await expect(frame.locator("#speaker-name")).toHaveText("Eddard Stark");
      await expect(frame.locator("#portrait-image")).toHaveAttribute("alt", /^Eddard Stark,/);
      await expect(frame.locator("#portrait-image")).toBeVisible();
      await expect.poll(() => frame.locator("#portrait-image").evaluate(node => (node as HTMLImageElement).naturalWidth)).toBe(160);
      await expect(frame.locator("#portrait-source")).toHaveText("Character sheet");
    } else {
      await expect(frame.locator("#story-controls")).toHaveAttribute("data-kind", "narration");
      await expect(frame.locator("#dialogue-portrait")).toBeHidden();
    }
    const saved=await raw(page,STORY_SAVE_KEYS[chapter]);
    await activate(frame.locator("#journal-open"));
    await expect(frame.locator("#journal-lines li")).toHaveCount(3);
    await expect(frame.locator("#journal-lines")).toContainText(opening!);
    await expect(frame.locator('#journal-lines li[data-kind="speech"]')).toHaveCount(1);
    await activate(frame.locator("#journal-lines li").first().locator("p"));
    await fittedChapter(frame);
    expect(await raw(page,STORY_SAVE_KEYS[chapter])).toBe(saved);
    await test.info().attach(`${chapter}-journal-${test.info().project.name}`,{body:await page.screenshot(),contentType:"image/png"});
    await activate(frame.locator("#menu-close"));
    await page.keyboard.press("ArrowLeft");
    expect(await raw(page,STORY_SAVE_KEYS[chapter])).toBe(saved);
    await fittedChapter(frame);
    await test.info().attach(`${chapter}-dialogue-${test.info().project.name}`,{body:await page.screenshot(),contentType:"image/png"});
    await advance(frame);
    await expect(frame.locator("#passage-count")).toHaveText(`4 / ${count(chapter)}`);
    await unchanged();
    await home(page);
  }
});

// The immutable launcher serves only its allowlist; this dev-only preview is
// intentionally excluded. Scope the test by the verifier's established flag,
// not by a missing DOM element or a skipped packaged-story suite.
if (process.env.GOT_RELEASE_PACKAGE === "1") {
  base("immutable release excludes the private King's Landing cinematic and source bundle", async ({page}) => {
    await page.goto("/got-game.html");
    await expect(page.locator("#pov-view")).toBeVisible();
    await expect(page.locator("#review")).toHaveCount(0);
    for (const path of ["/dev/story/kings-landing.html", "/src/got-story/kingsLanding/main.ts",
      "/src/got-story/kingsLanding/story.ts", "/src/got-story/kingsLanding/style.css"]) {
      const response = await page.request.get(path);
      expect(response.status(), path).toBe(403);
      expect(await response.text()).not.toContain("Private scene review");
    }
  });
} else base("private cinematic uses real portraits, forward-only input and a read-only journal", async ({page}) => {
  const touch=Boolean(base.info().project.use.hasTouch);
  const use=(id:string)=>touch?page.locator(id).tap():page.locator(id).click();
  await page.goto("/dev/story/kings-landing.html");
  await page.evaluate(()=>{
    localStorage.setItem("got-story:campaign-handoff:v1","preserve campaign");
    localStorage.setItem("got-story:high-road-escape:v1","preserve battle");
    sessionStorage.setItem("story-control","preserve session");
  });
  const original=await page.evaluate(()=>({local:{...localStorage},session:{...sessionStorage}}));
  for (const viewport of [{width:320,height:640},{width:844,height:390}]) {
    await page.setViewportSize(viewport);
    await page.reload();
    const review=page.locator("#review");
    const fits=async()=> {
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      await expect(page.locator("#exchange")).toBeInViewport({ratio:0.98});
      await expect(page.locator("footer")).toBeInViewport({ratio:0.98});
    };
    for(const [index,p] of KING_STREET_PASSAGES.entries()){
      await expect(review).toHaveAttribute("data-passage",String(index));
      await expect(page.locator("#line")).toHaveText(p.text);
      await expect(page.locator("#exchange")).toHaveAttribute("data-kind",p.kind);
      await expect(page.locator("#shot")).toHaveAttribute("data-shot",p.shot);
      if(p.kind==="speech"){
        await expect(page.locator("#portrait")).toBeVisible();
        await expect.poll(()=>page.locator("#portrait").evaluate(img=>(img as HTMLImageElement).naturalWidth)).toBe(160);
        await expect(page.locator("#portrait")).toHaveAttribute("alt",p.speaker==="jaime"?"Jaime Lannister":"Eddard Stark");
      } else await expect(page.locator("#portrait")).toBeHidden();
      if(index<3) for(const id of ["#ned","#jaime","#horse"]) await expect.poll(()=>page.locator(id).evaluate(img=>(img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
      await fits();
      if(index===1){
        await page.screenshot({path:base.info().outputPath(`kings-landing-${viewport.width}-speech.png`)});
        await use("#journal-open");
        await expect(page.locator("#history li")).toHaveCount(2);
        await use("#journal-close");
        await expect(review).toHaveAttribute("data-passage",String(index));
        if(touch) await use("#next"); else { await page.locator("#next").focus(); await page.keyboard.press("Enter"); }
      } else if(index===0) await use("#line");
      else await use("#next");
    }
    await expect(page.locator("#next")).toBeHidden();
    await expect(page.locator("#progress")).toHaveText("Complete");
    await use("#line");
    await expect(review).toHaveAttribute("data-passage",String(KING_STREET_PASSAGES.length));
    await use("#journal-open");
    await expect(page.locator("#history li")).toHaveCount(KING_STREET_PASSAGES.length);
    await use("#journal-close");
    await expect(page.getByRole("button",{name:/previous|attack|turn|escape/i})).toHaveCount(0);
    expect(await page.evaluate(()=>({local:{...localStorage},session:{...sessionStorage}}))).toEqual(original);
  }
});

if(process.env.GOT_RELEASE_PACKAGE==="1"){
  base("immutable release excludes the post-High-Road story review route",async({page})=>{
    await page.goto("/got-game.html");
    const response=await page.request.get("/dev/story/post-high-road.html");
    expect(response.status()).toBe(403);
    await expect(page.getByTestId("post-high-road")).toHaveCount(0);
  });
}else base("post-High-Road source review resumes every POV once and never writes campaign saves",async({page,context})=>{
  const touch=Boolean(base.info().project.use.hasTouch);
  const use=(locator:Locator)=>touch?locator.tap():locator.click();
  const entry="/dev/story/post-high-road.html";
  const preserved={
    [POST_HIGH_ROAD_SAVE_KEY]:"campaign unchanged", "got-story:high-road-escape:v1":"four escapes",
    "got-story:wolfswood-rescue:v1":"rescue unchanged","got-story:campaign-handoff:v1":"Crossroads unchanged",
    "got-story:castle-black:v1":"practice unchanged","got-original:save:v1":"trials unchanged"
  };
  await page.goto(entry);
  await page.evaluate(entries=>Object.entries(entries).forEach(([k,v])=>localStorage.setItem(k,v)),preserved);
  await page.reload();
  const panel=page.getByTestId("post-high-road"), next=page.getByTestId("post-road-next");
  const saved=()=>page.evaluate(key=>localStorage.getItem(key),POST_HIGH_ROAD_REVIEW_KEY);
  await page.setViewportSize({width:320,height:640});
  const second=await context.newPage();await second.goto(entry);
  for(const [index,p] of POST_HIGH_ROAD_PASSAGES.entries()){
    await expect(panel).toHaveAttribute("data-stage",String(index));
    await expect(panel.locator(".post-road-location")).toHaveText(p.location);
    await expect(panel.locator(".post-road-text")).toHaveText(p.text);
    if(p.kind==="speech"){
      await expect(panel.locator(".post-road-face")).toBeVisible();
      await expect.poll(()=>panel.locator(".post-road-face").evaluate(img=>(img as HTMLImageElement).naturalWidth)).toBe(160);
    }else await expect(panel.locator(".post-road-face")).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await expect(panel.locator(".post-road-exchange")).toBeInViewport({ratio:0.94});
    await expect(panel.locator(".post-road-footer")).toBeInViewport({ratio:0.94});
    if(index===0){
      await use(panel.locator(".post-road-text"));
      const after=await saved();await use(second.getByTestId("post-road-next"));
      await expect(second.getByTestId("post-high-road")).toHaveAttribute("data-stage","1");
      expect(await saved()).toBe(after);await second.close();
    }else if(index===1){
      const prior=await saved();
      await use(panel.getByText("Journal · Story"));await expect(panel.locator(".post-road-journal li")).toHaveCount(2);
      expect(await saved()).toBe(prior);await use(panel.getByText("Journal · Story"));
      await page.reload();await expect(panel).toHaveAttribute("data-stage","1");
      if(touch)await use(next);else{await next.focus();await page.keyboard.press("Enter");}
    }else{
      if(index===3)await page.setViewportSize({width:844,height:390});
      await use(next);
    }
  }
  await expect(panel).toHaveAttribute("data-stage",String(POST_HIGH_ROAD_BRIEFING_INDEX));
  await expect(panel).toContainText("Rescue Bran; Osha must survive.");
  await expect(page.getByTestId("post-road-next")).toHaveCount(0);
  await expect(page.getByTestId("post-road-begin")).toHaveCount(0);
  const final=await saved();await page.reload();
  await expect(panel).toHaveAttribute("data-stage",String(POST_HIGH_ROAD_BRIEFING_INDEX));
  await use(page.getByTestId("post-road-return"));await use(page.getByRole("button",{name:"Continue story review"}));
  await expect(panel).toContainText("Rescue Bran; Osha must survive.");
  expect(await saved()).toBe(final);
  expect(await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(preserved))).toEqual(preserved);
});

if(process.env.GOT_RELEASE_PACKAGE==="1"){
  base("immutable release excludes the post-Wolfswood cinematic review route",async({page})=>{
    await page.goto("/got-game.html");
    for(const path of ["/dev/story/post-wolfswood.html","/src/got-story/postWolfswood/review.ts"]){
      const response=await page.request.get(path);expect(response.status(),path).toBe(403);
    }
    await expect(page.getByTestId("post-wolfswood")).toHaveCount(0);
  });
}else base("post-Wolfswood cinematic preserves battle Journal and all related slots through reload",async({page,context})=>{
  const touch=Boolean(base.info().project.use.hasTouch);
  const use=(locator:Locator)=>touch?locator.tap():locator.click();
  const entry="/dev/story/post-wolfswood.html";
  const preserved={
    [POST_WOLFSWOOD_SAVE_KEY]:"canonical story preserved",[POST_HIGH_ROAD_SAVE_KEY]:"briefing preserved",
    "got-story:high-road-escape:v1":"escape record","got-story:wolfswood-rescue:v1":"battle Journal and actions",
    "got-story:castle-black-tutorial:save:v1":"practice","got-prologue:release:v1":"archive","got-story:secrets-directed:save:v1":"directed","got-original:save:v1":"trials"
  };
  await page.goto(entry);await page.evaluate(entries=>Object.entries(entries).forEach(([k,v])=>localStorage.setItem(k,v)),preserved);
  await page.reload();await page.setViewportSize({width:320,height:640});
  const panel=page.getByTestId("post-wolfswood"),next=page.getByTestId("post-wood-next");
  const saved=()=>page.evaluate(key=>localStorage.getItem(key),POST_WOLFSWOOD_REVIEW_KEY);
  const second=await context.newPage();await second.goto(entry);
  for(const [index,p] of POST_WOLFSWOOD_PASSAGES.entries()){
    await expect(panel).toHaveAttribute("data-stage",String(index));
    await expect(panel.locator(".post-road-location")).toHaveText(p.location);
    await expect(panel.locator(".post-road-text")).toHaveText(p.text);
    if(p.kind==="speech"&&p.speaker==="catelyn"){
      await expect(panel.locator(".post-road-face")).toHaveAttribute("alt","Catelyn Stark");
      await expect.poll(()=>panel.locator(".post-road-face").evaluate(img=>(img as HTMLImageElement).naturalWidth)).toBe(160);
    }else{
      await expect(panel.locator(".post-road-face")).toHaveCount(0);
      if(p.kind==="speech")await expect(panel.locator(".post-wood-missing-face")).toContainText("Portrait pending");
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await expect(panel.locator(".post-road-exchange")).toBeInViewport({ratio:0.94});
    await expect(panel.locator(".post-road-footer")).toBeInViewport({ratio:0.94});
    if(index===0){
      await use(panel.locator(".post-road-text"));const now=await saved();
      await use(second.getByTestId("post-wood-next"));await expect(second.getByTestId("post-wolfswood")).toHaveAttribute("data-stage","1");
      expect(await saved()).toBe(now);await second.close();
    }else if(index===4){
      const prior=await saved();await use(panel.getByText("Journal · Story"));await expect(panel.locator(".post-road-journal li")).toHaveCount(5);
      await use(panel.getByText("Journal · Story"));expect(await saved()).toBe(prior);
      await page.reload();await expect(panel).toHaveAttribute("data-stage","4");
      if(touch)await use(next);else{await next.focus();await page.keyboard.press("Enter");}
    }else{
      if(index===5)await page.setViewportSize({width:844,height:390});
      await use(next);
    }
  }
  await expect(panel).toHaveAttribute("data-stage",String(POST_WOLFSWOOD_END_INDEX));
  await expect(panel).toContainText("No later chapter or encounter is unlocked");
  await expect(next).toHaveCount(0);
  const final=await saved();await page.reload();
  await expect(panel).toHaveAttribute("data-stage",String(POST_WOLFSWOOD_END_INDEX));
  await use(page.getByTestId("post-wood-return"));await use(page.getByRole("button",{name:"Continue story review"}));
  await expect(panel).toContainText("Vale sequence complete");expect(await saved()).toBe(final);
  expect(await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(preserved))).toEqual(preserved);
});

if(process.env.GOT_RELEASE_PACKAGE==="1"){
  base("immutable release excludes unapproved Tyrion portrait review and candidate files",async({page})=>{
    await page.goto("/got-game.html");
    for(const path of [
      "/dev/story/tyrion-face-review.html",
      "/dev/story/art-review/tyrion-neutral-candidate.png",
      "/dev/story/art-review/tyrion-resolve-candidate.png"
    ]){
      const response=await page.request.get(path);expect(response.status(),path).toBe(403);
    }
    await expect(page.getByTestId("tyrion-face-art-review")).toHaveCount(0);
  });
}else base("private Tyrion face review shows exact candidate slot sizes without touching story checkpoints",async({page})=>{
  const entry="/dev/story/tyrion-face-review.html";
  const preserved={"got-story:post-wolfswood:v1":"campaign unchanged","got-story:wolfswood-rescue:v1":"battle unchanged"};
  await page.goto(entry);
  await page.evaluate(entries=>{
    Object.entries(entries).forEach(([k,v])=>localStorage.setItem(k,v));
    sessionStorage.setItem("portrait-review-test","unchanged");
  },preserved);
  await page.reload();
  await expect(page.getByTestId("tyrion-face-art-review")).toContainText("Approval pending");
  await expect(page.getByTestId("tyrion-current").locator("img")).toHaveCount(0);
  await expect(page.getByTestId("narration-reference").locator("img")).toHaveCount(0);
  await expect(page.getByTestId("tyrion-neutral").locator("img")).toHaveAttribute("alt",/neutral expression; pending approval/);
  await expect(page.getByTestId("tyrion-resolve").locator("img")).toHaveAttribute("alt",/resolute expression; pending approval/);
  await expect(page.getByTestId("approved-reference").locator("img")).toHaveAttribute("alt",/Catelyn Stark/);
  const faces=page.locator(".post-road-face");
  await expect(faces).toHaveCount(3);
  for(const size of [{width:1280,height:900},{width:390,height:844},{width:320,height:640},{width:844,height:390}]){
    await page.setViewportSize(size);
    await expect.poll(()=>faces.evaluateAll(nodes=>nodes.map(n=>(n as HTMLImageElement).naturalWidth))).toEqual([160,160,160]);
    const widths=await faces.evaluateAll(nodes=>nodes.map(n=>Math.round(n.getBoundingClientRect().width)));
    expect(widths.every(width=>width>=64&&width<=96)).toBe(true);
    await noOverflow(page);
    await expect(page.getByTestId("narration-reference").locator("[data-kind=narration]")).toBeVisible();
    expect(await page.evaluate(()=>matchMedia("(prefers-reduced-motion: reduce)").matches)).toBe(true);
  }
  const speech=await page.getByTestId("tyrion-neutral").locator(".post-road-exchange").evaluate(e=>getComputedStyle(e).backgroundColor);
  const narration=await page.getByTestId("narration-reference").locator(".post-road-exchange").evaluate(e=>getComputedStyle(e).backgroundColor);
  expect(speech).not.toBe(narration);
  expect(await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(preserved))).toEqual(preserved);
  expect(await page.evaluate(()=>sessionStorage.getItem("portrait-review-test"))).toBe("unchanged");
  await page.setViewportSize({width:base.info().project.use.hasTouch?390:1280,height:900});
  await page.screenshot({path:base.info().outputPath("tyrion-face-review.png"),fullPage:true});
});
