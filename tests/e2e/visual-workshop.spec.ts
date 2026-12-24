import { expect } from "@playwright/test";
import { test } from "./localChrome";

test("visual workshop covers cast and neutral scenes without touching saves", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(e.message));
  const failures: string[] = [];
  page.on("response", r => { if(r.status() >= 400) failures.push(r.url()); });
  await page.goto("/got-visual.html");
  await page.evaluate(() => localStorage.setItem("got-pov:save:v1", "visual-workshop-sentinel"));
  for (const id of ["duel","wight","defeat","bow","care","exchange"]) {
    await page.locator(`[data-case=${id}]`).click();
    await expect(page.locator("#pov-combat")).toHaveAttribute("data-busy","false");
    await expect(page.locator("#pov-combat-status")).not.toBeEmpty();
    if (["duel","wight","defeat"].includes(id)) {
      expect(await page.locator("#pov-combat .combat-native-sprite").evaluateAll(imgs => imgs.every(i => (i as HTMLImageElement).naturalWidth === 64))).toBe(true);
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await expect(page.locator("#pov-combat-strike")).toHaveText("Follow-up");
  await page.locator("[data-case=duel]").click();
  await expect(page.locator("#pov-combat")).toHaveAttribute("data-busy","false");
  await page.screenshot({path:`docs/visual-review/workshop-${info.project.name}.png`,fullPage:true});
  expect(await page.evaluate(()=>localStorage.getItem("got-pov:save:v1"))).toBe("visual-workshop-sentinel");
  expect(errors).toEqual([]);expect(failures).toEqual([]);
});

test("normal motion samples PNG poses and skip ends the same clip", async ({ page }) => {
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.goto("/got-visual.html");
  await page.getByRole("button",{name:"Replay scene",exact:true}).click();
  await page.waitForFunction(()=>document.querySelector("#pov-combat")?.getAttribute("data-stage")==="strike");
  await expect(page.locator("#pov-combat-actor .combat-native-sprite")).toHaveAttribute("src",/action_waymar_2/);
  await page.getByRole("button",{name:"Skip animation",exact:true}).click();
  await expect(page.locator("#pov-combat-target-hp")).toHaveText("16/24 HP");
  await expect(page.locator("#pov-combat")).toHaveAttribute("data-busy","false");
  await page.locator("#reduce").check();
  await expect(page.locator("#pov-combat")).toHaveAttribute("data-reduced-motion","true");
  await expect(page.locator("#pov-combat-actor .combat-native-sprite")).toHaveAttribute("src",/waymar_royce/);
});

test("missing PNG falls back to the neutral figure without locking playback", async ({page}) => {
  const aborted: string[] = [];
  // Source uses the original name; Vite's immutable output adds a content hash.
  // Match only this character's standing PNG, never all art or another pose.
  await page.route(url => /\/waymar_royce(?:-[A-Za-z0-9_-]+)?\.png$/.test(url.pathname), route => {
    aborted.push(route.request().url()); return route.abort("failed");
  });
  await page.goto("/got-visual.html");
  await expect(page.locator("#pov-combat")).toHaveAttribute("data-busy","false");
  await expect.poll(() => aborted.length, "the missing-art fault actually intercepted a runtime request").toBeGreaterThan(0);
  await expect(page.locator("#pov-combat-actor")).toHaveAttribute("data-sprite","false");
  await expect(page.locator("#pov-combat-actor .combat-pixel-figure")).toBeVisible();
  await expect(page.locator("#pov-combat-target-hp")).toHaveText("16/24 HP");
});

test("workshop structural labels meet a 12px floor and remain readable on narrow layouts",async({page})=>{
  await page.goto("/got-visual.html");
  const selectors=[".workshop-header",".workshop-header>span",".eyebrow","nav button span",".roster small","footer",".aside-note"];
  for(const width of [1280,375,320]){
    await page.setViewportSize({width,height:800});
    for(const selector of selectors){
      const elements=page.locator(selector);
      expect(await elements.count(),selector).toBeGreaterThan(0);
      for(const el of await elements.all()){
        if(!await el.isVisible())continue;
        const size=await el.evaluate(node=>parseFloat(getComputedStyle(node).fontSize));
        expect(size,`${width}px ${selector}`).toBeGreaterThanOrEqual(12);
      }
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    const scene=page.locator("nav button[data-case=duel]");await expect(scene).toBeVisible();
    expect((await scene.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    if(test.info().project.use.hasTouch)await scene.tap();else{await scene.focus();await page.keyboard.press("Enter");}
    await expect(scene).toHaveAttribute("aria-pressed","true");
    await expect(page.locator("#pov-combat")).toHaveAttribute("data-busy","false");
  }
});

test("shared combat labels meet 12px and OS reduced motion disables compositor hints",async({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/got-visual.html");
  const combat=page.locator("#pov-combat"),fighter=page.locator("#pov-combat-actor");
  await expect(combat).toHaveAttribute("data-busy","false");
  const labels=combat.locator(".combat-eyebrow,.combat-unit-role,.combat-hud p,.combat-sequence");
  for(const width of [320,390,1280]){
    await page.setViewportSize({width,height:800});
    for(const label of await labels.all())if(await label.isVisible())expect(await label.evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(12);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
  await expect(fighter).toHaveCSS("will-change","auto");
  // The explicit workshop override can request movement, but the CSS-level
  // OS preference still suppresses compositor hints even before/without JS.
  await page.locator("#reduce").uncheck();
  await expect(combat).toHaveAttribute("data-busy","true");
  await expect(combat).toHaveAttribute("data-reduced-motion","false");
  await expect(fighter).toHaveCSS("will-change","auto");
  await page.getByRole("button",{name:"Skip animation"}).click();await expect(combat).toHaveAttribute("data-busy","false");
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.getByRole("button",{name:"Replay scene"}).click();await expect(combat).toHaveAttribute("data-busy","true");
  await expect(fighter).toHaveCSS("will-change",/transform.*opacity/);
  await page.getByRole("button",{name:"Skip animation"}).click();await expect(combat).toHaveAttribute("data-busy","false");
  await expect(fighter).toHaveCSS("will-change","auto");
});
