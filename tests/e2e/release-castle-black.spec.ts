import { expect, type Locator, type Page } from "@playwright/test";
import { test } from "./localChrome";
import { TIMELINE } from "../../src/got-prologue/model";
import { createTutorialCheckpoint, RELEASE_TUTORIAL_SAVE_KEY } from "../../src/got-prologue/tutorialPersistence";
import { initialTutorialProgress } from "../../src/got-prologue/tutorial";
import { directedPrologueCheckpoint, DIRECTED_PROLOGUE_KEY } from "../../src/got-prologue/directed";
import { CASTLE_BLACK_KEY } from "../../src/got-story/castleBlack/lesson";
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
