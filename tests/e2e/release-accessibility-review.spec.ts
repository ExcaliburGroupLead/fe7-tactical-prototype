import {expect,type Locator,type Page} from "@playwright/test";
import {test} from "./localChrome";
const activate=(loc:Locator)=>test.info().project.use.hasTouch?loc.tap():loc.click();
const tile=(page:Page,x:number,y:number)=>page.locator(`.pov-tile[data-x="${x}"][data-y="${y}"]`);
const originalKey="got-original:save:v1";
const saved=(page:Page,key=originalKey)=>page.evaluate(k=>localStorage.getItem(k),key);
const begin=async(page:Page)=>{
 await page.goto("/got-game.html?encounter=1");await activate(page.getByRole("button",{name:"Start training encounter",exact:true}));
 await expect(page.locator("body")).toHaveAttribute("data-pov-screen","battle");
};
const within=async(loc:Locator,size:{width:number,height:number},minHeight=0)=>{
 const b=await loc.boundingBox();expect(b).not.toBeNull();expect(b!.x).toBeGreaterThanOrEqual(0);expect(b!.y).toBeGreaterThanOrEqual(0);expect(b!.x+b!.width).toBeLessThanOrEqual(size.width+0.5);expect(b!.y+b!.height).toBeLessThanOrEqual(size.height+0.5);expect(b!.height).toBeGreaterThanOrEqual(minHeight);
};
for(const size of [{width:320,height:640},{width:844,height:390}]){
 test(`compact original map and accessible alternate selection remain usable at ${size.width}×${size.height}`,async({page})=>{
  await page.setViewportSize(size);await page.emulateMedia({reducedMotion:"reduce"});await begin(page);
  const raw=await saved(page),board=page.locator("#pov-board"),mara=tile(page,2,4);
  await within(board,size);const dims=await mara.boundingBox();expect(dims!.width).toBeGreaterThanOrEqual(27);expect(dims!.height).toBeGreaterThanOrEqual(27);
  for(const sel of [".pov-coordinate",".original-token-mark",".pov-tile-hp"]){
    const infos=await mara.locator(sel).evaluate(e=>({font:Number.parseFloat(getComputedStyle(e).fontSize),rect:e.getBoundingClientRect().toJSON()}));
    expect(infos.font).toBeGreaterThanOrEqual(12);expect(infos.rect.width).toBeGreaterThan(0);expect(infos.rect.left).toBeGreaterThanOrEqual(dims!.x-0.5);expect(infos.rect.right).toBeLessThanOrEqual(dims!.x+dims!.width+0.5);expect(infos.rect.top).toBeGreaterThanOrEqual(dims!.y-0.5);expect(infos.rect.bottom).toBeLessThanOrEqual(dims!.y+dims!.height+0.5);
  }
  const menu=page.locator("#pov-compact-menu");await within(menu,size,44);
  await activate(menu);await expect(menu).toHaveAttribute("aria-expanded","true");
  for(const id of ["#pov-save","#pov-load","#pov-new","#pov-prologue","#pov-journal","#pov-home","#pov-story-menu","#pov-help"])await within(page.locator(id),size,44);
  await activate(menu);await expect(menu).toHaveAttribute("aria-expanded","false");
  for(const id of ["#original-map-choices","#original-journal","#original-end-turn"])await within(page.locator(id),size,44);
  await activate(page.locator("#original-map-choices"));const dialog=page.locator("#original-map-picker");
  await expect(dialog).toBeVisible();await within(dialog.locator("select"),size,44);await within(page.locator("#original-map-confirm"),size,44);await within(page.locator("#original-map-close"),size,44);
  await dialog.locator("select").selectOption("2,4");await activate(page.locator("#original-map-confirm"));await expect(dialog).toBeHidden();await expect(page.locator("body")).toHaveAttribute("data-pov-mode","move");
  await activate(page.locator("#original-map-choices"));await dialog.locator("select").selectOption("4,4");await activate(page.locator("#original-map-confirm"));
  await expect(page.locator("body")).toHaveAttribute("data-pov-mode","command");await expect(tile(page,4,4)).toHaveAttribute("aria-label",/Mara/);
  expect(await saved(page)).toBe(raw);await within(page.locator("#pov-back"),size,44);
  // Back cancels the same original movement preview, not an alternate reducer.
  await activate(page.locator("#pov-back"));await expect(tile(page,2,4)).toHaveAttribute("aria-label",/Mara/);expect(await saved(page)).toBe(raw);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight+1)).toBe(true);
 });
}

test("native motion query disables unguarded walk bounce and live default JS movement",async({page})=>{
 await page.emulateMedia({reducedMotion:"no-preference"});await begin(page);
 const control=page.locator("#pov-reduced-motion");await expect(control).not.toBeChecked();
 const computed=()=>page.locator('.original-token[data-unit-id="knight"]').evaluate(token=>{token.setAttribute("data-walking","true");const name=getComputedStyle(token.querySelector("svg")!).animationName;token.removeAttribute("data-walking");return name;});
 expect(await computed()).toBe("original-walk");
 await page.emulateMedia({reducedMotion:"reduce"});await expect(control).toBeChecked();expect(await computed()).toBe("none");
 const raw=await saved(page);
 await page.evaluate(()=>{
   const root=document.querySelector(".original-battle")!;
   (window as any).observedWalk=false;
   new MutationObserver(()=>{if(root.querySelector("[data-walking]"))(window as any).observedWalk=true;}).observe(root,{childList:true,subtree:true,attributes:true});
 });
 await activate(tile(page,2,4));await activate(tile(page,4,4));await expect(tile(page,4,4)).toHaveAttribute("aria-label",/Mara/);
 await expect(page.locator("[data-walking]")).toHaveCount(0);expect(await page.evaluate(()=> (window as any).observedWalk)).toBe(false);
 expect(await saved(page)).toBe(raw);await activate(page.locator("#pov-back"));
 await page.emulateMedia({reducedMotion:"no-preference"});await expect(control).not.toBeChecked();
 expect(await computed()).toBe("original-walk");
 // An explicitly chosen in-game setting remains independent of OS default,
 // while the CSS compositor guard still respects native no-preference.
 await activate(control);await expect(control).toBeChecked();await page.reload();
 await expect(control).toBeChecked();
});

for(const {size,reduced} of [{size:{width:320,height:640},reduced:"no-preference" as const},{size:{width:844,height:390},reduced:"no-preference" as const},{size:{width:320,height:640},reduced:"reduce" as const}]){
 test(`combat labels and actual motion hints at ${size.width}×${size.height} · ${reduced}`,async({page})=>{
  await page.setViewportSize(size);await page.emulateMedia({reducedMotion:reduced});await page.goto("/got-game.html");
  await page.evaluate(()=>localStorage.setItem("got-story:campaign-handoff:v1",JSON.stringify({version:1,content:"castle-crossroads-high-road",index:3})));
  await page.reload();await activate(page.getByRole("button",{name:"Continue campaign",exact:true}));await activate(page.getByTestId("campaign-battle"));
  const road=page.getByTestId("high-road"),b=(n:string)=>road.locator(`[data-tile="${n}"]`),cmd=(n:string)=>road.locator("#"+n),combat=page.locator("#pov-combat");
  await activate(b("B3"));await activate(b("E2"));await activate(cmd("attack"));await activate(b("F2"));
  await page.evaluate(()=>{
    const player=document.querySelector<HTMLElement>("#pov-combat")!;
    (window as any).motionSamples=[];
    new MutationObserver(()=>{
      if(player.hidden||player.dataset.busy!=="true")return;
      const selectors=[".combat-fighter",".combat-projectile",".combat-impact",".combat-amount"];
      (window as any).motionSamples.push({reduced:player.dataset.reducedMotion,hints:selectors.map(s=>getComputedStyle(player.querySelector(s)!).willChange),pose:player.querySelector<HTMLElement>("#pov-combat-actor")!.dataset.pose,arrow:!player.querySelector<HTMLElement>("#pov-combat-projectile")!.hidden});
    }).observe(player,{subtree:true,attributes:true,childList:true});
  });
  await activate(cmd("confirm"));const bytes=await saved(page,"got-story:high-road-escape:v1");expect(bytes).not.toBeNull();
  if(reduced==="no-preference"){
    await expect(combat).toBeVisible();await expect(combat).toHaveAttribute("data-reduced-motion","false");
    const bounds=await combat.boundingBox();expect(bounds).not.toBeNull();
    for(const sel of [".combat-eyebrow",".combat-unit-role","#pov-combat-actor-hp","#pov-combat-target-hp",".combat-sequence",".combat-status","#pov-combat-skip",".combat-strike"]){
      for(const loc of await combat.locator(sel).all()){
        expect(Number.parseFloat(await loc.evaluate(e=>getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(12);
        const box=await loc.boundingBox();expect(box).not.toBeNull();expect(box!.y).toBeGreaterThanOrEqual(0);expect(box!.y+box!.height).toBeLessThanOrEqual(Math.min(size.height,bounds!.y+bounds!.height));
      }
    }
    await within(combat.locator("#pov-combat-skip"),size,44);await activate(combat.locator("#pov-combat-skip"));
  }
  await expect(combat).toBeHidden({timeout:10000});expect(await saved(page,"got-story:high-road-escape:v1")).toBe(bytes);
  const samples=await page.evaluate(()=> (window as any).motionSamples);
  expect(samples.length).toBeGreaterThan(0);
  if(reduced==="reduce"){
    expect(samples.every((s:any)=>s.reduced==="true"&&s.hints.every((h:string)=>h==="auto")&&s.pose==="ready"&&!s.arrow)).toBe(true);
  }else{
    expect(samples.some((s:any)=>s.reduced==="false"&&s.hints[0].includes("transform")&&s.hints[1]==="transform"&&s.hints[2]==="opacity")).toBe(true);
  }
 });
}

