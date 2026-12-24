import { expect, type Locator, type Page } from "@playwright/test";
import { test } from "./localChrome";
import { TIMELINE } from "../../src/got-prologue/model";
import { TIMELINE as WOLVES_TIMELINE } from "../../src/got-wolves/model";
import { DIRECTED_PASSAGES } from "../../src/got-secrets/story";
const CAMPAIGN_HANDOFF_KEY = "got-story:campaign-handoff:v1";
const HIGH_ROAD_SAVE_KEY = "got-story:high-road-escape:v1";
import { createTutorialCheckpoint, RELEASE_TUTORIAL_SAVE_KEY } from "../../src/got-prologue/tutorialPersistence";
import { initialTutorialProgress } from "../../src/got-prologue/tutorial";
import { directedPrologueCheckpoint, DIRECTED_PROLOGUE_KEY } from "../../src/got-prologue/directed";
import { CASTLE_BLACK_CONTENT, CASTLE_BLACK_KEY, createCastleBlackLesson } from "../../src/got-story/castleBlack/lesson";
import { orderedCheckpoint } from "../../src/got-story/orderedCheckpoint";
import { SECRETS_DIRECTED_SAVE_KEY } from "../../src/got-story/bridge";
import { createStoryCheckpoint, STORY_PASSAGE_COUNTS } from "../../src/got-story/persistence";
import { replayHighRoad,openHighRoad,type Input } from "../../src/got-story/highRoad/tape";
import { POST_HIGH_ROAD_SAVE_KEY } from "../../src/got-story/postHighRoad/checkpoint";
import { POST_HIGH_ROAD_PASSAGES,POST_HIGH_ROAD_BRIEFING_INDEX } from "../../src/got-story/postHighRoad/story";
import { WOLFSWOOD_RESCUE_SAVE_KEY,replayWolfswoodRescue,openWolfswoodRescue,type WolfswoodInput } from "../../src/got-story/wolfswood/tape";
import {POST_WOLFSWOOD_SAVE_KEY} from "../../src/got-story/postWolfswood/checkpoint";
import {POST_WOLFSWOOD_PASSAGES,POST_WOLFSWOOD_END_INDEX} from "../../src/got-story/postWolfswood/story";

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

test("clean campaign goes from original opening through Wolfswood rescue and Vale cinematic; practice and stale story tabs never rewind it", async ({page, context}) => {
  test.setTimeout(310_000);
  await page.goto("/got-game.html");
  expect(await snapshot(page, CAMPAIGN_HANDOFF_KEY)).toBeNull();
  expect(await snapshot(page, POST_HIGH_ROAD_SAVE_KEY)).toBeNull();
  expect(await snapshot(page, WOLFSWOOD_RESCUE_SAVE_KEY)).toBeNull();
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
  await activate(page.getByTestId("campaign-next"));
  await expect(scene).toContainText("Catelyn Stark · adapted dialogue");
  await expect.poll(()=>scene.getByRole("img",{name:"Catelyn Stark"}).evaluate(p=>(p as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await activate(page.getByTestId("campaign-next"));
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
  await activate(page.getByTestId("campaign-battle"));
  const road=page.getByTestId("high-road");
  const tile=(name:string)=>road.locator(`[data-tile="${name}"]`);
  const cmd=(name:string)=>road.locator("#"+name);
  const move=async(from:string,to:string,action:string)=>{await activate(tile(from));await activate(tile(to));await activate(cmd(action));};
  await expect(road).toContainText("High Road Ambush");
  await expect(tile("B4")).toHaveClass(/unit-support/);
  await expect(tile("B4")).toHaveAttribute("aria-label",/Chapter support · Must escape/);
  const roadPicker=road.locator(".tactical-tile-picker");
  await expect(tile("H3")).toBeDisabled();
  await expect(road.locator("#board button[tabindex='0']")).toHaveCount(1);
  if(!test.info().project.use.hasTouch){
    await road.locator("#board button[tabindex='0']").focus();await page.keyboard.press("End");
    await expect(road.locator("#board button[tabindex='0']")).toBeFocused();
  }
  await activate(roadPicker.locator("summary"));await roadPicker.locator("select").selectOption("C3");
  expect((await roadPicker.getByRole("button",{name:"Select tile"}).boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await activate(roadPicker.getByRole("button",{name:"Select tile"}));await roadPicker.locator("select").selectOption("F3");
  await activate(roadPicker.getByRole("button",{name:"Select tile"}));await activate(cmd("wait"));
  await move("B3","E3","wait");await move("B4","D4","wait");await move("A4","C3","wait");
  await move("F3","H3","escape");
  await expect(cmd("status")).toHaveAttribute("data-escaped","1");
  const checkpoint=await snapshot(page,HIGH_ROAD_SAVE_KEY); expect(checkpoint).not.toBeNull();
  await page.reload(); await activate(byName(page,"Continue campaign"));await activate(page.getByTestId("campaign-battle"));
  await expect(cmd("status")).toHaveAttribute("data-escaped","1");
  expect(await snapshot(page,HIGH_ROAD_SAVE_KEY)).toBe(checkpoint);
  await move("E3","H3","escape");await move("C3","H3","escape");
  await expect(cmd("status")).toHaveAttribute("data-escaped","3");
  await expect(cmd("status")).toHaveAttribute("data-outcome","in-progress");
  await move("D4","H3","escape");
  await expect(cmd("status")).toHaveAttribute("data-outcome","escaped");
  await expect(tile("F2")).toHaveAttribute("aria-label",/North raider/);
  const finished=await snapshot(page,HIGH_ROAD_SAVE_KEY);
  await activate(cmd("high-road-continue"));
  const post=page.getByTestId("post-high-road");
  await expect(post).toHaveAttribute("data-stage","0");await expect(post).toContainText("The Eyrie");
  expect(await snapshot(page,HIGH_ROAD_SAVE_KEY)).toBe(finished);
  await activate(post.locator(".post-road-text"));
  await expect(post).toHaveAttribute("data-stage","1");await expect(post.locator(".post-road-exchange")).toHaveAttribute("data-kind","speech");
  await expect(post.getByRole("img",{name:"Catelyn Stark"})).toBeVisible();
  const stale=await context.newPage();await stale.goto("/got-game.html");await activate(byName(stale,"Continue campaign"));
  await expect(stale.getByTestId("post-high-road")).toHaveAttribute("data-stage","1");
  await activate(page.getByTestId("post-road-next"));await expect(post).toHaveAttribute("data-stage","2");
  const stage2=await snapshot(page,POST_HIGH_ROAD_SAVE_KEY);
  await activate(stale.getByTestId("post-road-next"));await expect(stale.getByTestId("post-high-road")).toHaveAttribute("data-stage","2");
  expect(await snapshot(stale,POST_HIGH_ROAD_SAVE_KEY)).toBe(stage2);await stale.close();
  await page.reload();await activate(byName(page,"Continue campaign"));await expect(post).toHaveAttribute("data-stage","2");
  for(let index=2;index<POST_HIGH_ROAD_BRIEFING_INDEX;index++){
    await expect(post).toHaveAttribute("data-stage",String(index));await expect(post.locator(".post-road-text")).toHaveText(POST_HIGH_ROAD_PASSAGES[index].text);
    await expect(post.locator(".post-road-exchange")).toHaveAttribute("data-kind",POST_HIGH_ROAD_PASSAGES[index].kind);
    await activate(page.getByTestId("post-road-next"));
  }
  await expect(post).toHaveAttribute("data-stage",String(POST_HIGH_ROAD_BRIEFING_INDEX));
  await expect(post).toContainText("Rescue Bran; Osha must survive.");
  const briefing=await snapshot(page,POST_HIGH_ROAD_SAVE_KEY);expect(briefing).not.toBeNull();
  expect(await snapshot(page,WOLFSWOOD_RESCUE_SAVE_KEY)).toBeNull();
  await page.reload();await activate(byName(page,"Continue campaign"));await expect(post).toHaveAttribute("data-stage",String(POST_HIGH_ROAD_BRIEFING_INDEX));
  expect(await snapshot(page,POST_HIGH_ROAD_SAVE_KEY)).toBe(briefing);expect(await snapshot(page,WOLFSWOOD_RESCUE_SAVE_KEY)).toBeNull();
  await activate(page.getByTestId("post-road-begin"));
  const wood=page.getByTestId("wolfswood-rescue"),woodTile=(name:string)=>wood.locator(`[data-tile="${name}"]`),woodCmd=(id:string)=>wood.locator("#ww-"+id);
  const attack=async(from:string,to:string,target:string)=>{await activate(woodTile(from));await activate(woodTile(to));await activate(woodCmd("attack"));await activate(woodTile(target));};
  await expect(woodCmd("status")).toHaveAttribute("data-outcome","in-progress");
  await expect(woodTile("G2")).toHaveClass(/unit-neutral/);await expect(woodTile("G2")).toHaveAttribute("aria-disabled","true");
  const woodPicker=wood.locator(".tactical-tile-picker");await expect(woodTile("G2")).toBeDisabled();
  await expect(wood.locator("#ww-board button[tabindex='0']")).toHaveCount(1);
  await activate(woodPicker.locator("summary"));await woodPicker.locator("select").selectOption("B3");
  expect((await woodPicker.getByRole("button",{name:"Select tile"}).boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await activate(woodPicker.getByRole("button",{name:"Select tile"}));await woodPicker.locator("select").selectOption("D3");
  await activate(woodPicker.getByRole("button",{name:"Select tile"}));await activate(woodCmd("attack"));await activate(woodTile("E3"));
  await expect(woodCmd("forecast")).toContainText("Robb:");
  await expect(woodCmd("forecast")).toContainText("Wildling by Bran:");await expect(woodTile("E3")).toHaveClass(/forecast-target/);
  expect(await snapshot(page,WOLFSWOOD_RESCUE_SAVE_KEY)).toBeNull();await activate(woodCmd("confirm"));
  await expect(page.locator("#pov-combat")).toBeHidden({timeout:10000});
  const firstWood=await snapshot(page,WOLFSWOOD_RESCUE_SAVE_KEY);expect(firstWood).not.toBeNull();
  await page.reload();await activate(byName(page,"Continue campaign"));
  await expect(woodCmd("status")).toHaveAttribute("data-outcome","in-progress");await expect(page.locator("#pov-combat")).toBeHidden();expect(await snapshot(page,WOLFSWOOD_RESCUE_SAVE_KEY)).toBe(firstWood);
  await attack("B4","D4","E3");await expect(woodCmd("forecast")).toContainText("No counter");await activate(woodCmd("confirm"));await expect(page.locator("#pov-combat")).toBeHidden({timeout:10000});
  await attack("A4","E4","E3");await activate(woodCmd("confirm"));await expect(page.locator("#pov-combat")).toBeHidden({timeout:10000});await activate(woodCmd("end"));
  await expect(woodCmd("status")).toContainText("No hostile is directly beside Bran.");
  const rescuer=test.info().project.use.hasTouch?"theon":"robb";
  await activate(woodTile(rescuer==="theon"?"D4":"D3"));await activate(woodTile("E3"));await expect(woodCmd("secure")).toBeEnabled();
  await expect(woodCmd("status")).toHaveAttribute("data-outcome","in-progress");await activate(woodCmd("secure"));
  await expect(woodCmd("status")).toHaveAttribute("data-outcome","rescued");await expect(woodCmd("status")).toHaveAttribute("data-secured-by",rescuer);
  await expect(woodCmd("status")).toHaveAttribute("data-osha-alive","true");await expect(woodTile("G5")).toHaveClass(/unit-enemy/);
  const woodVictory=await snapshot(page,WOLFSWOOD_RESCUE_SAVE_KEY);expect(woodVictory).not.toBeNull();
  await expect(page.locator("#pov-combat")).toBeHidden();
  const journal=replayWolfswoodRescue(woodVictory).scenario.battle.state.log;
  expect(journal.filter(line=>line.includes("secured Bran"))).toHaveLength(1);
  for(let i=0;i<2;i++){await activate(woodCmd("journal"));await expect(woodCmd("journal-lines").locator("li")).toHaveText(journal);await activate(woodCmd("journal-close"));}
  expect(await snapshot(page,WOLFSWOOD_RESCUE_SAVE_KEY)).toBe(woodVictory);
  expect(await snapshot(page,POST_WOLFSWOOD_SAVE_KEY)).toBeNull();
  await expect(woodCmd("continue")).toBeEnabled();await activate(woodCmd("continue"));
  const after=page.getByTestId("post-wolfswood");
  await expect(after).toHaveAttribute("data-stage","0");await expect(after.locator(".post-road-text")).toHaveText(POST_WOLFSWOOD_PASSAGES[0].text);
  await expect(page.locator("#pov-combat")).toBeHidden();
  // Tap the text to move past the first scene, then check a stale same-origin tab.
  await activate(after.locator(".post-road-text"));await expect(after).toHaveAttribute("data-stage","1");
  const oldTab=await context.newPage();await oldTab.goto("/got-game.html");await activate(byName(oldTab,"Continue campaign"));
  await expect(oldTab.getByTestId("post-wolfswood")).toHaveAttribute("data-stage","1");
  await activate(page.getByTestId("post-wood-next"));await expect(after).toHaveAttribute("data-stage","2");
  const after2=await snapshot(page,POST_WOLFSWOOD_SAVE_KEY);
  await activate(oldTab.getByTestId("post-wood-next"));await expect(oldTab.getByTestId("post-wolfswood")).toHaveAttribute("data-stage","2");
  expect(await snapshot(oldTab,POST_WOLFSWOOD_SAVE_KEY)).toBe(after2);await oldTab.close();
  await page.reload();await activate(byName(page,"Continue campaign"));await expect(after).toHaveAttribute("data-stage","2");
  expect(await snapshot(page,WOLFSWOOD_RESCUE_SAVE_KEY)).toBe(woodVictory);
  for(let i=2;i<POST_WOLFSWOOD_END_INDEX;i++){
    await expect(after).toHaveAttribute("data-stage",String(i));await expect(after.locator(".post-road-text")).toHaveText(POST_WOLFSWOOD_PASSAGES[i].text);
    await expect(after.locator(".post-road-exchange")).toHaveAttribute("data-kind",POST_WOLFSWOOD_PASSAGES[i].kind);
    await expect(page.locator("#pov-combat")).toBeHidden();await expect(page.getByTestId("wolfswood-rescue")).toHaveCount(0);
    await activate(page.getByTestId("post-wood-next"));
  }
  await expect(after).toHaveAttribute("data-stage",String(POST_WOLFSWOOD_END_INDEX));await expect(after).toContainText("Vale sequence complete");
  const ending=await snapshot(page,POST_WOLFSWOOD_SAVE_KEY);expect(ending).not.toBeNull();
  await expect(page.getByTestId("post-wood-next")).toHaveCount(0);
  await page.reload();await activate(byName(page,"Continue campaign"));await expect(after).toHaveAttribute("data-stage",String(POST_WOLFSWOOD_END_INDEX));
  await activate(after.locator("summary"));await expect(after.locator(".post-road-journal li")).toHaveCount(POST_WOLFSWOOD_END_INDEX);
  expect(await snapshot(page,POST_WOLFSWOOD_SAVE_KEY)).toBe(ending);expect(await snapshot(page,WOLFSWOOD_RESCUE_SAVE_KEY)).toBe(woodVictory);
  expect(await snapshot(page,POST_HIGH_ROAD_SAVE_KEY)).toBe(briefing);expect(await snapshot(page,HIGH_ROAD_SAVE_KEY)).toBe(finished);expect(await snapshot(page,CAMPAIGN_HANDOFF_KEY)).toBe(saved);
  for(const key of [...trialSlots,RELEASE_TUTORIAL_SAVE_KEY,"got-story:secrets-canonical:save:v1","got-story:secrets:save:v1"]) expect(await snapshot(page,key)).toBeNull();
});

test("High Road enemy phase replaces old combat feedback and Journal survives reload without duplication", async ({page}) => {
  await page.goto("/got-game.html");
  await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({version:1,content:"castle-crossroads-high-road",index:3})),CAMPAIGN_HANDOFF_KEY);
  await page.reload();await activate(byName(page,"Continue campaign"));await activate(page.getByTestId("campaign-battle"));
  const road=page.getByTestId("high-road"),tile=(name:string)=>road.locator(`[data-tile="${name}"]`),cmd=(id:string)=>road.locator("#"+id);
  await activate(tile("B4"));await activate(tile("D4"));await activate(cmd("attack"));await activate(tile("F4"));await activate(cmd("confirm"));
  await expect(cmd("status")).toContainText("Morrec:");
  await activate(tile("C3"));await activate(tile("F3"));await activate(cmd("wait"));
  const before=replayHighRoad(await snapshot(page,HIGH_ROAD_SAVE_KEY));
  await activate(cmd("end"));
  await expect(cmd("status")).toHaveAttribute("data-outcome","in-progress");
  const saved=await snapshot(page,HIGH_ROAD_SAVE_KEY);expect(saved).not.toBeNull();
  const review=replayHighRoad(saved);
  expect(review.latestFeedback.join(" ")).toMatch(/(?:North|Road) raider:.* to Bronn\./);
  expect(review.scenario.battle.state.log.slice(before.scenario.battle.state.log.length)).toEqual(review.latestFeedback);
  await expect(cmd("status")).toContainText(review.latestFeedback.join(" "));
  await expect(cmd("status")).not.toContainText("Morrec:");
  const journal=review.scenario.battle.state.log;
  const verifyJournal=async()=>{
    await activate(cmd("high-road-journal"));
    await expect(cmd("high-road-journal-dialog")).toBeVisible();
    await expect(cmd("high-road-journal-lines").locator("li")).toHaveText(journal);
    await activate(cmd("high-road-journal-close"));
    expect(await snapshot(page,HIGH_ROAD_SAVE_KEY)).toBe(saved);
  };
  await verifyJournal();await verifyJournal();
  await page.reload();await activate(byName(page,"Continue campaign"));await activate(page.getByTestId("campaign-battle"));
  await expect(cmd("status")).toContainText(review.latestFeedback.join(" "));
  await verifyJournal();
});

test("High Road phone forecast and named defeat retry preserve independent campaign progress", async ({page}) => {
  await page.goto("/got-game.html");
  // This separate defeat/viewport fixture isolates the approved briefing; the
  // preceding clean campaign test establishes natural navigation without seeding.
  await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({version:1,content:"castle-crossroads-high-road",index:3})),CAMPAIGN_HANDOFF_KEY);
  await page.reload();await activate(byName(page,"Continue campaign"));await activate(page.getByTestId("campaign-battle"));
  const road=page.getByTestId("high-road"), tile=(name:string)=>road.locator(`[data-tile="${name}"]`), cmd=(id:string)=>road.locator("#"+id);
  // Genuine keyboard command on desktop; touch uses tap.
  if(test.info().project.use.hasTouch)await activate(tile("C3"));else{await tile("C3").focus();await page.keyboard.press("Enter");}
  await activate(tile("F3"));await activate(cmd("attack"));await activate(tile("F2"));
  await expect(tile("F2")).toHaveClass(/forecast-target/);await expect(tile("F2")).toHaveAttribute("aria-disabled","true");
  await expect(cmd("forecast")).toContainText("Bronn:");
  await expect(cmd("forecast")).toContainText("North raider:");
  expect(await snapshot(page,HIGH_ROAD_SAVE_KEY)).toBeNull();
  for(const size of [{width:320,height:640},{width:844,height:390}]){
    await page.setViewportSize(size);
    const rects=await Promise.all([tile("F2"),cmd("forecast"),cmd("back"),cmd("confirm")].map(x=>x.boundingBox()));
    for(const box of rects){expect(box).not.toBeNull();expect(box!.x).toBeGreaterThanOrEqual(0);expect(box!.y).toBeGreaterThanOrEqual(0);expect(box!.x+box!.width).toBeLessThanOrEqual(size.width);expect(box!.y+box!.height).toBeLessThanOrEqual(size.height);}
  }
  await page.setViewportSize({width:390,height:844});
  await activate(cmd("back"));await activate(cmd("back"));await activate(cmd("back"));await activate(cmd("back"));
  await expect(cmd("status")).toContainText("Select");
  await activate(tile("B3"));await activate(tile("E2"));await activate(cmd("wait"));
  for(let i=0;i<8&&await cmd("status").getAttribute("data-outcome")==="in-progress";i++) await activate(cmd("end"));
  await expect(cmd("status")).toHaveAttribute("data-outcome","defeat");
  await expect(cmd("status")).toHaveAttribute("data-fallen","Catelyn");
  const defeated=await snapshot(page,HIGH_ROAD_SAVE_KEY);
  const fatal=replayHighRoad(defeated);
  expect(fatal.latestFeedback.join(" ")).toMatch(/(?:North|Road) raider:.* to Catelyn\./);
  const assertFatalJournal=async()=>{
    await expect(cmd("status")).toContainText(fatal.latestFeedback.join(" "));
    await expect(cmd("status")).toContainText("Catelyn fell before reaching safety");
    await activate(cmd("high-road-journal"));
    await expect(cmd("high-road-journal-lines").locator("li")).toHaveText(fatal.scenario.battle.state.log);
    await activate(cmd("high-road-journal-close"));
    expect(await snapshot(page,HIGH_ROAD_SAVE_KEY)).toBe(defeated);
  };
  await assertFatalJournal();
  await page.reload();await activate(byName(page,"Continue campaign"));await activate(page.getByTestId("campaign-battle"));
  await expect(cmd("status")).toHaveAttribute("data-outcome","defeat");
  expect(await snapshot(page,HIGH_ROAD_SAVE_KEY)).toBe(defeated);
  await assertFatalJournal();
  await activate(cmd("reset"));await expect(cmd("status")).toHaveAttribute("data-outcome","in-progress");
  await expect(cmd("status")).toHaveAttribute("data-escaped","0");
  await activate(cmd("high-road-journal"));
  await expect(cmd("high-road-journal-lines").locator("li")).toHaveCount(0);
  await expect(cmd("high-road-journal-empty")).toBeVisible();
  await activate(cmd("high-road-journal-close"));
  for(const key of trialSlots)expect(await snapshot(page,key)).toBeNull();
});

test("High Road Confirm renders real sword cels and resolver-ordered hit/counter results before returning to the saved board", async ({page}) => {
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.goto("/got-game.html");
  await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({version:1,content:"castle-crossroads-high-road",index:3})),CAMPAIGN_HANDOFF_KEY);
  await page.reload();await activate(byName(page,"Continue campaign"));await activate(page.getByTestId("campaign-battle"));
  const road=page.getByTestId("high-road"),tile=(name:string)=>road.locator(`[data-tile="${name}"]`),cmd=(id:string)=>road.locator("#"+id);
  const combat=page.locator("#pov-combat");
  await page.evaluate(()=>{
    const player=document.querySelector<HTMLElement>("#pov-combat")!;
    const seen:Array<{id:string,role:string,actor:string,pose:string,stage:string,amount:string,hp:string,cel:string}>=[];
    (window as any).highRoadFrames=seen;
    new MutationObserver(()=>{
      if(player.hidden||player.dataset.busy!=="true")return;
      const actor=player.querySelector<HTMLElement>("#pov-combat-actor")!;
      const frame={id:player.dataset.clipId!,role:player.dataset.strikeRole!,actor:player.querySelector("#pov-combat-actor-name")!.textContent!,pose:actor.dataset.pose!,stage:player.dataset.stage!,amount:player.querySelector("#pov-combat-amount")!.textContent!,hp:player.querySelector("#pov-combat-target-hp")!.textContent!,cel:actor.querySelector("svg")?.innerHTML??""};
      const previous=seen.at(-1);if(JSON.stringify(previous)!==JSON.stringify(frame))seen.push(frame);
    }).observe(player,{attributes:true,childList:true,characterData:true,subtree:true});
  });
  await activate(tile("B3"));await activate(tile("E2"));await activate(cmd("attack"));await activate(tile("F2"));
  expect(await snapshot(page,HIGH_ROAD_SAVE_KEY)).toBeNull();
  await page.setViewportSize({width:844,height:390});
  await activate(cmd("confirm"));
  await expect(combat).toBeVisible();await expect(combat).toHaveAttribute("data-trial-pixel","true");
  const saved=await snapshot(page,HIGH_ROAD_SAVE_KEY);expect(saved).not.toBeNull();
  const fixture=replayHighRoad(saved),rounds=fixture.scenario.battle.state.log.filter(line=>/damage|miss/.test(line));
  const panelBounds=await combat.boundingBox();expect(panelBounds).not.toBeNull();
  const bounds=await Promise.all([".combat-arena","#pov-combat-skip",".combat-hud",".combat-status",".combat-sequence"].map(sel=>combat.locator(sel).boundingBox()));
  for(const box of bounds){expect(box).not.toBeNull();expect(box!.x).toBeGreaterThanOrEqual(0);expect(box!.y).toBeGreaterThanOrEqual(0);expect(box!.x+box!.width).toBeLessThanOrEqual(844);expect(box!.y+box!.height).toBeLessThanOrEqual(Math.min(390,panelBounds!.y+panelBounds!.height));}
  await expect(combat).toBeHidden({timeout:10000});
  type Frame={id:string,role:string,actor:string,pose:string,stage:string,amount:string,hp:string,cel:string};
  const frames=await page.evaluate(()=> (window as any).highRoadFrames) as Frame[];
  const first=frames.filter(f=>f.actor==="Catelyn"&&f.role==="initial");
  const wind=first.find(f=>f.pose==="windup"),swing=first.find(f=>f.pose==="swing");
  expect(wind?.cel).toBeTruthy();expect(swing?.cel).toBeTruthy();expect(wind?.cel).not.toBe(swing?.cel);
  const ids=[...new Set(frames.map(f=>f.id))];
  expect(ids).toHaveLength(rounds.length);
  for(const [i,id] of ids.entries()){
    const impact=frames.find(f=>f.id===id&&f.stage==="impact");
    expect(impact).toBeTruthy();expect(rounds[i]).toContain(impact!.actor+":");
    const damage=rounds[i].match(/(\\d+) damage/);
    if(rounds[i].includes("miss"))expect(impact!.amount).toBe("MISS");
    else if(damage&&Number(damage[1])>0)expect(impact!.amount).toMatch(/−\\d+/);
  }
  expect(frames.some(f=>f.role==="counter")).toBe(true);
  expect(await snapshot(page,HIGH_ROAD_SAVE_KEY)).toBe(saved);
  await expect(page.locator("#pov-view")).not.toHaveAttribute("inert","");
  await page.reload();await activate(byName(page,"Continue campaign"));await activate(page.getByTestId("campaign-battle"));
  await expect(combat).toBeHidden();expect(await snapshot(page,HIGH_ROAD_SAVE_KEY)).toBe(saved);
});

test("High Road bow release, Skip, and reload during an enemy exchange never repeat a committed action", async ({page}) => {
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.goto("/got-game.html");
  await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({version:1,content:"castle-crossroads-high-road",index:3})),CAMPAIGN_HANDOFF_KEY);
  await page.reload();await activate(byName(page,"Continue campaign"));await activate(page.getByTestId("campaign-battle"));
  const road=page.getByTestId("high-road"),tile=(name:string)=>road.locator(`[data-tile="${name}"]`),cmd=(id:string)=>road.locator("#"+id),combat=page.locator("#pov-combat");
  await page.evaluate(()=>{
    const player=document.querySelector<HTMLElement>("#pov-combat")!;
    (window as any).highRoadArrow=false;
    new MutationObserver(()=>{if(!player.hidden&&player.dataset.trialPixel==="true"&&player.dataset.ranged==="true"&&!player.querySelector<HTMLElement>("#pov-combat-projectile")!.hidden)(window as any).highRoadArrow=true;}).observe(player,{attributes:true,childList:true,subtree:true});
  });
  await page.setViewportSize({width:320,height:640});
  await activate(tile("B4"));await activate(tile("D4"));await activate(cmd("attack"));await activate(tile("F4"));await activate(cmd("confirm"));
  await expect(combat).toBeVisible();await expect(combat).toHaveAttribute("data-ranged","true");
  await expect(combat.locator("#pov-combat-actor-name")).toHaveText("Morrec");
  const panelBounds=await combat.boundingBox();expect(panelBounds).not.toBeNull();
  const bounds=await Promise.all([".combat-arena","#pov-combat-skip",".combat-hud",".combat-status",".combat-sequence"].map(sel=>combat.locator(sel).boundingBox()));
  for(const box of bounds){expect(box).not.toBeNull();expect(box!.x).toBeGreaterThanOrEqual(0);expect(box!.y).toBeGreaterThanOrEqual(0);expect(box!.x+box!.width).toBeLessThanOrEqual(320);expect(box!.y+box!.height).toBeLessThanOrEqual(Math.min(640,panelBounds!.y+panelBounds!.height));}
  await expect.poll(()=>page.evaluate(()=> (window as any).highRoadArrow),{intervals:[25,50,100]}).toBe(true);
  const bowSave=await snapshot(page,HIGH_ROAD_SAVE_KEY);
  await activate(combat.locator("#pov-combat-skip"));await expect(combat).toBeHidden();
  expect(await snapshot(page,HIGH_ROAD_SAVE_KEY)).toBe(bowSave);
  await activate(tile("C3"));await activate(tile("F3"));await activate(cmd("wait"));await activate(cmd("end"));
  await expect(combat).toBeVisible();await expect(combat).toHaveAttribute("data-reverse","true");
  const enemySave=await snapshot(page,HIGH_ROAD_SAVE_KEY);
  expect(enemySave).not.toBe(bowSave);
  await page.reload();await activate(byName(page,"Continue campaign"));await activate(page.getByTestId("campaign-battle"));
  await expect(combat).toBeHidden();expect(await snapshot(page,HIGH_ROAD_SAVE_KEY)).toBe(enemySave);
  const journal=replayHighRoad(enemySave).scenario.battle.state.log;
  await activate(cmd("high-road-journal"));await expect(cmd("high-road-journal-lines").locator("li")).toHaveText(journal);
  await activate(cmd("high-road-journal-close"));expect(await snapshot(page,HIGH_ROAD_SAVE_KEY)).toBe(enemySave);
});

test("High Road reduced-motion playback presents the exact result without projectile or weapon motion", async ({page}) => {
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/got-game.html");
  await page.evaluate(key=>{localStorage.setItem(key,JSON.stringify({version:1,content:"castle-crossroads-high-road",index:3}));localStorage.setItem("got-pov:reduced-motion:v1","true");},CAMPAIGN_HANDOFF_KEY);
  await page.reload();await activate(byName(page,"Continue campaign"));await activate(page.getByTestId("campaign-battle"));
  const road=page.getByTestId("high-road"),tile=(name:string)=>road.locator(`[data-tile="${name}"]`),cmd=(id:string)=>road.locator("#"+id),combat=page.locator("#pov-combat");
  await page.evaluate(()=>{
    const player=document.querySelector<HTMLElement>("#pov-combat")!;
    const samples:Array<{reduced:string|undefined,pose:string|undefined,arrow:boolean,stage:string|undefined,amount:string|null}>=[];
    (window as any).highRoadReduced=samples;
    new MutationObserver(()=>{if(!player.hidden&&player.dataset.busy==="true") samples.push({reduced:player.dataset.reducedMotion,pose:player.querySelector<HTMLElement>("#pov-combat-actor")!.dataset.pose,arrow:!player.querySelector<HTMLElement>("#pov-combat-projectile")!.hidden,stage:player.dataset.stage,amount:player.querySelector("#pov-combat-amount")!.textContent});}).observe(player,{attributes:true,childList:true,subtree:true});
  });
  await activate(tile("B4"));await activate(tile("D4"));await activate(cmd("attack"));await activate(tile("F4"));await activate(cmd("confirm"));
  await expect(combat).toBeHidden({timeout:10000});
  const samples=await page.evaluate(()=> (window as any).highRoadReduced);
  expect(samples.length).toBeGreaterThan(0);
  expect(samples.every((s:any)=>s.reduced==="true"&&s.pose==="ready"&&!s.arrow)).toBe(true);
  expect(samples.some((s:any)=>s.stage==="impact"&&s.amount)).toBe(true);
  const saved=await snapshot(page,HIGH_ROAD_SAVE_KEY);expect(saved).not.toBeNull();
  await activate(cmd("high-road-journal"));await expect(cmd("high-road-journal-lines").locator("li")).toHaveText(replayHighRoad(saved).scenario.battle.state.log);
  await activate(cmd("high-road-journal-close"));expect(await snapshot(page,HIGH_ROAD_SAVE_KEY)).toBe(saved);
});

function completedHighRoadFixture():string {
  const values=new Map<string,string>();const storage={getItem:(k:string)=>values.get(k)??null,setItem:(k:string,v:string)=>{values.set(k,v)},removeItem:(k:string)=>{values.delete(k)}};
  const high=openHighRoad(storage);
  const route:Input[]=[{tile:[2,2]},{tile:[5,2]},{command:"wait"},{tile:[1,2]},{tile:[4,2]},{command:"wait"},{tile:[1,3]},{tile:[3,3]},{command:"wait"},{tile:[0,3]},{tile:[2,2]},{command:"wait"},
    {tile:[5,2]},{tile:[7,2]},{command:"escape"},{tile:[4,2]},{tile:[7,2]},{command:"escape"},{tile:[2,2]},{tile:[7,2]},{command:"escape"},{tile:[3,3]},{tile:[7,2]},{command:"escape"}];
  for(const input of route)high.input(input);
  expect(high.scenario.outcome()).toBe("escaped");return values.get(HIGH_ROAD_SAVE_KEY)!;
}

test("Wolfswood route denies forged admission then shows real pixel attack, defeat/retry and prerequisite change protection",async ({page,context})=>{
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.goto("/got-game.html");
  const handoff=JSON.stringify({version:1,content:"castle-crossroads-high-road",index:3});
  const terminal=JSON.stringify({version:1,content:"eyrie-capital-wolfswood",index:POST_HIGH_ROAD_BRIEFING_INDEX});
  const forged=JSON.stringify({version:1,content:"wolfswood-rescue-v1",inputs:[]});
  const forgedEnding=JSON.stringify({version:1,content:"osha-tyrion-hearing-duel-departure",index:9});
  await page.evaluate(({entries})=>{for(const [key,value] of entries)localStorage.setItem(key,value);},{entries:[[CAMPAIGN_HANDOFF_KEY,handoff],[POST_HIGH_ROAD_SAVE_KEY,terminal],[WOLFSWOOD_RESCUE_SAVE_KEY,forged],[POST_WOLFSWOOD_SAVE_KEY,forgedEnding],[HIGH_ROAD_SAVE_KEY,"forged"]]});
  await page.reload();await activate(byName(page,"Continue campaign"));
  await expect(page.getByTestId("campaign-handoff")).toContainText("High Road · Ambush briefing");
  await expect(page.getByTestId("post-high-road")).toHaveCount(0);await expect(page.getByTestId("wolfswood-rescue")).toHaveCount(0);await expect(page.getByTestId("post-wolfswood")).toHaveCount(0);
  await activate(page.getByTestId("campaign-battle"));await expect(page.getByTestId("high-road")).toContainText("checkpoint could not be read");
  expect(await snapshot(page,POST_HIGH_ROAD_SAVE_KEY)).toBe(terminal);expect(await snapshot(page,WOLFSWOOD_RESCUE_SAVE_KEY)).toBe(forged);
  // Restore the real High Road fixture. A corrupt rescue checkpoint must return
  // to the actual briefing, and an explicit Begin exposes recovery without overwrite.
  const high=completedHighRoadFixture();
  await page.evaluate(({highKey,high,rescueKey})=>{localStorage.setItem(highKey,high);localStorage.setItem(rescueKey,"damaged");},{highKey:HIGH_ROAD_SAVE_KEY,high,rescueKey:WOLFSWOOD_RESCUE_SAVE_KEY});
  await page.reload();await activate(byName(page,"Continue campaign"));await expect(page.getByTestId("post-high-road")).toHaveAttribute("data-stage",String(POST_HIGH_ROAD_BRIEFING_INDEX));
  await activate(page.getByTestId("post-road-begin"));await expect(page.getByTestId("wolfswood-rescue")).toContainText("checkpoint could not be read");
  expect(await snapshot(page,WOLFSWOOD_RESCUE_SAVE_KEY)).toBe("damaged");
  // Isolated test reset, not an app recovery or silent save replacement.
  await page.evaluate(key=>localStorage.removeItem(key),WOLFSWOOD_RESCUE_SAVE_KEY);
  await page.reload();await activate(byName(page,"Continue campaign"));await activate(page.getByTestId("post-road-begin"));
  const wood=page.getByTestId("wolfswood-rescue"),tile=(name:string)=>wood.locator(`[data-tile="${name}"]`),cmd=(id:string)=>wood.locator("#ww-"+id),combat=page.locator("#pov-combat");
  await activate(tile("B3"));await activate(tile("D3"));await activate(cmd("attack"));await activate(tile("E3"));
  for(const size of [{width:320,height:640},{width:844,height:390}]){
    await page.setViewportSize(size);
    const rects=await Promise.all([tile("E3"),cmd("forecast"),cmd("back"),cmd("confirm")].map(x=>x.boundingBox()));
    for(const r of rects){expect(r).not.toBeNull();expect(r!.x).toBeGreaterThanOrEqual(0);expect(r!.y).toBeGreaterThanOrEqual(0);expect(r!.x+r!.width).toBeLessThanOrEqual(size.width);expect(r!.y+r!.height).toBeLessThanOrEqual(size.height);}
  }
  await activate(cmd("confirm"));await expect(combat).toBeVisible();await expect(combat).toHaveAttribute("data-trial-pixel","true");
  await expect(combat.locator("#pov-combat-actor-name")).toHaveText("Robb");await expect(combat).toHaveAttribute("data-strike-role","initial");
  const saved=await snapshot(page,WOLFSWOOD_RESCUE_SAVE_KEY);expect(saved).not.toBeNull();
  const rect=await combat.boundingBox();
  for(const sel of [".combat-arena","#pov-combat-skip",".combat-hud",".combat-status",".combat-sequence"]){
    const r=await combat.locator(sel).boundingBox();expect(r).not.toBeNull();expect(r!.y).toBeGreaterThanOrEqual(0);expect(r!.y+r!.height).toBeLessThanOrEqual(Math.min(390,rect!.y+rect!.height));
  }
  await activate(combat.locator("#pov-combat-skip"));await expect(combat).toBeHidden();expect(await snapshot(page,WOLFSWOOD_RESCUE_SAVE_KEY)).toBe(saved);
  // Fresh isolated encounter, then real enemy attacks against unarmed Bran.
  await page.evaluate(key=>localStorage.removeItem(key),WOLFSWOOD_RESCUE_SAVE_KEY);
  await page.reload();await activate(byName(page,"Continue campaign"));await activate(page.getByTestId("post-road-begin"));
  await page.setViewportSize({width:390,height:844});
  await activate(cmd("end"));await expect(combat).toBeVisible();const endangered=await snapshot(page,WOLFSWOOD_RESCUE_SAVE_KEY);expect(endangered).not.toBeNull();
  await page.reload();await activate(byName(page,"Continue campaign"));await expect(combat).toBeHidden();
  await expect(cmd("status")).toHaveAttribute("data-brans-hp","4");expect(await snapshot(page,WOLFSWOOD_RESCUE_SAVE_KEY)).toBe(endangered);
  for(let i=0;i<2;i++){await activate(cmd("end"));await expect(combat).toBeHidden({timeout:12000});}
  await expect(cmd("status")).toHaveAttribute("data-outcome","defeat");await expect(cmd("continue")).toBeHidden();await expect(cmd("status")).toContainText("Bran fell");await expect(cmd("status")).toHaveAttribute("data-osha-alive","true");
  const defeated=await snapshot(page,WOLFSWOOD_RESCUE_SAVE_KEY);await page.reload();await activate(byName(page,"Continue campaign"));await expect(cmd("status")).toHaveAttribute("data-outcome","defeat");
  expect(await snapshot(page,WOLFSWOOD_RESCUE_SAVE_KEY)).toBe(defeated);await activate(cmd("retry"));await expect(cmd("status")).toHaveAttribute("data-outcome","in-progress");
  await expect(cmd("status")).toHaveAttribute("data-brans-hp","16");
  const retry=await snapshot(page,WOLFSWOOD_RESCUE_SAVE_KEY);
  expect(await snapshot(page,HIGH_ROAD_SAVE_KEY)).toBe(high);expect(await snapshot(page,POST_HIGH_ROAD_SAVE_KEY)).toBe(terminal);
  const second=await context.newPage();await second.goto("/got-game.html");
  const changed=JSON.stringify({version:1,content:"eyrie-capital-wolfswood",index:2});
  await second.evaluate(({key,changed})=>localStorage.setItem(key,changed),{key:POST_HIGH_ROAD_SAVE_KEY,changed});
  await activate(cmd("end"));await expect(combat).toBeHidden({timeout:12000});
  await expect(cmd("save")).toContainText("only in this session");expect(await snapshot(page,WOLFSWOOD_RESCUE_SAVE_KEY)).toBe(retry);
  await second.close();await page.reload();await activate(byName(page,"Continue campaign"));
  await expect(page.getByTestId("post-high-road")).toHaveAttribute("data-stage","2");await expect(page.getByTestId("wolfswood-rescue")).toHaveCount(0);
  expect(await snapshot(page,WOLFSWOOD_RESCUE_SAVE_KEY)).toBe(retry);
  expect(await snapshot(page,HIGH_ROAD_SAVE_KEY)).toBe(high);expect(await snapshot(page,POST_WOLFSWOOD_SAVE_KEY)).toBe(forgedEnding);await expect(page.getByTestId("post-wolfswood")).toHaveCount(0);
  for(const key of trialSlots)expect(await snapshot(page,key)).toBeNull();
});

test("immutable release cannot serve former review-only story or level routes",async ({request})=>{
  test.skip(!process.env.GOT_RELEASE_PACKAGE,"immutable package boundary only");
  for(const route of ["/dev/story/post-high-road.html","/dev/story/post-wolfswood.html","/dev/level-design/wolfswood-rescue.html","/dev/level-design/wolfswood.html","/src/got-story/wolfswood/view.ts"]){
    expect((await request.get(route)).status()).toBe(403);
  }
});

test("a mounted rescued Wolfswood cannot continue after another tab replaces the saved victory",async({page,context})=>{
  await page.goto("/got-game.html");
  const high=completedHighRoadFixture(),handoff=JSON.stringify({version:1,content:"castle-crossroads-high-road",index:3}),brief=JSON.stringify({version:1,content:"eyrie-capital-wolfswood",index:POST_HIGH_ROAD_BRIEFING_INDEX});
  const values=new Map<string,string>();const storage={getItem:(k:string)=>values.get(k)??null,setItem:(k:string,v:string)=>{values.set(k,v)},removeItem:(k:string)=>{values.delete(k)}};
  const w=openWolfswoodRescue(storage);
  const steps:WolfswoodInput[]=[{tile:[1,2]},{tile:[3,2]},{command:"attack"},{tile:[4,2]},{command:"confirm"},{tile:[1,3]},{tile:[3,3]},{command:"attack"},{tile:[4,2]},{command:"confirm"},{tile:[0,3]},{tile:[4,3]},{command:"attack"},{tile:[4,2]},{command:"confirm"},{command:"end"}];
  for(const step of steps)w.input(step);expect(w.scenario.outcome()).toBe("in-progress");
  const partial=values.get(WOLFSWOOD_RESCUE_SAVE_KEY)!;
  await page.evaluate(entries=>{for(const [k,v] of entries)localStorage.setItem(k,v);},[[CAMPAIGN_HANDOFF_KEY,handoff],[HIGH_ROAD_SAVE_KEY,high],[POST_HIGH_ROAD_SAVE_KEY,brief],[WOLFSWOOD_RESCUE_SAVE_KEY,partial]]);
  await page.reload();await activate(byName(page,"Continue campaign"));
  const wood=page.getByTestId("wolfswood-rescue"),tile=(name:string)=>wood.locator(`[data-tile="${name}"]`),cmd=(id:string)=>wood.locator("#ww-"+id);
  await expect(cmd("continue")).toBeHidden();await activate(tile("D3"));await activate(tile("E3"));await activate(cmd("secure"));
  await expect(cmd("status")).toHaveAttribute("data-outcome","rescued");await expect(cmd("continue")).toBeEnabled();
  const stale=await context.newPage();await stale.goto("/got-game.html");await stale.evaluate(({key,partial})=>localStorage.setItem(key,partial),{key:WOLFSWOOD_RESCUE_SAVE_KEY,partial});
  await activate(cmd("continue"));
  await expect(cmd("save")).toContainText("Reopen the saved chapter");await expect(cmd("continue")).toBeDisabled();
  await expect(page.getByTestId("post-wolfswood")).toHaveCount(0);expect(await snapshot(page,WOLFSWOOD_RESCUE_SAVE_KEY)).toBe(partial);
  expect(await snapshot(page,POST_WOLFSWOOD_SAVE_KEY)).toBeNull();
  await stale.close();await page.reload();await activate(byName(page,"Continue campaign"));
  await expect(cmd("status")).toHaveAttribute("data-outcome","in-progress");await activate(tile("D4"));await activate(tile("E3"));await activate(cmd("secure"));
  await expect(cmd("status")).toHaveAttribute("data-secured-by","theon");await activate(cmd("continue"));
  await expect(page.getByTestId("post-wolfswood")).toHaveAttribute("data-stage","0");await expect(page.getByTestId("post-wolfswood")).toContainText("Osha yields");
  expect(await snapshot(page,HIGH_ROAD_SAVE_KEY)).toBe(high);expect(await snapshot(page,POST_HIGH_ROAD_SAVE_KEY)).toBe(brief);
  const victory=await snapshot(page,WOLFSWOOD_RESCUE_SAVE_KEY);expect(replayWolfswoodRescue(victory).scenario.outcome()).toBe("rescued");
});

test("Castle Black review captions meet a 12px floor and remain inside the real grid tiles",async({page})=>{
  await page.goto("/got-game.html?castle-yard=review");
  await page.evaluate(([key,value])=>localStorage.setItem(key,value),[
    SECRETS_DIRECTED_SAVE_KEY,JSON.stringify(createStoryCheckpoint("secrets-directed",STORY_PASSAGE_COUNTS["secrets-directed"]))]);
  await page.reload();await activate(byName(page,"Winterfell Secrets"));
  const chapter=page.frameLocator("#pov-story-frame");
  await expect(chapter.locator("body")).toHaveAttribute("data-stage","ending");
  await activate(chapter.locator("#story-continue"));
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
