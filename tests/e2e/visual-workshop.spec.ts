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
