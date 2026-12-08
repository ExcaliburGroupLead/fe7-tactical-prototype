import { expect, type FrameLocator, type Locator, type Page } from "@playwright/test";
import { test } from "./localChrome";

const touch = () => test.info().project.use.hasTouch;
const press = (loc: Locator) => touch() ? loc.tap() : loc.click();
const key = {wolves:"got-story:wolves:save:v1", tutorial:"got-prologue:release:v1", tower:"got-story:secrets-canonical:save:v1", legacy:"got-story:secrets:save:v1"};
const otherKeys = ["got-original:save:v1", "got-company-trials:progression:v2", "got-prologue:save:v2", ...Object.values(key)];
const raw = (p:Page,k:string) => p.evaluate(k=>localStorage.getItem(k),k);
const saved = async (p:Page,k:string) => JSON.parse((await raw(p,k))!);
const chapterLabel={wolves:"Wolves of Winterfell",tutorial:"Resume archived White Walker tutorial",tower:"Winterfell Secrets",legacy:"Winterfell Secrets"};
type Chapter=keyof typeof key;
const chapterLoadTimeout = process.env.GOT_RELEASE_PACKAGE === "1" ? 5000 : 15000;
async function open(p:Page,chapter:Chapter) {
  await p.goto("/got-game.html"+(chapter==="legacy"?"?tower=legacy":chapter==="tower"?"?tower=canonical":chapter==="tutorial"?"?archive=prologue":""));
  await press(p.getByRole("button",{name:chapterLabel[chapter],exact:true}));
  const f=p.frameLocator(chapter==="tutorial"?"#pov-prologue-frame":"#pov-story-frame");
  // A new Vite iframe must evaluate the unbundled scene module graph. Hosted
  // multi-tab traces reached the expected stage just after the default 5 s
  // assertion. Bound source startup separately; keep the package gate strict.
  await expect(f.locator("body")).toHaveAttribute("data-stage", /.+/, {
    timeout: chapterLoadTimeout,
  });
  if (await f.locator("body").getAttribute("data-stage")!=="climb") {
    await expect(f.locator("#asset-state")).toHaveText(chapter==="tutorial"?"The patrol is ready.":"The chapter is ready.",{timeout:20000});
  }
  return f;
}
async function advance(f:FrameLocator,count=1) {
  for(let i=0;i<count;i++){ const next=f.locator("#advance"); await expect(next).toBeEnabled({timeout:15000}); await press(next); }
}
const tile=(f:FrameLocator,x:number,y:number)=>f.locator(`#canonical-tower .pov-tile[data-x="${x}"][data-y="${y}"]`);
async function waitAt(f:FrameLocator,x:number,y:number){
  await press(tile(f,1,6));await press(tile(f,x,y));await press(f.locator("#original-wait"));
  await expect(tile(f,x,y).locator('[data-unit-id="bran"]')).toBeVisible();
}
for(const chapter of ["wolves","tutorial","legacy","tower"] as const) test(chapter+" sequential saves safeguard newer progress",async({page,context})=>{
  await page.goto("/got-game.html");
  const seeds = otherKeys.filter(k => k !== key[chapter]);
  await page.evaluate(keys => keys.forEach(k => localStorage.setItem(k, "independent fixture: " + k)), seeds);
  const a0=await open(page,chapter);
  await press(a0.locator("#begin"));
  if(chapter==="tower")await advance(a0,15);else await advance(a0);
  const seeded=await raw(page,key[chapter]);
  const a=await context.newPage(),b=await context.newPage();
  const af=await open(a,chapter),bf=await open(b,chapter);
  if(chapter==="tower")await waitAt(bf,5,5);else await advance(bf,3);
  const newer=await raw(b,key[chapter]);
  expect(newer).not.toBe(seeded);
  if(chapter==="tower")await waitAt(af,2,5);else await advance(af);
  const after=await raw(a,key[chapter]);
  const describe=(v:string|null)=> {const s=JSON.parse(v!);return {passage:s.passageIndex,bran:s.battle?.units?.bran?.position};};
  console.log(JSON.stringify({chapter,seed:describe(seeded),newer:describe(newer),after:describe(after)}));
  if(process.env.STORY_STALE_BASELINE){expect(after).not.toBe(newer);return;}
  expect(after).toBe(newer);
  const fresh=await context.newPage(), restored=await open(fresh,chapter);
  if(chapter==="tower")await expect(tile(restored,5,5).locator('[data-unit-id="bran"]')).toBeVisible();
  else await expect(restored.locator("#passage-count")).toContainText(String((await saved(a,key[chapter])).passageIndex+1)+" /");
  await a.bringToFront();
  if(await af.locator("#menu-dialog").isVisible())await press(af.locator("#resume"));
  const reload=af.getByRole("button",{name:"Reload saved progress",exact:true});
  if(chapter==="tower")await press(af.locator("#pause-open"));
  await expect(reload).toBeVisible();await press(reload);
  if(chapter==="tower")await expect(tile(af,5,5).locator('[data-unit-id="bran"]')).toBeVisible();
  // The explicit reload rebuilds the iframe too; require the exact passage
  // within the same bounded source/package budget as a fresh chapter open.
  else await expect(af.locator("#passage-count")).toContainText(String((await saved(a,key[chapter])).passageIndex+1)+" /", {timeout: chapterLoadTimeout});
  expect(await raw(a,key[chapter])).toBe(newer);
  expect(await a.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),seeds)).toEqual(seeds.map(k=>"independent fixture: "+k));
});

for(const chapter of ["wolves","tutorial","legacy","tower"] as const) test(chapter+" normal one-tab restart still saves only its own checkpoint",async({page})=>{
  if(process.env.STORY_STALE_BASELINE)return;
  const f=await open(page,chapter);
  await press(f.locator("#begin")); await advance(f);
  expect((await saved(page,key[chapter])).passageIndex).toBe(1);
  await press(f.locator("#pause-open")); await press(f.locator("#restart"));
  await expect(f.locator("body")).toHaveAttribute("data-stage","title");
  expect((await saved(page,key[chapter])).passageIndex).toBe(-1);
  await press(f.locator("#begin"));
  expect((await saved(page,key[chapter])).passageIndex).toBe(0);
});

test("forest invalid checkpoint confirmation cannot overwrite progress changed after display",async({page,context})=>{
  if(process.env.STORY_STALE_BASELINE)return;
  const f=await open(page,"tutorial");await press(f.locator("#begin"));await advance(f);
  const valid=await raw(page,key.tutorial);expect(valid).not.toBeNull();
  await page.evaluate(k=>localStorage.setItem(k,"{bad checkpoint"),key.tutorial);
  const a=await context.newPage(),af=await open(a,"tutorial");
  await press(af.locator("#checkpoint-replace"));
  await expect(af.locator("#checkpoint-confirm")).toBeVisible();
  await page.evaluate(({k,v})=>localStorage.setItem(k,v!),{k:key.tutorial,v:valid});
  await press(af.locator("#checkpoint-confirm-replace"));
  expect(await raw(a,key.tutorial)).toBe(valid);
  await press(af.getByRole("button",{name:"Reload saved progress"}));
  await expect(af.locator("#passage-count")).toContainText("2 /");
});

for(const chapter of ["wolves","tower"] as const) test(chapter+" invalid replacement preserves bytes changed while confirmation is open",async({page,context})=>{
  if(process.env.STORY_STALE_BASELINE)return;
  const f=await open(page,chapter);await press(f.locator("#begin"));await advance(f);
  const valid=await raw(page,key[chapter]);expect(valid).not.toBeNull();
  await page.evaluate(k=>localStorage.setItem(k,"{bad checkpoint"),key[chapter]);
  const a=await context.newPage(),af=await open(a,chapter);
  await press(af.locator("#pause-open"));
  await press(af.locator("#restart"));
  await expect(af.locator("#story-recovery-confirm")).toBeVisible();
  await page.evaluate(({k,v})=>localStorage.setItem(k,v!),{k:key[chapter],v:valid});
  await press(af.locator("#story-recovery-replace"));
  expect(await raw(a,key[chapter])).toBe(valid);
  await press(af.locator("#panel-pause").getByRole("button",{name:"Reload saved progress"}));
  await expect(af.locator("#passage-count")).toContainText("2 /");
});
