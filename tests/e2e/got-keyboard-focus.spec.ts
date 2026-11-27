import { expect } from "@playwright/test";
import { test } from "./localChrome";
import { createTutorialCheckpoint, TUTORIAL_SAVE_KEY } from "../../src/got-prologue/tutorialPersistence";

test("forest keyboard focus follows the tutorial without committing an attack on open", async ({page}) => {
  test.skip(process.env.GOT_RELEASE_PACKAGE === "1", "The standalone fixture is separate from the embedded package.");
  test.skip(!!test.info().project.use.hasTouch, "Desktop keyboard navigation.");
  const checkpoint = createTutorialCheckpoint(16, {approach:2,clash:0,endTurn:0,escape:0});
  await page.addInitScript(({key, value}) => localStorage.setItem(key, value),
    {key:TUTORIAL_SAVE_KEY, value:JSON.stringify(checkpoint)});
  await page.goto("/the-others-return.html");
  await expect(page.locator("#encounter-visual-lab")).toHaveCount(0);
  const waymar = page.getByRole("button", {name:"Waymar on the map"});
  const other = page.getByRole("button", {name:"Other on the map"});
  const forecast = page.locator("#tutorial-forecast");
  const back = page.locator("#tutorial-back");
  const attack = page.locator("#tutorial-confirm-attack");
  const menu = page.locator("#menu-dialog");
  // Reach the map with real keys, not a direct focus call.
  await expect(waymar).toBeVisible();
  const passage = await page.locator("#passage-count").textContent();
  for (let i=0;i<30;i++) {
    await page.keyboard.press("Tab");
    if (await waymar.evaluate(node => node === document.activeElement)) break;
  }
  await expect(waymar).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(other).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).not.toBeVisible();
  await expect(other).toBeFocused();

  await page.keyboard.press("Space");
  await expect(forecast).toBeFocused();
  await expect(forecast).toHaveAttribute("data-outcome","parry");
  await page.keyboard.press("Space");
  await expect(page.locator("#tutorial-resolution")).toHaveCount(0);
  await expect(page.locator("#passage-count")).toHaveText(passage!);
  await page.keyboard.press("Tab");
  await expect(attack).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(back).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(other).toBeFocused();
  await expect(forecast).toHaveCount(0);

  await page.keyboard.press("Enter");
  await expect(forecast).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(attack).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#tutorial-resolution")).toHaveText("The Other parried. Next: End Turn.");
  await expect(page.locator("#passage-count")).toHaveText(passage!);
  await expect.poll(() => page.evaluate(key => JSON.parse(localStorage.getItem(key)!).tutorialProgress.clash,
    TUTORIAL_SAVE_KEY)).toBe(1);
});

test("closing the tutorial menu does not steal focus from the masthead", async ({page}) => {
  test.skip(process.env.GOT_RELEASE_PACKAGE === "1" || !!test.info().project.use.hasTouch,
    "Requires keyboard on the dev-only fixture.");
  await page.goto("/the-others-return.html?visual-lab=1");
  const sound = page.locator("#sound-toggle");
  const menu = page.locator("#menu-dialog");
  await expect(page.getByRole("button", {name:"Waymar on the map"})).toBeVisible();
  for (let i=0;i<30;i++) {
    await page.keyboard.press("Tab");
    if (await sound.evaluate(node => node === document.activeElement)) break;
  }
  await expect(sound).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).not.toBeVisible();
  await expect(sound).toBeFocused();
});
