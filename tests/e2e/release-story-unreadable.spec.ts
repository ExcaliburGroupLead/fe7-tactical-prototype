import { expect, type FrameLocator, type Locator, type Page } from "@playwright/test";
import { test } from "./localChrome";

const press = (l:Locator) => test.info().project.use.hasTouch ? l.tap() : l.click();
const topics = [
  {name:"Wolves of Winterfell",key:"got-story:wolves:save:v1",kind:"chapter"},
  {name:"Resume archived White Walker tutorial",key:"got-prologue:release:v1",kind:"forest"},
  {name:"Winterfell Secrets",key:"got-story:secrets-canonical:save:v1",kind:"tower"}
] as const;
type Topic=typeof topics[number];
async function open(page:Page,t:Topic,begin=true) {
  await page.goto("/got-game.html"+(t.kind==="tower"?"?tower=canonical":t.kind==="forest"?"?archive=prologue":""));
  await press(page.getByRole("button",{name:t.name,exact:true}));
  const f=page.frameLocator(t.kind==="forest"?"#pov-prologue-frame":"#pov-story-frame");
  if(begin){await expect(f.locator("#begin")).toBeEnabled({timeout:25000});await press(f.locator("#begin"));}
  else await expect(f.locator("#asset-state")).toHaveText(t.kind==="forest"?"The patrol is ready.":"The chapter is ready.",{timeout:25000});
  return f;
}
async function next(f:FrameLocator,n=1) {
  for(let i=0;i<n;i++){await expect(f.locator("#advance")).toBeEnabled({timeout:15000});await press(f.locator("#advance"));}
}
const tile=(f:FrameLocator,x:number,y:number)=>f.locator(`#canonical-tower .pov-tile[data-x="${x}"][data-y="${y}"]`);
const raw=(p:Page,key:string)=>p.evaluate(key=>localStorage.getItem(key),key);
async function readsFail(f:FrameLocator,key:string,failAt=1) {
  await f.locator("body").evaluate((_,{key,failAt})=>{
    const state=window as Window&{allowSaveReads?:()=>void};
    const original=Storage.prototype.getItem;
    let reads=0;
    Storage.prototype.getItem=function(k:string) { if(k===key && ++reads>=failAt) throw new DOMException("Synthetic key-specific read failure","SecurityError"); return original.call(this,k); };
    state.allowSaveReads=()=>{ Storage.prototype.getItem=original; };
  },{key,failAt});
}
const allowReads=(f:FrameLocator)=>f.locator("body").evaluate(()=> (window as Window&{allowSaveReads?:()=>void}).allowSaveReads?.());
for(const t of topics)test(t.kind+" preserves a local commit through a transient storage read failure",async({page})=>{
  const f=await open(page,t);
  if(t.kind==="tower")await next(f,15); else await next(f);
  const before=await raw(page,t.key); expect(before).not.toBeNull();
  await readsFail(f,t.key,t.kind==="tower" && !process.env.STORY_UNREAD_BASELINE ? 3 : 1);
  if(t.kind==="tower") {
    await press(tile(f,1,6)); await press(tile(f,5,5)); await press(f.locator("#original-wait"));
    await expect(tile(f,5,5).locator("[data-unit-id=bran]")).toBeVisible();
    await press(f.locator("#pause-open"));
  } else { await next(f); await expect(f.locator("#passage-count")).toContainText("3 /"); }
  expect(await raw(page,t.key)).toBe(before);
  if(process.env.STORY_UNREAD_BASELINE) {
    await expect(f.getByRole("button",{name:"Reload saved progress",exact:true})).toBeVisible();
    console.log(JSON.stringify({chapter:t.kind,falseConflict:true,retainedBeforeReload:true})); return;
  }
  const retry=(t.kind==="tower"?f.locator("#panel-pause"):f).getByRole("button",{name:"Retry saving",exact:true});
  await expect(retry).toBeVisible();
  await expect((t.kind==="tower"?f.locator("#panel-pause"):f).getByRole("button",{name:"Reload saved progress",exact:true})).toHaveCount(0);
  await press(retry);expect(await raw(page,t.key)).toBe(before);
  await allowReads(f); await press(retry);
  const after=await raw(page,t.key); expect(after).not.toBe(before);
  if(t.kind==="tower")expect(JSON.parse(after!).battle.units.bran.position).toEqual({x:5,y:5});
  else expect(JSON.parse(after!).passageIndex).toBe(2);
});

test("when reads return, Retry saving blocks an actually different checkpoint",async({page})=>{
  if(process.env.STORY_UNREAD_BASELINE)return;
  const t=topics[0],f=await open(page,t);
  await next(f); const before=await raw(page,t.key);
  await readsFail(f,t.key); await next(f);
  const retry=f.getByRole("button",{name:"Retry saving",exact:true});
  await expect(retry).toBeVisible();
  const newer=JSON.stringify({...JSON.parse(before!),passageIndex:4});
  await page.evaluate(({k,v})=>localStorage.setItem(k,v),{k:t.key,v:newer});
  await allowReads(f); await press(retry);
  expect(await raw(page,t.key)).toBe(newer);
  const reload=f.getByRole("button",{name:"Reload saved progress",exact:true});
  await expect(reload).toBeVisible(); await press(reload);
  await expect(f.locator("#passage-count")).toContainText("5 /");
});

for(const t of [topics[0],topics[1]])test(t.kind+" replacement requires fresh confirmation after an unreadable comparison",async({page})=>{
  if(process.env.STORY_UNREAD_BASELINE)return;
  await page.goto("/got-game.html");
  const invalid="{invalid fixture";
  await page.evaluate(({k,v})=>localStorage.setItem(k,v),{k:t.key,v:invalid});
  const f=await open(page,t,false);
  async function openConfirm() {
    if(t.kind==="forest")await press(f.locator("#checkpoint-replace"));
    else {
      if(!await f.locator("#menu-dialog").isVisible())await press(f.locator("#pause-open"));
      await press(f.locator("#restart"));
    }
  }
  const id=t.kind==="forest"?"#checkpoint-confirm-replace":"#story-recovery-replace";
  await openConfirm(); await expect(f.locator(id)).toBeVisible();
  await readsFail(f,t.key); await press(f.locator(id));
  expect(await raw(page,t.key)).toBe(invalid);
  await expect(f.getByRole("button",{name:"Retry saving",exact:true})).toHaveCount(0);
  await allowReads(f); await openConfirm(); await press(f.locator(id));
  expect(await raw(page,t.key)).not.toBe(invalid);
});
