import { expect, type Locator, type Page } from "@playwright/test";
import { test } from "./localChrome";

const activate = (node: Locator) => test.info().project.use.hasTouch ? node.tap() : node.click();
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const idle = (page: Page) => expect(page.locator("body")).toHaveAttribute("data-pov-playback", "idle");
const raw = (page: Page, key: string) => page.evaluate(k => localStorage.getItem(k), key);
const xy = (page: Page, id: string) => page.locator('#pov-board .pov-tile:has([data-unit-id="' + id + '"])')
  .evaluate(el => [Number((el as HTMLElement).dataset.x), Number((el as HTMLElement).dataset.y)]);
const tile = (page: Page, x: number, y: number) => page.locator('#pov-board .pov-tile[data-x="' + x + '"][data-y="' + y + '"]');
async function waitAt(page: Page, id: string, x: number, y: number) {
  const from = await xy(page, id);
  await activate(tile(page, from[0], from[1])); await activate(tile(page, x, y));
  await activate(button(page, "Wait")); await idle(page); expect(await xy(page,id)).toEqual([x,y]);
}

for (const cfg of [
  { edition: "progression", key: "got-company-trials:progression:v2", resume: "Continue progression campaign" },
  { edition: "fixed-v1", key: "got-original:save:v1", resume: "Continue" }
]) for (const stale of ["manual", "auto"]) {
  test(cfg.edition + " protects newer bytes from sequential stale " + stale + " save and replacement", async ({context, page}) => {
    await page.goto("/got-game.html" + (cfg.edition === "fixed-v1" ? "?encounter=1" : ""));
    if (cfg.edition === "progression") await activate(button(page, "Start progression campaign"));
    await activate(button(page, "Start training encounter")); await idle(page);
    await activate(button(page, "Save game")); const before = await raw(page, cfg.key);
    const fresh = async () => {
      const p = await context.newPage(); await p.goto("/got-game.html");
      await activate(button(p,cfg.resume)); await idle(p); return p;
    };
    const a = await fresh(), b = await fresh();
    await waitAt(b,"lord",1,4); const newer = await raw(b,cfg.key); expect(newer).not.toBe(before);
    if (stale === "manual") await activate(button(a,"Save game")); else await waitAt(a,"lord",2,5);
    expect(await raw(a,cfg.key)).toBe(newer);
    await expect(a.locator("#pov-status")).toContainText("save blocked");
    await expect(a.locator("#pov-save-error")).toContainText("Load saved game");
    const c = await fresh(); expect(await xy(c,"lord")).toEqual([1,4]);
    await activate(button(a,"Save game")); expect(await raw(a,cfg.key)).toBe(newer);
    await activate(button(a,"Load saved game")); expect(await xy(a,"lord")).toEqual([1,4]);
    await activate(button(a,"Save game")); expect(await raw(a,cfg.key)).toBe(newer);
    await activate(button(a,"New game")); await expect(a.locator("#pov-dialog")).toBeVisible();
    const knight = await xy(b,"knight"); await waitAt(b,"knight",knight[0],knight[1]);
    const newest = await raw(b,cfg.key); expect(newest).not.toBe(newer);
    await activate(button(a,"Confirm")); expect(await raw(a,cfg.key)).toBe(newest);
    await expect(a.locator("#pov-save-error")).toContainText("Load saved game");
    await activate(button(a,"New game")); await activate(button(a,"Confirm"));
    const replaced = await raw(a,cfg.key); expect(replaced).not.toBe(newest);
    expect(JSON.parse(replaced!).screen).toBe("briefing");
  });
}

test("fresh fixed-v1 Start new game guards tutorial and tactical keys before any reset", async ({context,page}) => {
  const fixed = "got-original:save:v1", tutorial = "got-prologue:release:v1";
  await page.goto("/got-game.html");
  const b = await context.newPage(); await b.goto("/got-game.html?encounter=1");
  await activate(button(b,"Start training encounter")); await idle(b);
  const fixedBytes=await raw(b,fixed);
  await b.evaluate(key => localStorage.setItem(key,"new tutorial bytes"),tutorial);
  await activate(button(page,"Start new game"));
  await expect(page.locator("#pov-dialog")).toBeVisible();
  expect(await raw(page,fixed)).toBe(fixedBytes); expect(await raw(page,tutorial)).toBe("new tutorial bytes");
  await b.evaluate(key => localStorage.setItem(key,"newer tutorial bytes"),tutorial);
  await activate(button(page,"Confirm"));
  expect(await raw(page,fixed)).toBe(fixedBytes); expect(await raw(page,tutorial)).toBe("newer tutorial bytes");
  await expect(page.locator("#pov-save-error")).toContainText("Load saved game");
});

test("tutorial-only change after an initially empty home page requires confirmation", async ({page}) => {
  const fixed="got-original:save:v1", tutorial="got-prologue:release:v1";
  await page.goto("/got-game.html");
  await page.evaluate(key => localStorage.setItem(key,"new tutorial bytes"),tutorial);
  await activate(button(page,"Start new game")); await expect(page.locator("#pov-dialog")).toBeVisible();
  expect(await raw(page,fixed)).toBeNull(); expect(await raw(page,tutorial)).toBe("new tutorial bytes");
  await activate(button(page,"Cancel")); expect(await raw(page,tutorial)).toBe("new tutorial bytes");
  await activate(button(page,"Start new game")); await activate(button(page,"Confirm"));
  expect(await raw(page,fixed)).not.toBeNull(); expect(await raw(page,tutorial)).not.toBe("new tutorial bytes");
});

for (const cfg of [
  {key:"got-original:save:v1", recover:"Recover original save", progression:false},
  {key:"got-company-trials:progression:v2", recover:"Recover progression save", progression:true}
]) test(cfg.key + " invalid recovery cannot replace a now-valid save", async ({page}) => {
  await page.goto("/got-game.html" + (cfg.progression ? "" : "?encounter=1"));
  if(cfg.progression) await activate(button(page,"Start progression campaign"));
  await activate(button(page,"Start training encounter")); await idle(page);
  const valid=await raw(page,cfg.key);
  await page.evaluate(key => localStorage.setItem(key,"{ invalid"),cfg.key);
  await page.reload(); await activate(button(page,cfg.recover));
  await page.evaluate(({key,value}) => localStorage.setItem(key,value!),{key:cfg.key,value:valid});
  await activate(button(page,"Replace invalid save")); await activate(button(page,"Confirm"));
  expect(await raw(page,cfg.key)).toBe(valid);
  await expect(page.locator("#pov-save-error")).toContainText("Load saved game");
  await activate(button(page,"Retry loading")); await idle(page);
  expect(await raw(page,cfg.key)).toBe(valid);
});
