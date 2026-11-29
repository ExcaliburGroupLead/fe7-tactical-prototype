import { expect, type FrameLocator, type Locator, type Page } from "@playwright/test";
import { test } from "./localChrome";
import { TIMELINE } from "../../src/got-wolves/model";
import { CLIMB_INDEX, DIRECTED_PASSAGES, EXCHANGES } from "../../src/got-secrets/story";
import { SECRETS_DIRECTED_SAVE_KEY } from "../../src/got-story/bridge";

const key={canonical:"got-story:secrets-canonical:save:v1",legacy:"got-story:secrets:save:v1",directed:SECRETS_DIRECTED_SAVE_KEY};
const press=(l:Locator)=>test.info().project.use.hasTouch?l.tap():l.click();
const story=(p:Page)=>p.frameLocator("#pov-story-frame");
const button=(p:Page,name:string)=>p.getByRole("button",{name,exact:true});
const bytes=(p:Page,k:string)=>p.evaluate(k=>localStorage.getItem(k),k);
async function next(f:FrameLocator, target?:Locator) {
  await expect(f.locator("#advance")).toBeEnabled({timeout:15000});
  await press(target??f.locator("#advance"));
}
async function open(p:Page,name:string) {
  await press(button(p,name));
  const f=story(p); await expect(f.locator("body")).toHaveAttribute("data-stage",/.+/);
  return f;
}
async function begin(f:FrameLocator) {
  await expect(f.locator("#begin")).toBeEnabled({timeout:20000}); await press(f.locator("#begin"));
}

test("the shipped route presents direwolves and the tower as directed cutscenes",async({page})=>{
  await page.goto("/got-game.html");
  const wolves=await open(page,"Wolves of Winterfell"); await begin(wolves);
  for(const [i,passage] of TIMELINE.entries()){
    await expect(wolves.locator("#passage-count")).toContainText(`${i+1} /`);
    if(passage.stage==="discovery"){
      await expect(wolves.locator("#dialogue-text")).toHaveText(passage.line.text);
      await expect(wolves.locator("#pov-board, #original-wait, [data-control]")).toHaveCount(0);
    }
    await next(wolves,passage.stage==="discovery"?wolves.locator("#dialogue-text"):undefined);
  }
  await press(wolves.locator("#story-continue"));
  const directed=story(page);
  await expect(directed.locator("body")).toHaveAttribute("data-tower-edition","directed");
  await begin(directed);
  for(const [i,passage] of DIRECTED_PASSAGES.entries()){
    await expect(directed.locator("#passage-count")).toContainText(`${i+1} /`);
    await expect(directed.locator("#dialogue-text")).toHaveText(passage.line.text);
    await expect(directed.locator("#pov-board, #original-wait, [data-control]")).toHaveCount(0);
    if(passage.line.kind==="narration")await expect(directed.locator("#dialogue-portrait")).toBeHidden();
    if(EXCHANGES.includes(passage.line)){
      await expect(directed.locator("#dialogue-kind")).toHaveText("OVERHEARD");
      const portrait=directed.locator("#portrait-image");
      await expect(portrait).toHaveAttribute("alt",new RegExp(passage.line.speaker+".*existing character sheet"));
      await expect.poll(()=>portrait.evaluate(p=>(p as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    }
    if(passage.stage==="push"&&passage.lineIndex===1) await page.screenshot({path:test.info().outputPath("directed-push.png")});
    await next(directed,i>=CLIMB_INDEX&&i<CLIMB_INDEX+4?directed.locator("#dialogue-text"):undefined);
  }
  await expect(directed.locator("body")).toHaveAttribute("data-stage","ending");
  await press(directed.locator("#ending-journal"));
  for(const exchange of EXCHANGES)
    await expect(directed.locator("#journal-lines").getByText(exchange.text,{exact:true})).toHaveCount(1);
  await expect(directed.locator("#journal-lines li")).toHaveCount(DIRECTED_PASSAGES.length);
  expect((JSON.parse((await bytes(page,key.directed))!)).passageIndex).toBe(DIRECTED_PASSAGES.length);
  expect(await bytes(page,key.canonical)).toBeNull(); expect(await bytes(page,key.legacy)).toBeNull();
  await press(directed.locator("#menu-close"));
  await press(directed.locator("#story-continue"));
  await expect(page.getByTestId("castle-lesson")).toContainText("Castle Black · Yard practice");
});

test("archived saves are only resumed by their own explicit route and remain byte-identical",async({page})=>{
  await page.goto("/got-game.html?tower=canonical");
  const canonical=await open(page,"Winterfell Secrets"); await begin(canonical);
  for(let i=0;i<CLIMB_INDEX;i++)await next(canonical);
  const tile=(x:number,y:number)=>canonical.locator(`#canonical-tower .pov-tile[data-x="${x}"][data-y="${y}"]`);
  await press(tile(1,6)); await press(tile(5,5)); await press(canonical.locator("#original-wait"));
  await expect(tile(5,5).locator("[data-unit-id=bran]")).toBeVisible();
  const archivedGrid=await bytes(page,key.canonical);
  expect(JSON.parse(archivedGrid!).battle.units.bran.position).toEqual({x:5,y:5});

  await page.goto("/got-game.html?tower=legacy");
  const legacy=await open(page,"Winterfell Secrets"); await begin(legacy); await next(legacy);
  const archivedClimb=await bytes(page,key.legacy);
  expect(JSON.parse(archivedClimb!).passageIndex).toBe(1);
  await page.goto("/got-game.html");
  await expect(button(page,"Continue story chapter")).toHaveCount(0);
  await expect(button(page,"Resume archived tower grid")).toBeVisible();
  await expect(button(page,"Resume archived tower climb")).toBeVisible();
  const directed=await open(page,"Winterfell Secrets");
  await expect(directed.locator("body")).toHaveAttribute("data-tower-edition","directed");
  await expect(directed.locator("body")).toHaveAttribute("data-stage","title");
  expect(await bytes(page,key.directed)).toBeNull();
  await begin(directed);
  for(let i=0;i<CLIMB_INDEX+2;i++)await next(directed);
  await expect(directed.locator("#dialogue-text")).toHaveText(EXCHANGES[1].text);
  const directedSaved=await bytes(page,key.directed);
  await page.reload();
  const resumed=await open(page,"Continue story chapter");
  await expect(resumed.locator("#dialogue-text")).toHaveText(EXCHANGES[1].text);
  expect(await bytes(page,key.directed)).toBe(directedSaved);
  expect(await bytes(page,key.canonical)).toBe(archivedGrid);
  expect(await bytes(page,key.legacy)).toBe(archivedClimb);
  await page.reload();
  const oldGrid=await open(page,"Resume archived tower grid");
  await expect(oldGrid.locator("body")).toHaveAttribute("data-tower-edition","canonical");
  await expect(oldGrid.locator('#canonical-tower .pov-tile[data-x="5"][data-y="5"] [data-unit-id=bran]')).toBeVisible();
  await page.reload();
  const oldClimb=await open(page,"Resume archived tower climb");
  await expect(oldClimb.locator("body")).toHaveAttribute("data-tower-edition","legacy");
  await expect(oldClimb.locator("#passage-count")).toContainText("2 /");
  expect(await bytes(page,key.canonical)).toBe(archivedGrid);
  expect(await bytes(page,key.legacy)).toBe(archivedClimb);
});

test("a malformed directed checkpoint is replaced only after confirmation and never changes archived bytes",async({page})=>{
  await page.goto("/got-game.html");
  await page.evaluate(({key})=>{
    localStorage.setItem(key.directed,"invalid directed");
    localStorage.setItem(key.canonical,"archived grid bytes");
    localStorage.setItem(key.legacy,"archived climb bytes");
  },{key});
  const f=await open(page,"Winterfell Secrets");
  await expect(f.locator("#asset-state")).toHaveText("The chapter is ready.");
  await press(f.locator("#pause-open")); await press(f.locator("#restart"));
  await expect(f.locator("#story-recovery-confirm")).toBeVisible();
  await press(f.locator("#story-recovery-cancel"));
  expect(await bytes(page,key.directed)).toBe("invalid directed");
  await press(f.locator("#restart")); await press(f.locator("#story-recovery-replace"));
  expect(JSON.parse((await bytes(page,key.directed))!).passageIndex).toBe(-1);
  expect(await bytes(page,key.canonical)).toBe("archived grid bytes");
  expect(await bytes(page,key.legacy)).toBe("archived climb bytes");
});

test("directed recovery declines changed bytes after the replacement prompt opens",async({page})=>{
  await page.goto("/got-game.html");
  const first=await open(page,"Winterfell Secrets");await begin(first); await next(first);
  const good=await bytes(page,key.directed);
  await page.evaluate(key=>localStorage.setItem(key,"invalid directed"),key.directed);
  await page.reload();
  const recovery=await open(page,"Winterfell Secrets");
  await expect(recovery.locator("#asset-state")).toHaveText("The chapter is ready.");
  await press(recovery.locator("#pause-open")); await press(recovery.locator("#restart"));
  await expect(recovery.locator("#story-recovery-confirm")).toBeVisible();
  await page.evaluate(({k,v})=>localStorage.setItem(k,v!),{k:key.directed,v:good});
  await press(recovery.locator("#story-recovery-replace"));
  expect(await bytes(page,key.directed)).toBe(good);
  await press(recovery.locator("#panel-pause").getByRole("button",{name:"Reload saved progress"}));
  await expect(recovery.locator("#passage-count")).toContainText("2 /");
  expect(await bytes(page,key.canonical)).toBeNull(); expect(await bytes(page,key.legacy)).toBeNull();
});
