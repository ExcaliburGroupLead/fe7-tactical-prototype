import { expect, type Locator, type Page } from "@playwright/test";
import { test } from "./localChrome";
import { TIMELINE } from "../../src/got-prologue/model";
import { TIMELINE as WOLVES_TIMELINE } from "../../src/got-wolves/model";
import { DIRECTED_PASSAGES } from "../../src/got-secrets/story";
const CAMPAIGN_HANDOFF_KEY = "got-story:campaign-handoff:v1";
import { createTutorialCheckpoint, RELEASE_TUTORIAL_SAVE_KEY } from "../../src/got-prologue/tutorialPersistence";
import { initialTutorialProgress } from "../../src/got-prologue/tutorial";
import { directedPrologueCheckpoint, DIRECTED_PROLOGUE_KEY } from "../../src/got-prologue/directed";
import { CASTLE_BLACK_CONTENT, CASTLE_BLACK_KEY, createCastleBlackLesson } from "../../src/got-story/castleBlack/lesson";
import { orderedCheckpoint } from "../../src/got-story/orderedCheckpoint";
import { SECRETS_DIRECTED_SAVE_KEY } from "../../src/got-story/bridge";
import { createStoryCheckpoint, STORY_PASSAGE_COUNTS } from "../../src/got-story/persistence";

const activate = (node: Locator) => test.info().project.use.hasTouch ? node.tap() : node.click();
const byName = (page: Page, name: string) => page.getByRole("button", {name, exact:true});
const snapshot = (page: Page, key: string) => page.evaluate(key => localStorage.getItem(key), key);
const oldBytes = JSON.stringify(createTutorialCheckpoint(1, initialTutorialProgress()));

test("opening preserves every authored passage and never presents the archived tutorial controls", async ({page}) => {
  await page.goto("/got-game.html");
  await page.evaluate(({key,oldBytes}) => localStorage.setItem(key,oldBytes),{key:RELEASE_TUTORIAL_SAVE_KEY,oldBytes});
  await page.reload();
  await activate(byName(page,"The Others Return · cutscene"));
  const opening = page.frameLocator("#pov-prologue-frame");
  await expect(opening.locator("#begin")).toBeEnabled();
  await activate(opening.locator("#begin"));
  for (const [i, passage] of TIMELINE.entries()) {
    await expect(opening.locator("#dialogue-text")).toHaveText(passage.line.text);
    await expect(opening.locator("#tutorial-panel")).toBeHidden();
    await expect(opening.locator("#tutorial-map-controls button, #tutorial-panel button")).toHaveCount(0);
    await expect(opening.locator("canvas")).toHaveAttribute("data-tutorial-grid","false");
    await expect(opening.locator("#advance")).toBeEnabled({timeout:15000});
    await activate(i === 5 ? opening.locator("#dialogue-text") : opening.locator("#advance"));
  }
  await expect(opening.locator("#ending-overlay")).toBeVisible();
  await activate(opening.locator("#ending-journal"));
  await expect(opening.locator("#journal-lines li")).toHaveCount(TIMELINE.length);
  expect(JSON.parse((await snapshot(page,DIRECTED_PROLOGUE_KEY))!).index).toBe(TIMELINE.length);
  expect(await snapshot(page, RELEASE_TUTORIAL_SAVE_KEY)).toBe(oldBytes);
  await activate(opening.locator("#menu-close"));
  await activate(opening.getByRole("button",{name:"Continue to Wolves of Winterfell",exact:false}));
  await expect(page.locator("#pov-story-frame")).toHaveAttribute("src",/wolves-of-winterfell/);
  await expect(page.locator("body")).toHaveAttribute("data-pov-screen","wolves");
  await activate(page.locator("#pov-home"));
  await activate(byName(page,"Resume archived White Walker tutorial"));
  await expect(opening.locator("#dialogue-text")).toHaveText(TIMELINE[1].line.text);
  expect(await snapshot(page, RELEASE_TUTORIAL_SAVE_KEY)).toBe(oldBytes);
});

test("Winterfell leads to Jon's real movement, forecast and End Turn; committed lessons resume without touching either story", async ({page}) => {
  await page.goto("/got-game.html");
  const stories = [[SECRETS_DIRECTED_SAVE_KEY, JSON.stringify(createStoryCheckpoint("secrets-directed", STORY_PASSAGE_COUNTS["secrets-directed"]))],
    [RELEASE_TUTORIAL_SAVE_KEY, oldBytes]] as const;
  await page.evaluate(entries => entries.forEach(([key,value])=>localStorage.setItem(key,value)),stories);
  await page.reload();
  await activate(byName(page,"Winterfell Secrets"));
  const secrets = page.frameLocator("#pov-story-frame");
  await expect(secrets.locator("body")).toHaveAttribute("data-stage","ending");
  await activate(secrets.getByRole("link",{name:"Continue to Castle Black practice",exact:false}));
  const lesson = page.getByTestId("castle-lesson");
  await expect(lesson).toContainText(/Lesson 1 of 3/);
  for (const id of ["castle-tile-1-1","castle-tile-2-1","castle-back","castle-tile-2-1","castle-wait"]) await activate(page.getByTestId(id));
  expect(JSON.parse((await snapshot(page,CASTLE_BLACK_KEY))!).index).toBe(1);
  await page.reload(); await activate(byName(page,"Resume Castle Black tutorial"));
  await expect(lesson).toContainText(/Lesson 2 of 3/);
  for (const id of ["castle-tile-2-1","castle-tile-2-1","castle-attack","castle-tile-3-1"]) await activate(page.getByTestId(id));
  await expect(page.getByTestId("castle-forecast")).toHaveText(/Jon: \d+ damage, \d+% Hit, \d+% Crit.*Watch recruit: \d+ damage/);
  expect(JSON.parse((await snapshot(page,CASTLE_BLACK_KEY))!).index).toBe(1);
  await activate(page.getByTestId("castle-confirm"));
  await expect(page.locator("#pov-combat")).toBeHidden();
  await expect(lesson).toContainText(/Lesson 3 of 3/);
  await activate(page.getByTestId("castle-end-turn"));
  await expect(lesson).toContainText("Training complete");
  expect(JSON.parse((await snapshot(page,CASTLE_BLACK_KEY))!).index).toBe(3);
  for (const [key,value] of stories) expect(await snapshot(page,key)).toBe(value);
  expect(await snapshot(page,"got-original:save:v1")).toBeNull();
  await page.reload(); await activate(byName(page,"Resume Castle Black tutorial"));
  await expect(lesson).toContainText("Training complete");
});

test("directed opening resumes separately from a same-origin archived checkpoint", async ({page}) => {
  await page.goto("/got-game.html");
  const seed = { [DIRECTED_PROLOGUE_KEY]: "", [RELEASE_TUTORIAL_SAVE_KEY]: oldBytes };
  directedPrologueCheckpoint.save({getItem:key=>seed[key as keyof typeof seed] || null,
    setItem:(key,value)=>{seed[key as keyof typeof seed]=value;},removeItem:()=>{}}, 8);
  await page.evaluate(seed=>Object.entries(seed).forEach(([key,value])=>localStorage.setItem(key,value)),seed);
  await page.reload(); await activate(byName(page,"The Others Return · cutscene"));
  await expect(page.frameLocator("#pov-prologue-frame").locator("#dialogue-text")).toHaveText(TIMELINE[8].line.text);
  await activate(page.locator("#pov-home")); await activate(page.locator("#pov-start-campaign"));
  await expect(page.locator("body")).toHaveAttribute("data-pov-screen","briefing");
  for (const [key,value] of Object.entries(seed)) expect(await snapshot(page,key)).toBe(value);
});

const trialSlots = ["got-original:save:v1", "got-company-trials:progression:v2"] as const;
async function openSparring(page: Page) {
  const values: Record<string, string> = Object.fromEntries(trialSlots.map(key => [key, "preserve:" + key]));
  values[RELEASE_TUTORIAL_SAVE_KEY] = oldBytes;
  values[SECRETS_DIRECTED_SAVE_KEY] = JSON.stringify(createStoryCheckpoint("secrets-directed", STORY_PASSAGE_COUNTS["secrets-directed"]));
  orderedCheckpoint(CASTLE_BLACK_KEY, CASTLE_BLACK_CONTENT, 0, 3).save({
    getItem:key=>values[key] ?? null, setItem:(key,value)=>{values[key]=value;}, removeItem:key=>{delete values[key];}
  }, 1);
  await page.goto("/got-game.html");
  await page.evaluate(entries => Object.entries(entries).forEach(([key,value])=>localStorage.setItem(key,value)), values);
  await page.reload();
  await activate(byName(page, "Resume Castle Black tutorial"));
  for (const id of ["castle-tile-2-1","castle-tile-2-1","castle-attack","castle-tile-3-1"]) await activate(page.getByTestId(id));
  return values;
}

test("sparring shows ordered real pixel strikes before advancing, with keyboard and touch input", async ({page}) => {
  await page.emulateMedia({reducedMotion: "no-preference"});
  const seeded = await openSparring(page);
  const playback = page.getByRole("region", {name:"Combat playback"});
  await page.locator("#pov-combat").evaluate(region => {
    const roles: string[] = [];
    let previous = "";
    new MutationObserver(() => {
      const clip = (region as HTMLElement).dataset.clipId;
      const role = (region as HTMLElement).dataset.strikeRole;
      if (!clip || !role || clip === previous) return;
      previous = clip;
      roles.push(role);
      (region as HTMLElement).dataset.testPlayedRoles = roles.join(",");
    }).observe(region, {attributes:true, attributeFilter:["data-clip-id"]});
  });
  const confirm = page.getByTestId("castle-confirm");
  if (test.info().project.use.hasTouch) await confirm.tap();
  else { await confirm.focus(); await page.keyboard.press("Enter"); }
  await expect(playback).toHaveAttribute("data-trial-pixel","true");
  await expect(page.locator("#pov-combat-actor")).toHaveAttribute("data-pose", /swing|extend/);
  expect(await page.locator("#pov-view").evaluate(view => (view as HTMLElement).inert)).toBe(true);
  expect(JSON.parse((await snapshot(page,CASTLE_BLACK_KEY))!).index).toBe(2);
  const battle = createCastleBlackLesson(1);
  battle.clickTile({x:2,y:1}); battle.clickTile({x:2,y:1});
  battle.chooseWeapon(battle.state.units.lord.equippedItemId!); battle.clickTile({x:3,y:1});
  const result = battle.confirmCombat();
  if (result.kind !== "combat") throw new Error("Expected a resolved practice exchange");
  const seen = new Set<string>();
  const roles = result.rounds.map((strike, i) => {
    const role = i === 0 ? "initial" : seen.has(strike.actorId) ? "followup" : "counter";
    seen.add(strike.actorId); return role;
  });
  const expected = battle.state.log.filter(line => !/phase|turn/i.test(line)).slice(0,3).join(" ");
  await expect(playback).toBeHidden({timeout:10_000});
  await expect(page.locator("#pov-combat")).toHaveAttribute("data-test-played-roles",roles.join(","));
  await expect(page.getByTestId("castle-resolution")).toHaveText(expected);
  await expect(page.getByTestId("castle-end-turn")).toBeFocused();
  for (const [key,value] of Object.entries(seeded)) if (key !== CASTLE_BLACK_KEY) expect(await snapshot(page,key)).toBe(value);
});

test("skip and reload during sparring preserve the one committed lesson checkpoint", async ({page}) => {
  await page.emulateMedia({reducedMotion: "no-preference"});
  await openSparring(page);
  const playback = page.getByRole("region", {name:"Combat playback"});
  await activate(page.getByTestId("castle-confirm"));
  const saved = await snapshot(page, CASTLE_BLACK_KEY);
  await expect(playback).toBeVisible();
  if (test.info().project.use.hasTouch) await activate(playback.getByRole("button",{name:"Skip animation"}));
  else await page.keyboard.press("Escape");
  await expect(playback).toBeHidden();
  await expect(page.getByTestId("castle-end-turn")).toBeFocused();
  expect(await snapshot(page,CASTLE_BLACK_KEY)).toBe(saved);
  await openSparring(page);
  await activate(page.getByTestId("castle-confirm"));
  await expect(playback).toBeVisible();
  expect(await snapshot(page,CASTLE_BLACK_KEY)).toBe(saved);
  await page.reload(); await activate(byName(page,"Resume Castle Black tutorial"));
  await expect(page.getByTestId("castle-end-turn")).toBeEnabled();
  await expect(page.locator("#pov-combat")).toBeHidden();
  expect(JSON.parse((await snapshot(page, CASTLE_BLACK_KEY))!).index).toBe(2);
});

test("reduced motion keeps sparring stationary; a visual failure does not repeat the attack", async ({page}) => {
  const seeded = await openSparring(page);
  await page.evaluate(() => {
    const region = document.querySelector<HTMLElement>("#pov-combat")!;
    region.scrollIntoView = () => {
      const actor = region.querySelector<HTMLElement>("#pov-combat-actor")!;
      region.dataset.testStationary = String(actor.style.transform === "none" && actor.dataset.pose === "ready");
      throw new Error("synthetic view failure");
    };
  });
  await activate(page.getByTestId("castle-confirm"));
  await expect(page.locator("#pov-combat")).toHaveAttribute("data-reduced-motion","true");
  await expect(page.locator("#pov-combat")).toHaveAttribute("data-test-stationary","true");
  await expect(page.locator("#pov-combat")).toBeHidden();
  await expect(page.getByTestId("castle-resolution")).not.toBeEmpty();
  await expect(page.getByTestId("castle-end-turn")).toBeFocused();
  expect(JSON.parse((await snapshot(page,CASTLE_BLACK_KEY))!).index).toBe(2);
  for (const [key,value] of Object.entries(seeded)) if (key !== CASTLE_BLACK_KEY) expect(await snapshot(page,key)).toBe(value);
});

const castleBytes = (index: number) => JSON.stringify({version:1, content:CASTLE_BLACK_CONTENT, index});
const preservation = {
  [RELEASE_TUTORIAL_SAVE_KEY]:oldBytes,
  [DIRECTED_PROLOGUE_KEY]:JSON.stringify({version:1,content:"others-directed",index:0}),
  [SECRETS_DIRECTED_SAVE_KEY]:JSON.stringify(createStoryCheckpoint("secrets-directed", STORY_PASSAGE_COUNTS["secrets-directed"])),
  ...Object.fromEntries(trialSlots.map(key => [key, "preserve:" + key]))
};
async function expectOtherSlots(page: Page) {
  for (const [key,value] of Object.entries(preservation)) expect(await snapshot(page,key)).toBe(value);
}
async function openRecovery(page: Page, state: "unavailable" | "corrupt") {
  await page.goto("/got-game.html");
  await page.evaluate(entries => Object.entries(entries).forEach(([key,value])=>localStorage.setItem(key,value)), {
    ...preservation, ...(state === "corrupt" ? {[CASTLE_BLACK_KEY]:"invalid checkpoint"} : {})
  });
  await page.reload();
  await page.evaluate(({key,state}) => {
    const get = Storage.prototype.getItem;
    const set = Storage.prototype.setItem;
    document.body.dataset.castleReadBlocked = String(state === "unavailable");
    Storage.prototype.getItem = function(name) {
      if (name === key && document.body.dataset.castleReadBlocked === "true") throw new Error("synthetic read failure");
      return get.call(this,name);
    };
    Storage.prototype.setItem = function(name, value) {
      if (name === key && document.body.dataset.castleWriteBlocked === "true") throw new Error("synthetic write failure");
      return set.call(this,name,value);
    };
  }, {key:CASTLE_BLACK_KEY,state});
  await activate(byName(page,state === "corrupt" ? "Resume Castle Black tutorial" : "Castle Black · tutorial"));
  for (const id of ["castle-tile-1-1","castle-tile-2-1","castle-wait"]) await activate(page.getByTestId(id));
  await expect(page.getByTestId("castle-lesson")).toContainText(/Lesson 2 of 3/);
}
const unblockCastleRead = (page: Page) => page.evaluate(() => {delete document.body.dataset.castleReadBlocked;});

test("initial read retry to empty requires an explicit save and preserves the open drill on write failure", async ({page}) => {
  await openRecovery(page, "unavailable");
  await unblockCastleRead(page);
  await activate(page.getByTestId("castle-retry-load"));
  expect(await snapshot(page, CASTLE_BLACK_KEY)).toBeNull();
  await page.evaluate(() => {document.body.dataset.castleWriteBlocked = "true";});
  await activate(page.getByTestId("castle-save-open"));
  await expect(page.getByTestId("castle-save-status")).toContainText("could not be verified");
  await expect(page.getByTestId("castle-lesson")).toContainText(/Lesson 2 of 3/);
  expect(await snapshot(page, CASTLE_BLACK_KEY)).toBeNull();
  await page.evaluate(() => {delete document.body.dataset.castleWriteBlocked;});
  await activate(page.getByTestId("castle-save-open"));
  expect(await snapshot(page, CASTLE_BLACK_KEY)).toBe(castleBytes(1));
  await expectOtherSlots(page);
  await page.reload();
  await activate(byName(page,"Resume Castle Black tutorial"));
  await expect(page.getByTestId("castle-lesson")).toContainText(/Lesson 2 of 3/);
});

test("initial read retry discovers an existing valid checkpoint without replacing it or opening it automatically", async ({page}) => {
  await openRecovery(page, "unavailable");
  await page.evaluate(({key,value}) => localStorage.setItem(key,value),{key:CASTLE_BLACK_KEY,value:castleBytes(2)});
  await unblockCastleRead(page);
  await activate(page.getByTestId("castle-retry-load"));
  await expect(page.getByTestId("castle-lesson")).toContainText(/Lesson 2 of 3/);
  expect(await snapshot(page, CASTLE_BLACK_KEY)).toBe(castleBytes(2));
  await activate(page.getByTestId("castle-resume-saved"));
  await expect(page.getByTestId("castle-end-turn")).toBeVisible();
  expect(await snapshot(page, CASTLE_BLACK_KEY)).toBe(castleBytes(2));
  await expectOtherSlots(page);
});

test("corrupt restart is opt-in, preserves open practice on cancel, and survives reload after confirming", async ({page}) => {
  await openRecovery(page, "corrupt");
  page.once("dialog", dialog => dialog.dismiss());
  await activate(page.getByTestId("castle-restart-damaged"));
  await expect(page.getByTestId("castle-lesson")).toContainText(/Lesson 2 of 3/);
  expect(await snapshot(page, CASTLE_BLACK_KEY)).toBe("invalid checkpoint");
  page.once("dialog", dialog => dialog.accept());
  await activate(page.getByTestId("castle-restart-damaged"));
  await expect(page.getByTestId("castle-lesson")).toContainText(/Lesson 1 of 3/);
  expect(await snapshot(page, CASTLE_BLACK_KEY)).toBe(castleBytes(0));
  await expectOtherSlots(page);
  await page.reload();
  await activate(byName(page,"Resume Castle Black tutorial"));
  await expect(page.getByTestId("castle-lesson")).toContainText(/Lesson 1 of 3/);
});

test("corrupt restart rechecks against a newer checkpoint written during confirmation", async ({page}) => {
  await openRecovery(page, "corrupt");
  // Model a storage update while the owner is deciding, before confirmation returns.
  await page.evaluate(({key,value}) => {
    window.confirm = () => {localStorage.setItem(key,value); return true;};
  }, {key:CASTLE_BLACK_KEY,value:castleBytes(2)});
  await activate(page.getByTestId("castle-restart-damaged"));
  await expect(page.getByTestId("castle-lesson")).toContainText(/Lesson 2 of 3/);
  expect(await snapshot(page, CASTLE_BLACK_KEY)).toBe(castleBytes(2));
  await activate(page.getByTestId("castle-retry-load"));
  await activate(page.getByTestId("castle-resume-saved"));
  await expect(page.getByTestId("castle-end-turn")).toBeVisible();
  expect(await snapshot(page, CASTLE_BLACK_KEY)).toBe(castleBytes(2));
  await expectOtherSlots(page);
});

for (const motion of ["no-preference", "reduce"] as const) {
  test(`Castle Black yard proposal preserves the full practice flow and checkpoints (${motion})`, async ({ browser, baseURL }) => {
    const touch = Boolean(test.info().project.use.hasTouch);
    const width = touch ? 320 : 1280;
    const results = [];
    for (const style of ["control", "review"]) {
      const ctx = await browser.newContext({
        baseURL, hasTouch: touch, isMobile: touch, viewport: { width, height: touch ? 720 : 920 },
        reducedMotion: motion,
      });
      try {
        const page = await ctx.newPage();
        const use = async (locator: Locator) => {
          if (touch) await locator.tap();
          else { await locator.focus(); await page.keyboard.press("Enter"); }
        };
        await page.goto(style === "control" ? "/got-game.html" : "/got-game.html?castle-yard=review");
        expect(await snapshot(page, CASTLE_BLACK_KEY)).toBeNull();
        await page.evaluate(([key, value]) => localStorage.setItem(key, value), [
          SECRETS_DIRECTED_SAVE_KEY,
          JSON.stringify(createStoryCheckpoint("secrets-directed", STORY_PASSAGE_COUNTS["secrets-directed"])),
        ]);
        await page.reload();
        await use(byName(page, "Winterfell Secrets"));
        const cutscene = page.frameLocator("#pov-story-frame");
        await expect(cutscene.locator("body")).toHaveAttribute("data-stage", "ending");
        await use(cutscene.getByRole("link", { name: "Continue to Castle Black practice", exact: false }));
        const lesson = page.getByTestId("castle-lesson");
        const grid = page.getByRole("group", { name: "Practice grid" });
        const jon = grid.getByRole("button", { name: "Jon", exact: true });
        const recruit = grid.getByRole("button", { name: "Watch recruit", exact: true });
        await expect(jon).toBeVisible(); await expect(recruit).toBeVisible();
        await expect(jon).toBeEnabled(); await expect(recruit).toBeDisabled();
        await expect(jon.locator("svg[aria-hidden=true]")).toHaveCount(style === "review" ? 1 : 0);
        await expect(recruit.locator("svg[aria-hidden=true]")).toHaveCount(style === "review" ? 1 : 0);
        const bounds = await grid.getByRole("button").evaluateAll(nodes => nodes.map(node => {
          const { x, y, width, height } = node.getBoundingClientRect();
          const tile = node as HTMLButtonElement;
          return { x, y, width, height, id: tile.dataset.testid, disabled: tile.disabled, active: tile.dataset.active };
        }));
        if (motion === "no-preference") await grid.screenshot({ path: test.info().outputPath(`${style}-${width}-yard.png`) });
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await use(jon);
        await expect(page.getByTestId("castle-tile-2-1")).toHaveAttribute("data-active", "true");
        await use(page.getByTestId("castle-tile-2-1"));
        await use(page.getByTestId("castle-wait"));
        const move = await snapshot(page, CASTLE_BLACK_KEY);
        for (const id of ["castle-tile-2-1", "castle-tile-2-1", "castle-attack", "castle-tile-3-1"]) await use(page.getByTestId(id));
        const forecast = await page.getByTestId("castle-forecast").textContent();
        expect(forecast).toMatch(/Jon: \d+ damage, \d+% Hit, \d+% Crit.*Watch recruit:/);
        expect(await snapshot(page, CASTLE_BLACK_KEY)).toBe(move);
        if (motion === "no-preference") await lesson.screenshot({ path: test.info().outputPath(`${style}-${width}-forecast.png`) });
        await use(page.getByTestId("castle-confirm"));
        if (motion === "no-preference") {
          await expect(page.locator("#pov-combat-actor")).toHaveAttribute("data-pose", /swing|extend/);
          await page.locator("#pov-combat").screenshot({ path: test.info().outputPath(`${style}-${width}-swing.png`) });
        } else {
          await expect(page.locator("#pov-combat")).toHaveAttribute("data-reduced-motion", "true");
          await expect(page.locator("#pov-combat-actor")).toHaveAttribute("data-pose", "ready");
        }
        const fight = await snapshot(page, CASTLE_BLACK_KEY);
        expect(JSON.parse(fight!).index).toBe(2);
        await expect(page.locator("#pov-combat")).toBeHidden();
        const end = page.getByTestId("castle-end-turn");
        await expect(end).toBeFocused();
        await use(end);
        await expect(lesson).toContainText("Training complete");
        const finished = await snapshot(page, CASTLE_BLACK_KEY);
        expect(JSON.parse(finished!).index).toBe(3);
        await page.reload();
        await use(byName(page, "Resume Castle Black tutorial"));
        await expect(lesson).toContainText("Training complete");
        expect(await snapshot(page, CASTLE_BLACK_KEY)).toBe(finished);
        results.push({ bounds, move, forecast, fight, finished });
      } finally { await ctx.close(); }
    }
    expect(results[1]).toEqual(results[0]);
  });
}

for (const motion of ["no-preference", "reduce"] as const) {
  test(`Castle Black is playable with sequential keyboard focus in both yards (${motion})`, async ({ browser, baseURL }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), "Sequential desktop keyboard navigation");
    const receipts = [];
    for (const query of ["", "?castle-yard=review"]) {
      const context = await browser.newContext({baseURL, reducedMotion: motion});
      try {
        const page = await context.newPage();
        await page.goto("/got-game.html" + query);
        await page.evaluate(entries => Object.entries(entries).forEach(([key,value]) => localStorage.setItem(key,value)), preservation);
        await page.reload();
        async function tabTo(target: Locator) {
          for (let i = 0; i < 25; i++) {
            if (await target.evaluate(node => node.ownerDocument.activeElement === node)) return;
            await page.keyboard.press("Tab");
          }
          await expect(target).toBeFocused();
        }
        const press = (key = "Enter") => page.keyboard.press(key);
        const tile = (id: string) => page.getByTestId("castle-tile-" + id);
        const castle = (id: string) => page.getByTestId("castle-" + id);
        await tabTo(byName(page, "Winterfell Secrets"));
        await press();
        const scene = page.frameLocator("#pov-story-frame");
        await expect(scene.locator("body")).toHaveAttribute("data-stage", "ending");
        await tabTo(scene.getByRole("link", {name: "Continue to Castle Black practice"}));
        await press();
        await expect(castle("lesson")).toContainText("Lesson 1 of 3");
        await tabTo(tile("1-1"));
        await press();
        await expect(tile("2-1")).toBeFocused();
        await expect(tile("2-1")).toHaveCSS("outline-color", "rgb(245, 204, 116)");
        await press();
        await expect(castle("wait")).toBeFocused();
        expect(await snapshot(page, CASTLE_BLACK_KEY)).toBeNull();
        await press("Tab");
        await expect(castle("back")).toBeFocused();
        await press();
        await expect(castle("back")).toBeFocused();
        await press("Shift+Tab");
        await expect(tile("2-1")).toBeFocused();
        expect(await snapshot(page, CASTLE_BLACK_KEY)).toBeNull();
        await press();
        await expect(castle("wait")).toBeFocused();
        await press();
        await expect(tile("2-1")).toBeFocused();
        const move = await snapshot(page, CASTLE_BLACK_KEY);
        expect(move).toBe(castleBytes(1));
        await press();
        await expect(tile("2-1")).toBeFocused(); // Same tile is still a valid choice.
        await press();
        await expect(castle("attack")).toBeFocused();
        await press();
        await expect(tile("3-1")).toBeFocused();
        await press();
        await expect(castle("confirm")).toBeFocused();
        const forecast = await castle("forecast").textContent();
        expect(forecast).toMatch(/Jon: \d+ damage.*Watch recruit: \d+ damage/);
        await expect(castle("confirm")).toHaveAccessibleDescription(forecast!);
        await press("Tab");
        await expect(castle("back")).toBeFocused();
        await press();
        await expect(castle("back")).toBeFocused(); // Surviving Back keeps focus.
        await expect(castle("forecast")).toHaveCount(0);
        expect(await snapshot(page, CASTLE_BLACK_KEY)).toBe(move);
        await press("Shift+Tab");
        await expect(tile("3-1")).toBeFocused();
        await press();
        await expect(castle("confirm")).toBeFocused();
        await press();
        if (motion === "no-preference") await expect(page.getByRole("region", {name: "Combat playback"})).toBeVisible();
        await expect(castle("end-turn")).toBeFocused();
        const fight = await snapshot(page, CASTLE_BLACK_KEY);
        expect(fight).toBe(castleBytes(2));
        await press();
        await expect(page.getByRole("heading", {name: "Training complete"})).toBeFocused();
        await press("Tab");
        await expect(castle("done")).toBeFocused();
        const finished = await snapshot(page, CASTLE_BLACK_KEY);
        expect(finished).toBe(castleBytes(3));
        await expectOtherSlots(page);
        await page.reload();
        await tabTo(byName(page, "Resume Castle Black tutorial"));
        await press();
        await expect(castle("lesson")).toContainText("Training complete");
        expect(await snapshot(page, CASTLE_BLACK_KEY)).toBe(finished);
        receipts.push({move, forecast, fight, finished});
      } finally { await context.close(); }
    }
    expect(receipts[0]).toEqual(receipts[1]);
  });
}

test("clean campaign reaches one High Road briefing and independent practice replay never rewinds it", async ({page, context}) => {
  test.setTimeout(150_000);
  await page.goto("/got-game.html");
  expect(await snapshot(page, CAMPAIGN_HANDOFF_KEY)).toBeNull();
  await activate(byName(page, "The Others Return · cutscene"));
  const opening = page.frameLocator("#pov-prologue-frame");
  await activate(opening.locator("#begin"));
  for (const passage of TIMELINE) {
    await expect(opening.locator("#dialogue-text")).toHaveText(passage.line.text);
    await expect(opening.locator("#advance")).toBeEnabled({timeout:15000});
    await activate(opening.locator("#advance"));
  }
  await activate(opening.getByRole("button",{name:"Continue to Wolves of Winterfell",exact:false}));
  const story=page.frameLocator("#pov-story-frame");
  await expect(story.locator("#begin")).toBeEnabled({timeout:20000});
  await activate(story.locator("#begin"));
  for (let i=0;i<WOLVES_TIMELINE.length;i++) {
    await expect(story.locator("#passage-count")).toContainText(`${i+1} /`);
    await expect(story.locator("#advance")).toBeEnabled({timeout:15000});
    await activate(story.locator("#advance"));
  }
  await activate(story.locator("#story-continue"));
  await expect(story.locator("body")).toHaveAttribute("data-tower-edition","directed");
  await activate(story.locator("#begin"));
  for (let i=0;i<DIRECTED_PASSAGES.length;i++) {
    await expect(story.locator("#passage-count")).toContainText(`${i+1} /`);
    await expect(story.locator("#advance")).toBeEnabled({timeout:15000});
    await activate(story.locator("#advance"));
  }
  await activate(story.locator("#story-continue"));
  for (const id of ["castle-tile-1-1","castle-tile-2-1","castle-wait","castle-tile-2-1","castle-tile-2-1","castle-attack","castle-tile-3-1","castle-confirm"]) await activate(page.getByTestId(id));
  await expect(page.locator("#pov-combat")).toBeHidden();
  await activate(page.getByTestId("castle-end-turn"));
  await activate(page.getByTestId("castle-done"));
  const scene = page.getByTestId("campaign-handoff");
  await expect(scene).toHaveAttribute("data-campaign-stage","0");
  await expect(scene.locator('[data-kind="narration"]')).toContainText("Narration");
  await expect(scene.getByRole("img")).toHaveCount(0);
  await activate(scene.locator(".crossroads-text"));
  await expect(scene.locator('[data-kind="speech"]')).toContainText("Catelyn Stark · adapted dialogue");
  const face = scene.getByRole("img",{name:"Catelyn Stark"});
  await expect.poll(()=>face.evaluate(p=>(p as HTMLImageElement).naturalWidth)).toBe(160);
  expect(await face.evaluate(p=> {const r=p.getBoundingClientRect(); return r.width>=64 && r.left>=0 && r.right<=innerWidth;})).toBe(true);
  const exchange = scene.locator(".crossroads-exchange");
  expect(await exchange.evaluate(p=>p.scrollWidth<=p.clientWidth)).toBe(true);
  const stageOne = await snapshot(page,CAMPAIGN_HANDOFF_KEY);
  await activate(scene.getByText("Journal · Crossroads"));
  await expect(scene.locator("details li")).toHaveCount(2);
  expect(await snapshot(page,CAMPAIGN_HANDOFF_KEY)).toBe(stageOne);
  await activate(scene.getByText("Journal · Crossroads"));
  const next = page.getByTestId("campaign-next");
  if (test.info().project.use.hasTouch) await next.tap();
  else { await next.focus(); await page.keyboard.press("Enter"); }
  await expect(scene.locator('[data-kind="narration"]')).toContainText("The accusation is not proof");
  await expect(scene.getByRole("img")).toHaveCount(0);
  await activate(page.getByTestId("campaign-next"));
  await expect(scene).toContainText("High Road · Ambush briefing");
  await expect(scene).toContainText("Catelyn, Bronn, Tyrion and Morrec must each Escape");
  const saved=await snapshot(page,CAMPAIGN_HANDOFF_KEY);
  expect(JSON.parse(saved!).index).toBe(3);
  for(const key of [...trialSlots,RELEASE_TUTORIAL_SAVE_KEY,"got-story:secrets-canonical:save:v1","got-story:secrets:save:v1"]) expect(await snapshot(page,key)).toBeNull();
  const practice=await context.newPage();
  await practice.goto("/got-game.html");
  await activate(byName(practice,"Resume Castle Black tutorial"));
  await activate(practice.getByTestId("castle-replay"));
  expect(JSON.parse((await snapshot(practice,CASTLE_BLACK_KEY))!).index).toBe(0);
  expect(await snapshot(practice,CAMPAIGN_HANDOFF_KEY)).toBe(saved);
  await practice.close();
  await page.reload();
  await activate(byName(page,"Continue campaign"));
  await expect(scene).toHaveAttribute("data-campaign-stage","3");
  await expect(scene).toContainText("High Road · Ambush briefing");
  expect(await snapshot(page,CAMPAIGN_HANDOFF_KEY)).toBe(saved);
  for(const key of [...trialSlots,RELEASE_TUTORIAL_SAVE_KEY,"got-story:secrets-canonical:save:v1","got-story:secrets:save:v1"]) expect(await snapshot(page,key)).toBeNull();
});

test("Castle Black review captions meet a 12px floor and remain inside the real grid tiles",async({page})=>{
  await page.goto("/got-game.html?castle-yard=review");
  await page.evaluate(([key,value])=>localStorage.setItem(key,value),[
    SECRETS_DIRECTED_SAVE_KEY,JSON.stringify(createStoryCheckpoint("secrets-directed",STORY_PASSAGE_COUNTS["secrets-directed"]))]);
  await page.reload();await activate(byName(page,"Winterfell Secrets"));
  const chapter=page.frameLocator("#pov-story-frame");
  await activate(chapter.getByRole("link",{name:"Continue to Castle Black practice",exact:false}));
  const grid=page.getByRole("group",{name:"Practice grid"});
  for(const {width,reflow} of [{width:320,reflow:false},{width:375,reflow:false},{width:390,reflow:false},{width:1280,reflow:false},{width:1280,reflow:true}]){
    await page.setViewportSize({width,height:720});
    for(const name of ["Jon","Watch recruit"]){
      const button=grid.getByRole("button",{name,exact:true});
      const caption=button.locator(".castle-unit-label");
      await expect(caption).toHaveText(name);
      await expect(caption).toHaveAttribute("aria-hidden","true");
      if(reflow&&name==="Watch recruit"){
        // Reproduce hosted Chromium's wrapped two-line 1280px caption
        // without hiding text or reducing the 12px type floor.
        await caption.evaluate(el=>{(el as HTMLElement).style.fontFamily="monospace";(el as HTMLElement).style.letterSpacing=".04em";});
        expect(await caption.evaluate(el=>el.getBoundingClientRect().height/parseFloat(getComputedStyle(el).lineHeight))).toBeGreaterThan(1.5);
      }
      const sizes=await caption.evaluate(el=>{
        const label=el.getBoundingClientRect(),tile=el.parentElement!.getBoundingClientRect(),sprite=el.parentElement!.querySelector("svg")!.getBoundingClientRect();
        return {font:parseFloat(getComputedStyle(el).fontSize),fit:label.left>=tile.left&&label.right<=tile.right&&label.top>=tile.top&&label.bottom<=tile.bottom&&el.scrollWidth<=el.clientWidth,spriteGap:label.top-sprite.bottom,tileHeight:tile.height};
      });
      expect(sizes.font,`${width}px ${name} computed font`).toBeGreaterThanOrEqual(12);
      expect(sizes.fit,`${width}px ${name} caption fits`).toBe(true);
      expect(sizes.spriteGap,`${width}px ${name} sprite clear of caption`).toBeGreaterThanOrEqual(-1);
      expect(sizes.tileHeight).toBeGreaterThanOrEqual(44);
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
  await grid.getByRole("button",{name:"Watch recruit",exact:true}).locator(".castle-unit-label").evaluate(el=>{(el as HTMLElement).style.removeProperty("font-family");(el as HTMLElement).style.removeProperty("letter-spacing");});
  await page.setViewportSize({width:320,height:720});
  if(!test.info().project.use.hasTouch){
    const jon=grid.getByRole("button",{name:"Jon",exact:true});await jon.focus();await expect(jon).toBeFocused();await page.keyboard.press("Enter");
  } else await activate(grid.getByRole("button",{name:"Jon",exact:true}));
  await expect(page.getByTestId("castle-tile-2-1")).toHaveAttribute("data-active","true");
});
