import { expect, type Locator, type Page } from "@playwright/test";
import { writeFile } from "node:fs/promises";
import { captureStablePng } from "./stableCapture";
import { test as base } from "./localChrome";
import { LEGACY_STORY_KEY, TUTORIAL_KEY, tutorialCheckpoint as readTutorialCheckpoint } from "./prologueTutorial";

import { createTutorialCheckpoint, RELEASE_TUTORIAL_SAVE_KEY } from "../../src/got-prologue/tutorialPersistence";
import { ORIGINAL_SAVE_KEY } from "../../src/got-pov/originalCampaign";

// Source keeps the old demo's migration contract; the immutable package tests
// its shipped canonical host and separate tutorial namespace through real UI.
const packaged = process.env.GOT_RELEASE_PACKAGE === "1";
const PACKAGED_ARCHIVE_ENTRY = "/got-game.html?archive=prologue";
const PROLOGUE_KEY = packaged ? RELEASE_TUTORIAL_SAVE_KEY : TUTORIAL_KEY;
const TACTICAL_KEY = packaged ? ORIGINAL_SAVE_KEY : "got-pov:save:v1";
const tutorialCheckpoint = (page: Page) => readTutorialCheckpoint(page, PROLOGUE_KEY);
const test = base.extend<{ opening: Page }>({
  opening: async ({ page }, use) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(packaged ? PACKAGED_ARCHIVE_ENTRY : "/got-pov.html");
    if (packaged) await openPackagedTutorial(page);
    await expect(page.locator("body")).toHaveAttribute("data-pov-screen", "prologue");
    if (test.info().project.use.hasTouch) expect(await page.evaluate(() => navigator.maxTouchPoints)).toBeGreaterThan(0);
    await ready(page);
    await use(page);
    expect(errors).toEqual([]);
    await expect(page.locator("#pov-error")).toBeEmpty();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

const activate = (locator: Locator) => test.info().project.use.hasTouch ? locator.tap() : locator.click();
const story = (page: Page) => page.frameLocator("#pov-prologue-frame");
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const raw = (page: Page, key: string) => page.evaluate(name => localStorage.getItem(name), key);

async function openPackagedTutorial(page: Page) {
  await expect(page.locator("body")).toHaveAttribute("data-pov-screen", "home");
  await activate(button(page, "Resume archived White Walker tutorial"));
  await expect(page.locator("body")).toHaveAttribute("data-pov-screen", "prologue");
}

async function openTutorialFromBattle(page: Page) {
  if (packaged) {
    // The battle's View prologue control now opens the cinematic, not the archive.
    await activate(page.locator("#pov-home"));
    await openPackagedTutorial(page);
  } else await activate(button(page, "View prologue"));
  await ready(page);
}

async function reloadBattle(page: Page) {
  await page.reload();
  if (packaged) {
    await expect(page.locator("body")).toHaveAttribute("data-pov-screen", "home");
    await activate(button(page, "Continue"));
  }
  await expect(page.locator("body")).toHaveAttribute("data-pov-screen", "battle");
}

async function ready(page: Page) {
  // A package reload deliberately opens its main menu. Resume the tutorial by
  // the same public chapter button rather than injecting host or story state.
  if (packaged && await page.locator("body").getAttribute("data-pov-screen") === "home")
    await openPackagedTutorial(page);
  await expect(story(page).locator("#asset-state")).toHaveText("The patrol is ready.", { timeout: 20000 });
  await expect(story(page).locator("#resource-error")).not.toBeVisible();
  await expect(story(page).locator("#prologue-canvas canvas")).toBeVisible();
  await expect.poll(() => story(page).locator("body").evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}

async function next(page: Page) {
  await expect(story(page).locator("#advance")).toBeEnabled({ timeout: 15000 });
  await activate(story(page).locator("#advance"));
}

test("the opening is viewport-sized and forward-only, saves committed actions and restores uncommitted movement", async ({ opening: page }) => {
  test.setTimeout(120000);
  await expect(button(page, "Save game")).toBeDisabled();
  await activate(story(page).locator("#begin"));
  await expect(story(page).locator("#passage-count")).toHaveText("1 / 28");
  await expect(story(page).locator("#previous")).toHaveCount(0);
  await expect(story(page).locator("#story-controls")).toHaveAttribute("data-dialogue-kind", "speech");
  await expect(story(page).locator("#speaker-name")).toHaveText("Gared");
  await expect(story(page).locator("#dialogue-portrait")).toBeVisible();
  await expect(story(page).locator("#dialogue-portrait")).toHaveCSS("background-image", /gared/);
  await page.screenshot({path:test.info().outputPath("prologue-speech-viewport.png")});
  await expect(story(page).locator("#advance")).toBeEnabled();
  // A real tap on dialogue advances exactly once, with no Previous control.
  await activate(story(page).locator("#dialogue-text"));
  await expect(story(page).locator("#passage-count")).toHaveText("2 / 28");
  const dialogue = await story(page).locator("#dialogue-text").textContent();
  const saved = await raw(page, PROLOGUE_KEY);
  await page.reload(); await ready(page);
  await expect(story(page).locator("#passage-count")).toHaveText("2 / 28");
  await expect(story(page).locator("#dialogue-text")).toHaveText(dialogue!);
  expect(await raw(page, PROLOGUE_KEY)).toBe(saved);
  await activate(story(page).locator("#journal-open"));
  await expect(story(page).locator("#menu-dialog")).toBeVisible();
  await expect(story(page).locator("#journal-lines li")).toHaveCount(2);
  await expect(story(page).locator("#advance")).toBeDisabled();
  await activate(story(page).locator("#menu-close"));
  await expect(story(page).locator("#passage-count")).toHaveText("2 / 28");
  // The map background also counts as Next, not just the dialogue box.
  await expect(story(page).locator("#advance")).toBeEnabled();
  await activate(story(page).locator("#prologue-canvas canvas"));
  await expect(story(page).locator("#passage-count")).toHaveText("3 / 28");
  for (let index = 2; index < 5; index++) await next(page);
  await expect(story(page).locator("#passage-count")).toHaveText("6 / 28");
  await expect(story(page).locator("#story-controls")).toHaveAttribute("data-dialogue-kind", "narration");
  await expect(story(page).locator("#speaker-name")).toHaveText("Narrator");
  await expect(story(page).locator("#dialogue-portrait")).not.toBeVisible();
  await page.screenshot({path:test.info().outputPath("prologue-narration-grid-viewport.png")});
  await expect(story(page).locator("#advance")).toBeDisabled();
  const canvas = story(page).locator("#prologue-canvas canvas");
  await expect(canvas).toHaveAttribute("data-tutorial-grid", "true");
  await expect.poll(() => story(page).locator("body").evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1)).toBe(true);
  for (const selector of ["#tutorial-panel", "#story-controls", "#pause-open"]) {
    expect(await story(page).locator(selector).evaluate(node => { const r=node.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth; })).toBe(true);
  }
  await activate(story(page).getByRole("button", {name:"Will on the map", exact:true}));
  await activate(story(page).getByRole("button", {name:"Move Will to the blue square", exact:true}));
  await expect(canvas).toHaveAttribute("data-tutorial-will", "368,272");
  await expect(story(page).locator("#tutorial-wait")).toBeEnabled();
  await page.screenshot({path:test.info().outputPath("prologue-moved-action-menu-viewport.png")});
  expect((await tutorialCheckpoint(page)).tutorialProgress.approach).toBe(0);
  await page.reload(); await ready(page);
  await expect(canvas).not.toHaveAttribute("data-tutorial-preview", /.+/);
  await expect(canvas).toHaveAttribute("data-tutorial-will", "368,432");
  await expect(story(page).locator("#tutorial-wait")).toHaveCount(0);
  // No mandatory Back detour: the first destination can commit immediately.
  await activate(story(page).getByRole("button", {name:"Will on the map", exact:true}));
  await activate(story(page).getByRole("button", {name:"Move Will to the blue square", exact:true}));
  await expect(story(page).locator("#tutorial-wait")).toBeEnabled();
  await activate(story(page).locator("#tutorial-wait"));
  await page.reload(); await ready(page);
  expect((await tutorialCheckpoint(page)).tutorialProgress.approach).toBe(2);
  await expect(story(page).locator("body")).toHaveAttribute("data-tutorial-complete", "true");
  await expect(canvas).toHaveAttribute("data-tutorial-will", "368,272", { timeout: 15000 });
  await activate(story(page).locator("#journal-open"));
  await expect(story(page).locator("#journal-lines")).toContainText("Will moved to the ridge and waited.");
  await activate(story(page).locator('[data-panel="pause"]'));
  await activate(story(page).locator("#restart"));
  await expect(story(page).locator("#title-overlay")).toBeVisible();
  expect(await tutorialCheckpoint(page)).toMatchObject({ passageIndex: -1, tutorialProgress: { approach: 0, clash: 0, endTurn: 0, escape: 0 } });
});

test("movement visibly walks before commitment and Back restores the turn-start square", async ({ opening: page }) => {
  test.setTimeout(60000);
  await activate(story(page).locator("#begin"));
  for (let index=0;index<5;index++) await next(page);
  await activate(story(page).locator("#pause-open"));
  await story(page).locator("#reduced-motion").uncheck();
  await activate(story(page).locator("#menu-close"));
  const canvas=story(page).locator("#prologue-canvas canvas");
  await activate(story(page).getByRole("button",{name:"Will on the map",exact:true}));
  const movement=canvas.evaluate(node=>new Promise<string>((resolve,reject)=>{
    const observer=new MutationObserver(capture);const timeout=setTimeout(()=>{observer.disconnect();reject(new Error("No intermediate Will movement frame rendered"));},3000);
    function capture(){const pose=node.getAttribute("data-tutorial-will");if(pose&&pose!=="368,432"&&pose!=="368,272"){observer.disconnect();clearTimeout(timeout);resolve(pose);}}
    observer.observe(node,{attributes:true,attributeFilter:["data-tutorial-will"]});
  }));
  await activate(story(page).getByRole("button",{name:"Move Will to the blue square",exact:true}));
  expect(await movement).toMatch(/^368,/);
  await expect(canvas).toHaveAttribute("data-tutorial-will","368,272");
  await expect(story(page).locator("#tutorial-wait")).toBeEnabled();
  await activate(story(page).locator("#tutorial-back"));
  await expect(canvas).toHaveAttribute("data-tutorial-will","368,432");
  await activate(story(page).getByRole("button",{name:"Move Will to the blue square",exact:true}));
  await expect(story(page).locator("#tutorial-wait")).toBeEnabled();
  await activate(story(page).locator("#tutorial-wait"));
  await expect(canvas).toHaveAttribute("data-tutorial-will","368,272");
  await expect(story(page).locator("#tutorial-back")).toHaveCount(0);
  expect((await tutorialCheckpoint(page)).tutorialProgress.approach).toBe(2);
});

test("legacy and corrupt tutorial checkpoints preserve their raw data and the existing tactical save", async ({ opening: page }) => {
  test.setTimeout(90000);
  await activate(button(page, packaged ? "Go to trials" : "Open mechanics encounter"));
  await activate(button(page, "Start training encounter"));
  await activate(button(page, "Save game"));
  const tactical = await raw(page, TACTICAL_KEY);
  expect(JSON.parse(tactical!).screen).toBe("battle");
  const legacy = JSON.stringify({ schemaVersion: 1, gameId: "got-prologue", contentVersion: "others-return-bcb7860", passageIndex: 28 });
  // Migration input is isolated storage fault coverage. It cannot satisfy any
  // of the real-input tutorial gates exercised in the full opening workflow.
  await page.evaluate(({ key, value, tutorial }) => {
    localStorage.setItem(key, value);
    localStorage.removeItem(tutorial);
  }, { key: LEGACY_STORY_KEY, value: legacy, tutorial: PROLOGUE_KEY });
  await reloadBattle(page);
  await openTutorialFromBattle(page);
  if (packaged) {
    // The release explicitly does not consult the legacy story namespace.
    // Its presence must neither unlock lessons nor overwrite those old bytes.
    await expect(story(page).locator("#checkpoint-recovery")).not.toBeVisible();
    await expect(story(page).locator("#begin")).toBeEnabled();
    await expect(story(page).locator("#title-overlay")).toBeVisible();
    expect(await raw(page, PROLOGUE_KEY)).toBeNull();
  } else {
    await expect(story(page).locator("#checkpoint-recovery")).toBeVisible();
    await expect(story(page).locator("#begin")).toBeDisabled();
    await expect(story(page).locator("#checkpoint-replace")).toHaveText("Start tutorial");
    expect(await raw(page, LEGACY_STORY_KEY)).toBe(legacy);
    await activate(story(page).locator("#checkpoint-replace"));
    await expect(story(page).locator("#title-overlay")).toBeVisible();
    expect(await tutorialCheckpoint(page)).toMatchObject({ schemaVersion: 2, passageIndex: -1,
      tutorialProgress: { approach: 0, clash: 0, endTurn: 0, escape: 0 } });
  }
  expect(await raw(page, LEGACY_STORY_KEY)).toBe(legacy);
  await activate(story(page).locator("#begin"));
  await next(page);
  await expect(story(page).locator("#passage-count")).toHaveText("2 / 28");
  expect((await tutorialCheckpoint(page)).tutorialProgress).toEqual({ approach: 0, clash: 0, endTurn: 0, escape: 0 });
  // Fault injection affects only the scene's storage input, never a battle or
  // an earned-progress state used to replace normal gameplay validation.
  const broken = "{unsupported opening checkpoint";
  await page.evaluate(({ key, value }) => localStorage.setItem(key, value), { key: PROLOGUE_KEY, value: broken });
  await reloadBattle(page);
  await expect(page.locator("#pov-phase")).toHaveText(packaged ? "Player Phase · Turn 1" : "Player Phase · Turn 1/20");
  expect(await raw(page, TACTICAL_KEY)).toBe(tactical);
  await openTutorialFromBattle(page);
  await expect(story(page).locator("#checkpoint-recovery")).toBeVisible();
  await expect(story(page).locator("#begin")).toBeDisabled();
  expect(await raw(page, PROLOGUE_KEY)).toBe(broken);
  expect(await raw(page, LEGACY_STORY_KEY)).toBe(legacy);
  await activate(story(page).locator("#checkpoint-retry"));
  expect(await raw(page, PROLOGUE_KEY)).toBe(broken);
  await activate(story(page).locator("#checkpoint-unsaved"));
  await activate(story(page).locator("#begin"));
  await next(page);
  await expect(story(page).locator("#passage-count")).toHaveText("2 / 28");
  await expect(story(page).locator("#prologue-save-status")).toContainText("without checkpoint saves");
  expect(await raw(page, PROLOGUE_KEY)).toBe(broken);
  expect(await raw(page, TACTICAL_KEY)).toBe(tactical);
  await reloadBattle(page);
  await openTutorialFromBattle(page);
  await activate(story(page).locator("#checkpoint-replace"));
  await expect(story(page).locator("#checkpoint-confirm")).toBeVisible();
  await activate(story(page).locator("#checkpoint-confirm-cancel"));
  expect(await raw(page, PROLOGUE_KEY)).toBe(broken);
  await activate(story(page).locator("#checkpoint-replace"));
  await activate(story(page).locator("#checkpoint-confirm-replace"));
  await expect(story(page).locator("#checkpoint-recovery")).not.toBeVisible();
  const replacement = JSON.parse((await raw(page, PROLOGUE_KEY))!);
  expect(replacement).toMatchObject({ schemaVersion: 2, contentVersion: "others-return-bcb7860", passageIndex: -1,
    tutorialProgress: { approach: 0, clash: 0, endTurn: 0, escape: 0 } });
  expect(await raw(page, LEGACY_STORY_KEY)).toBe(legacy);
  expect(await raw(page, TACTICAL_KEY)).toBe(tactical);
  await activate(button(page, packaged ? "Go to trials" : "Return to encounter"));
  await expect(page.locator("body")).toHaveAttribute("data-pov-screen", "battle");
  await expect(page.locator("#pov-phase")).toHaveText(packaged ? "Player Phase · Turn 1" : "Player Phase · Turn 1/20");
  if (packaged) {
    expect(JSON.parse((await raw(page, TACTICAL_KEY))!)).toMatchObject({gameId: "got-original", screen: "battle"});
    await expect(page.locator("#pov-board .pov-tile")).toHaveCount(56);
  } else await expect(page.locator('#pov-party [data-unit-id="guard"] dd[data-stat="xp"]')).toHaveText("300");
});

async function countMeaningfullyDifferentPixels(page: Page, a: Buffer, b: Buffer): Promise<number> {
  return page.evaluate(async ([first, second]) => {
    const decode = async (encoded: string) => {
      const image = new Image();
      image.src = "data:image/png;base64," + encoded;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d")!;
      context.drawImage(image, 0, 0);
      return { width: image.width, height: image.height, data: context.getImageData(0, 0, image.width, image.height).data };
    };
    const [left, right] = await Promise.all([decode(first), decode(second)]);
    if (left.width !== right.width || left.height !== right.height) throw new Error("Comparison viewport changed.");
    let changed = 0;
    for (let i = 0; i < left.data.length; i += 4) {
      // Chrome compositing can differ by 1–2 channel levels without a scene change.
      if ([0, 1, 2, 3].some(channel => Math.abs(left.data[i + channel] - right.data[i + channel]) > 2)) changed++;
    }
    return changed;
  }, [a.toString("base64"), b.toString("base64")] as const);
}

test("the encounter visual lab compares the same real forecast and resets without saving", async ({ page }) => {
  test.skip(packaged, "The panel is intentionally not bundled.");
  const labURL = "/the-others-return.html?visual-lab=1";
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/the-others-return.html");
  await expect(page.locator("#begin")).toBeEnabled();
  await expect(page.locator("#encounter-visual-lab")).toHaveCount(0);
  const saved = { [PROLOGUE_KEY]: "keep this checkpoint byte for byte", [TACTICAL_KEY]: "keep this tactics save", "others-return-reduced-motion": "false" };
  await page.evaluate(values => {
    for (const [name, value] of Object.entries(values)) localStorage.setItem(name, value);
  }, saved);
  await page.goto(labURL);
  const lab = page.locator("#encounter-visual-lab");
  const canvas = page.locator("#prologue-canvas canvas");
  const map = page.locator("#prologue-canvas");
  const lesson = page.locator("#tutorial-panel");
  const forecast = page.locator("#tutorial-forecast");
  const openForecast = async () => {
    await activate(page.getByRole("button", { name: "Waymar on the map" }));
    await activate(page.getByRole("button", { name: "Other on the map" }));
    await expect(forecast).toHaveText("Waymar → Other · Parry · No damage in this opening clash.");
  };
  await expect(lesson).toHaveAttribute("data-lesson", "clash");
  await expect(canvas).toHaveAttribute("data-tutorial-grid", "true");
  await expect(page.locator("#checkpoint-recovery")).toBeHidden();
  await openForecast();
  const pose = await canvas.getAttribute("data-tutorial-waymar");
  const field = page.locator(".playfield");
  const geometry=()=>Promise.all([field,lab,lesson,forecast,page.locator("#tutorial-confirm-attack"),page.locator("#tutorial-back")].map(loc=>loc.boundingBox()));
  const capture = async (name: string) => {
    // Render the actual square sandbox HUD, never normalize screenshot pixels.
    await expect(lesson).toHaveCSS("border-radius","0px");
    const stable = await captureStablePng(async attempt => {
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      });
      // Preserve every attempt for diagnosis. No expected image is provided
      // to the guard; it only compares consecutive samples with one another.
      return field.screenshot({
        path: test.info().outputPath(name.replace(/\.png$/, `-settle-${attempt}.png`)),
        animations: "disabled", caret: "hide",
        style: "#turn-transition { visibility: hidden !important }",
      });
    });
    await writeFile(test.info().outputPath(name), stable);
    return stable;
  };
  const hit = (locator: Locator) => locator.evaluate(element => {
    const { left, top, width, height } = element.getBoundingClientRect();
    return element.contains(document.elementFromPoint(left + width / 2, top + height / 2));
  });
  const toolbar = await lab.boundingBox();
  const hud = await lesson.boundingBox();
  const stage = await field.boundingBox();
  expect(toolbar).not.toBeNull();
  expect(hud).not.toBeNull();
  expect(stage).not.toBeNull();
  expect(toolbar!.y + toolbar!.height).toBeLessThanOrEqual(stage!.y + 0.5);
  expect(toolbar!.y + toolbar!.height).toBeLessThanOrEqual(hud!.y + 0.5);
  expect(await hit(forecast)).toBe(true);
  expect(await hit(page.locator("#tutorial-confirm-attack"))).toBe(true);
  expect(await hit(lab.getByRole("button", { name: "B · Frost" }))).toBe(true);
  await page.screenshot({
    path: test.info().outputPath("forest-lab-live-viewport.png"), animations: "disabled", caret: "hide",
  });
  const original = await capture("forest-a-original.png");
  const originalGeometry=await geometry();expect(originalGeometry.every(rect=>rect!==null)).toBe(true);
  const bounds = await field.boundingBox();
  await activate(lab.getByRole("button", { name: "B · Frost" }));
  await expect(lab.getByRole("button", { name: "B · Frost" })).toHaveAttribute("aria-pressed", "true");
  await expect(map).not.toHaveCSS("filter", "none");
  await expect(forecast).toHaveAttribute("data-outcome", "parry");
  await expect(canvas).toHaveAttribute("data-tutorial-waymar", pose!);
  expect(await field.boundingBox()).toEqual(bounds);
  expect(await lab.boundingBox()).toEqual(toolbar);
  expect(await hit(forecast)).toBe(true);
  const frost = await capture("forest-b-frost.png");
  expect(await geometry()).toEqual(originalGeometry);
  expect(await countMeaningfullyDifferentPixels(page, original, frost)).toBeGreaterThan(100);
  await activate(page.locator("#tutorial-confirm-attack"));
  await expect(lesson).toHaveAttribute("data-complete", "true");
  await expect(page.locator("#tutorial-resolution")).toHaveText("The Other parried. Next: End Turn.");
  await activate(lab.getByRole("button", { name: "Reset clash" }));
  await expect(lab.getByRole("button", { name: "B · Frost" })).toHaveAttribute("aria-pressed", "true");
  await activate(lab.getByRole("button", { name: "A · Original" }));
  await expect(lesson).toHaveAttribute("data-complete", "false");
  await expect(canvas).toHaveAttribute("data-tutorial-grid", "true");
  await expect(forecast).toHaveCount(0);
  await openForecast();
  const reset=await capture("forest-a-reset.png");
  expect(await geometry()).toEqual(originalGeometry);
  await expect(canvas).toHaveAttribute("data-tutorial-waymar",pose!);
  await expect(forecast).toHaveAttribute("data-outcome","parry");
  expect(await countMeaningfullyDifferentPixels(page, original, reset)).toBe(0);
  await activate(page.locator("#tutorial-confirm-attack"));
  await expect(page.locator("#tutorial-resolution")).toHaveText("The Other parried. Next: End Turn.");
  for (const [key, value] of Object.entries(saved)) expect(await raw(page, key)).toBe(value);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test("the built prologue ignores the visual lab query", async ({ page }) => {
  test.skip(!packaged, "Release package verification only.");
  await page.goto("/the-others-return.html?visual-lab=1");
  await expect(page.locator("#begin")).toBeEnabled();
  await expect(page.locator("#encounter-visual-lab")).toHaveCount(0);
  await expect(page.locator("#title-overlay")).toBeVisible();
});

for (const height of [844, 650]) {
  test(`published tutorial forecast preserves all visible unit markers at 390×${height}`, async ({page}) => {
    test.skip(!packaged || !test.info().project.use.hasTouch, "Normal packaged mobile route only.");
    test.setTimeout(60_000);
    const errors: string[] = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.setViewportSize({width:390,height});
    const checkpoint = createTutorialCheckpoint(16,{approach:2,clash:0,endTurn:0,escape:0});
    await page.addInitScript(({key, value}) => {
      if (window === window.top && localStorage.getItem(key) === null) localStorage.setItem(key, value);
    },{key:PROLOGUE_KEY,value:JSON.stringify(checkpoint)});
    await page.goto(PACKAGED_ARCHIVE_ENTRY);
    await openPackagedTutorial(page);
    await ready(page);
    const prologue = story(page);
    await expect(prologue.getByRole("button",{name:"Reset clash"})).toHaveCount(0);
    const canvas = prologue.locator("#prologue-canvas canvas");
    const enemy = prologue.getByRole("button",{name:"Other on the map"});
    const forecast = prologue.locator("#tutorial-forecast");
    await expect(canvas).toHaveAttribute("data-tutorial-will-visible","true");
    await activate(prologue.getByRole("button",{name:"Waymar on the map"}));
    await activate(enemy);
    await expect(forecast).toHaveAttribute("data-outcome","parry");
    const capture = (hidePanel = false) => canvas.screenshot({
      animations: "disabled",
      style: `#turn-transition ${hidePanel ? ", #tutorial-panel" : ""} {visibility:hidden !important}`,
    });
    const markers = async (hidePanel = false) => page.evaluate(async encoded => {
      const img = new Image();
      img.src = "data:image/png;base64," + encoded;
      await img.decode();
      const cv = document.createElement("canvas");
      cv.width = img.width; cv.height = img.height;
      const ctx = cv.getContext("2d")!;
      ctx.drawImage(img, 0, 0);
      const {data} = ctx.getImageData(0, 0, cv.width, cv.height);
      const points: number[][] = [[], [], []];
      const colors = [[86, 207, 138], [76, 156, 255], [239, 85, 85]]; // Ally, player, enemy outlines.
      for (let i = 0; i < data.length; i += 4) {
        for (const [index, rgb] of colors.entries())
          if (rgb.every((channel, offset) => Math.abs(data[i + offset] - channel) <= 6)) points[index].push(i / 4);
      }
      return points;
    }, (await capture(hidePanel)).toString("base64"));
    const reference = await markers(true);
    for (const points of reference) expect(points.length).toBeGreaterThan(10);
    await expect.poll(async () => {
      const visible = (await markers()).map(points => new Set(points));
      return Math.min(...reference.map((points, index) => points.filter(pixel => visible[index].has(pixel)).length / points.length));
    }).toBeGreaterThan(.90);
    const panel = (await prologue.locator("#tutorial-panel").boundingBox())!;
    const chapter = (await prologue.locator(".scene-heading").boundingBox())!;
    const legend = (await prologue.locator(".unit-legend").boundingBox())!;
    const dialogue = (await prologue.locator("#story-controls").boundingBox())!;
    expect(panel.y).toBeGreaterThanOrEqual(chapter.y + chapter.height);
    expect(panel.y + panel.height).toBeLessThanOrEqual(Math.min(legend.y, dialogue.y));
    if (height === 844) {
      const board = (await canvas.boundingBox())!;
      expect(panel.y).toBeGreaterThanOrEqual(board.y + board.height);
    }
    for (const id of ["#tutorial-back", "#tutorial-confirm-attack"]) {
      const control = prologue.locator(id);
      const target = (await control.boundingBox())!;
      expect(target.width).toBeGreaterThanOrEqual(44);
      expect(target.height).toBeGreaterThanOrEqual(44);
      expect(target.y + target.height).toBeLessThanOrEqual(height);
      expect(await control.evaluate(element => {
        const rect = element.getBoundingClientRect();
        return element.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2));
      })).toBe(true);
    }
    await page.screenshot({path:test.info().outputPath(`embedded-forecast-390x${height}.png`),animations:"disabled",style:"#turn-transition {visibility:hidden !important}"});
    await activate(prologue.locator("#tutorial-back"));
    await expect(forecast).toHaveCount(0);
    expect(await tutorialCheckpoint(page)).toEqual(checkpoint);
    await activate(enemy);
    await activate(prologue.locator("#tutorial-confirm-attack"));
    await expect(prologue.locator("#tutorial-resolution")).toHaveText("The Other parried. Next: End Turn.");
    await expect.poll(async()=> (await tutorialCheckpoint(page)).tutorialProgress.clash).toBe(1);
    await page.reload();await ready(page);
    expect((await tutorialCheckpoint(page)).tutorialProgress.clash).toBe(1);
    await expect(prologue.getByRole("button",{name:"Reset clash"})).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test("published tutorial preserves book-aligned copy, dialogue kind and exact resume", async ({opening:page})=>{
  test.skip(!packaged, "Normal packaged chapter route only.");
  const chapter=story(page);
  const progress=chapter.locator("#passage-count"), dialogue=chapter.locator("#dialogue-text");
  const controls=chapter.locator("#story-controls"), portrait=chapter.locator("#dialogue-portrait");
  await activate(chapter.locator("#begin"));
  await expect(controls).toHaveAttribute("data-dialogue-kind","speech");
  await expect(dialogue).toHaveText("The light's gone. If we wait, we'll be feeling for the trail with our hands.");
  await expect(portrait).toBeVisible();
  await activate(dialogue);
  await expect(progress).toHaveText("2 / 28");
  const saved=await raw(page,PROLOGUE_KEY);
  expect(saved).toBeTruthy();
  await page.reload();await ready(page);
  await expect(progress).toHaveText("2 / 28");
  expect(await raw(page,PROLOGUE_KEY)).toBe(saved);
  await activate(chapter.locator("#journal-open"));
  const entries=chapter.locator("#journal-lines li");
  await expect(entries).toHaveCount(2);
  await expect(entries.first().locator("strong")).toHaveText("Gared");
  await activate(chapter.locator("#menu-close"));
  for(let i=3;i<=6;i++){await next(page);await expect(progress).toHaveText(`${i} / 28`);}
  await expect(controls).toHaveAttribute("data-dialogue-kind","narration");
  await expect(dialogue).toHaveText("Gared takes the reins. Farther up the ridge, the trees swallow Will and Waymar.");
  await expect(portrait).toBeHidden();
  await expect(chapter.locator("#advance")).toBeDisabled();
  await activate(chapter.locator("#journal-open"));
  await expect(entries.last().locator("strong")).toHaveText("Narration");
  await expect(entries.last()).toContainText("Gared takes the reins.");
});

test("published tutorial keyboard focus never confirms combat on forecast open",async ({page})=>{
  test.skip(!packaged || !!test.info().project.use.hasTouch, "Normal packaged desktop keyboard only.");
  const errors:string[]=[];
  page.on("pageerror", e=>errors.push(e.message));
  const checkpoint=createTutorialCheckpoint(16,{approach:2,clash:0,endTurn:0,escape:0});
  await page.addInitScript(({key,value})=>{
    if(window===window.top&&localStorage.getItem(key)===null)localStorage.setItem(key,value);
  },{key:PROLOGUE_KEY,value:JSON.stringify(checkpoint)});
  await page.goto(PACKAGED_ARCHIVE_ENTRY);
  await openPackagedTutorial(page);
  await ready(page);
  const chapter=story(page);
  const waymar=chapter.getByRole("button",{name:"Waymar on the map"});
  const other=chapter.getByRole("button",{name:"Other on the map"});
  const forecast=chapter.locator("#tutorial-forecast"), menu=chapter.locator("#menu-dialog");
  const attack=chapter.locator("#tutorial-confirm-attack"), back=chapter.locator("#tutorial-back");
  await expect(waymar).toBeVisible();
  for(let i=0;i<45;i++){
    await page.keyboard.press("Tab");
    if(await waymar.evaluate(el=>el===document.activeElement))break;
  }
  await expect(waymar).toBeFocused();
  await page.keyboard.press("Enter");await expect(other).toBeFocused();
  await page.keyboard.press("Escape");await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");await expect(menu).not.toBeVisible();await expect(other).toBeFocused();
  await page.keyboard.press("Space");await expect(forecast).toBeFocused();
  await expect(forecast).toHaveAttribute("data-outcome","parry");
  await page.keyboard.press("Space");
  await expect(chapter.locator("#tutorial-resolution")).toHaveCount(0);
  expect(await tutorialCheckpoint(page)).toEqual(checkpoint);
  await page.keyboard.press("Tab");await expect(attack).toBeFocused();
  await page.keyboard.press("Tab");await expect(back).toBeFocused();
  await page.keyboard.press("Enter");await expect(forecast).toHaveCount(0);await expect(other).toBeFocused();
  await page.keyboard.press("Enter");await expect(forecast).toBeFocused();
  await page.keyboard.press("Tab");await expect(attack).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(chapter.locator("#tutorial-resolution")).toHaveText("The Other parried. Next: End Turn.");
  await expect.poll(async()=> (await tutorialCheckpoint(page)).tutorialProgress.clash).toBe(1);
  await page.reload();await ready(page);
  expect((await tutorialCheckpoint(page)).tutorialProgress.clash).toBe(1);
  expect(errors).toEqual([]);
});

for(const {height,reflow} of [{height:650,reflow:false},{height:844,reflow:false},{height:844,reflow:true}]) test(`narrow archived forecast preserves semantic heading without an invisible Tab stop at 390×${height}${reflow?" with two-row legend":""}`,async({page})=>{
  await page.setViewportSize({width:390,height});
  const checkpoint=createTutorialCheckpoint(16,{approach:2,clash:0,endTurn:0,escape:0});
  await page.addInitScript(({key,value})=>{if(window===window.top&&localStorage.getItem(key)===null)localStorage.setItem(key,value);},
    {key:RELEASE_TUTORIAL_SAVE_KEY,value:JSON.stringify(checkpoint)});
  await page.goto(PACKAGED_ARCHIVE_ENTRY);
  await openPackagedTutorial(page);await ready(page);
  const chapter=story(page),waymar=chapter.getByRole("button",{name:"Waymar on the map"}),other=chapter.getByRole("button",{name:"Other on the map"});
  const heading=chapter.locator("#tutorial-focus-heading"),forecast=chapter.locator("#tutorial-forecast");
  const attack=chapter.locator("#tutorial-confirm-attack"),back=chapter.locator("#tutorial-back");
  if(reflow){
    // Reproduce Chromium CI's two-row legend even on a machine whose default
    // system font fits all four labels on one row. Do not hide/reduce any text.
    await chapter.locator(".unit-legend").evaluate(el=>{
      (el as HTMLElement).style.fontFamily="monospace";
      (el as HTMLElement).style.letterSpacing=".04em";
    });
    expect(await chapter.locator(".unit-legend").evaluate(el=>new Set(Array.from(el.querySelectorAll("span"),s=>Math.round(s.getBoundingClientRect().top))).size)).toBeGreaterThan(1);
  }
  const canvasBefore=(await chapter.locator("#prologue-canvas canvas").boundingBox())!;
  if(test.info().project.use.hasTouch){await waymar.tap();await other.tap();}
  else{
    await waymar.focus();await page.keyboard.press("Enter");await expect(other).toBeFocused();
    await page.keyboard.press("Space");await expect(forecast).toBeFocused();
  }
  await expect(forecast).toHaveAttribute("data-outcome","parry");
  const legend=chapter.locator(".unit-legend");
  await expect(legend).toContainText("Blue · Player");await expect(legend).toContainText("Red · Enemy");
  await expect(legend).toContainText("Green · Ally");await expect(legend).toContainText("Yellow · Support");
  expect(await legend.evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(12);
  expect(await legend.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
  const legendBox=(await legend.boundingBox())!,panelBox=(await chapter.locator("#tutorial-panel").boundingBox())!;
  expect(panelBox.y+panelBox.height).toBeLessThanOrEqual(legendBox.y);
  const canvas=chapter.locator("#prologue-canvas canvas");
  if(height===844){
    const board=(await canvas.boundingBox())!;
    expect(panelBox.y).toBeGreaterThanOrEqual(board.y+board.height);
    // The reserved lane belongs to the clash, not the forecast toggle. The
    // actual board remains in place when the player selects a target.
    for(const key of ["x","y","width","height"] as const)expect(Math.abs(board[key]-canvasBefore[key])).toBeLessThanOrEqual(.5);
    expect((await attack.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    expect((await back.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  const pixels=async(hidePanel=false)=>page.evaluate(async encoded=>{
    const img=new Image();img.src="data:image/png;base64,"+encoded;await img.decode();
    const cv=document.createElement("canvas");cv.width=img.width;cv.height=img.height;
    const ctx=cv.getContext("2d")!;ctx.drawImage(img,0,0);const{data}=ctx.getImageData(0,0,cv.width,cv.height);
    const colors=[[86,207,138],[76,156,255],[239,85,85]],points:number[][]=[[],[],[]];
    for(let i=0;i<data.length;i+=4)for(const [j,rgb] of colors.entries())if(rgb.every((c,offset)=>Math.abs(data[i+offset]-c)<=6))points[j].push(i/4);
    return points;
  },(await canvas.screenshot({animations:"disabled",style:`#turn-transition ${hidePanel?", #tutorial-panel":""} {visibility:hidden!important}`})).toString("base64"));
  const reference=await pixels(true);for(const p of reference)expect(p.length).toBeGreaterThan(10);
  await expect.poll(async()=>{const visible=(await pixels()).map(p=>new Set(p));return Math.min(...reference.map((p,i)=>p.filter(v=>visible[i].has(v)).length/p.length));}).toBeGreaterThan(.90);
  const hidden=await heading.evaluate(el=>({tabIndex:(el as HTMLElement).tabIndex,clipPath:getComputedStyle(el).clipPath,clip:getComputedStyle(el).clip,whiteSpace:getComputedStyle(el).whiteSpace}));
  expect(hidden.tabIndex).toBe(-1);expect(hidden.clipPath).toBe("inset(50%)");expect(hidden.clip).toMatch(/^rect\(0px,? 0px,? 0px,? 0px\)$/);expect(hidden.whiteSpace).toBe("nowrap");
  expect(await heading.ariaSnapshot()).toContain('heading "Attack" [level=3]');
  await expect(heading).not.toBeFocused();
  expect(await readTutorialCheckpoint(page,RELEASE_TUTORIAL_SAVE_KEY)).toEqual(checkpoint);
  if(!test.info().project.use.hasTouch){
    await page.keyboard.press("Space");await expect(chapter.locator("#tutorial-resolution")).toHaveCount(0);
    await page.keyboard.press("Tab");await expect(attack).toBeFocused();
    await page.keyboard.press("Tab");await expect(back).toBeFocused();
    await page.keyboard.press("Shift+Tab");await expect(attack).toBeFocused();
    await page.keyboard.press("Shift+Tab");await expect(heading).not.toBeFocused();
  }
  await activate(back);await expect(forecast).toHaveCount(0);
  expect(await readTutorialCheckpoint(page,RELEASE_TUTORIAL_SAVE_KEY)).toEqual(checkpoint);
});

test("archived prologue confirmation reload cannot paint a disposed Phaser scene",async({browser,baseURL})=>{
  test.setTimeout(90000);
  const touch=Boolean(test.info().project.use.hasTouch);
  const checkpoint=createTutorialCheckpoint(16,{approach:2,clash:0,endTurn:0,escape:0});
  for(let run=0;run<4;run++){
    const context=await browser.newContext({baseURL,viewport:{width:390,height:run%2?650:844},hasTouch:touch,isMobile:touch,reducedMotion:"reduce"});
    const errors:string[]=[];
    try{
      const page=await context.newPage();page.on("pageerror",error=>errors.push(error.stack??error.message));
      await page.addInitScript(({key,value})=>{if(window===window.top&&localStorage.getItem(key)===null)localStorage.setItem(key,value);},
        {key:RELEASE_TUTORIAL_SAVE_KEY,value:JSON.stringify(checkpoint)});
      const use=(locator:Locator)=>touch?locator.tap():locator.click();
      await page.goto(PACKAGED_ARCHIVE_ENTRY);await use(button(page,"Resume archived White Walker tutorial"));await ready(page);
      const chapter=story(page);
      await use(chapter.getByRole("button",{name:"Waymar on the map"}));await use(chapter.getByRole("button",{name:"Other on the map"}));
      await use(chapter.locator("#tutorial-confirm-attack"));
      await expect(chapter.locator("#tutorial-resolution")).toHaveText("The Other parried. Next: End Turn.");
      const committed=await raw(page,RELEASE_TUTORIAL_SAVE_KEY);expect(JSON.parse(committed!).tutorialProgress.clash).toBe(1);
      await page.reload();await use(button(page,"Resume archived White Walker tutorial"));await ready(page);
      await expect(chapter.locator("#tutorial-resolution")).toHaveText("The Other parried. Next: End Turn.");
      expect(await raw(page,RELEASE_TUTORIAL_SAVE_KEY)).toBe(committed);
      expect(errors,`archive unload/reload ${run+1}`).toEqual([]);
      await page.close();expect(errors,`archive close ${run+1}`).toEqual([]);
    }finally{await context.close();}
  }
});
