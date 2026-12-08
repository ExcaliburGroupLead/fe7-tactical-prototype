import { expect } from "@playwright/test";
import { test } from "./localChrome";

test("lab role shapes compare on the same forest scene without changing the clash", async ({page, context}) => {
  test.skip(process.env.GOT_RELEASE_PACKAGE === "1" || !test.info().project.use.hasTouch,
    "Dev-only comparison on the narrow real-art fixture.");
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/the-others-return.html");
  await expect(page.locator("#begin")).toBeEnabled();
  await expect(page.locator(".lab-role-overlay")).toHaveCount(0);
  const keys = await page.evaluate(() => Object.fromEntries(Object.entries(localStorage)));
  await page.goto("/the-others-return.html?visual-lab=1");
  const toggle = page.getByRole("button", {name: "Role cues"});
  const field = page.locator(".playfield");
  const overlay = page.locator(".lab-role-overlay");
  const canvas = page.locator("#prologue-canvas canvas");
  const forecast = page.locator("#tutorial-forecast");
  const enemy = page.getByRole("button", {name: "Other on the map"});
  const actorByRole = { player: "waymar", enemy: "other", ally: "will" } as const;
  await expect(canvas).toHaveAttribute("data-tutorial-will-visible", "true");
  await page.getByRole("button", {name: "Waymar on the map"}).tap();
  await enemy.tap();
  await expect(forecast).toHaveAttribute("data-outcome", "parry");
  const stable = [await field.boundingBox(), await canvas.boundingBox(), await forecast.boundingBox()];
  const cdp = await context.newCDPSession(page);
  for (const type of ["none", "deuteranopia", "achromatopsia"] as const) {
    await cdp.send("Emulation.setEmulatedVisionDeficiency", {type});
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await expect(overlay).toBeHidden();
    const screenshot = (mode: string) => page.screenshot({
      path: test.info().outputPath(`forest-${type}-${mode}.png`),
      animations: "disabled", style: "#turn-transition {visibility:hidden !important}",
    });
    await screenshot("baseline");
    await toggle.tap();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    const shapes: string[] = [];
    for (const [role, actor] of Object.entries(actorByRole)) {
      const marker = overlay.locator(`[data-lab-role=${role}][data-lab-actor=${actor}]`);
      await expect(marker).toBeVisible();
      const geometry = await marker.locator("path").getAttribute("d");
      expect(geometry).toBeTruthy();
      shapes.push(geometry!);
      expect(geometry).toBe(await page.locator(`.lab-role-legend[data-lab-role=${role}] path`).getAttribute("d"));
    }
    await expect(overlay.locator("[data-lab-role=support]")).toHaveCount(0);
    const support = page.locator(".lab-role-legend[data-lab-role=support]");
    await expect(support).toBeVisible();
    shapes.push((await support.locator("path").getAttribute("d"))!);
    expect(new Set(shapes).size).toBe(4);
    expect([await field.boundingBox(), await canvas.boundingBox(), await forecast.boundingBox()]).toEqual(stable);
    await screenshot("cues");
    await toggle.tap();
  }
  await cdp.send("Emulation.setEmulatedVisionDeficiency", {type:"none"});
  await toggle.tap();
  await page.locator("#tutorial-back").tap();
  await expect(enemy).toBeVisible();
  await enemy.tap();
  await page.locator("#tutorial-confirm-attack").tap();
  await expect(page.locator("#tutorial-resolution")).toHaveText("The Other parried. Next: End Turn.");
  await expect(overlay.locator(".lab-role-marker:visible")).toHaveCount(0);
  await page.getByRole("button", {name:"Reset clash"}).tap();
  await expect(overlay.locator(".lab-role-marker:visible")).toHaveCount(3);
  expect(await page.evaluate(() => Object.fromEntries(Object.entries(localStorage)))).toEqual(keys);
  expect(errors).toEqual([]);
});
