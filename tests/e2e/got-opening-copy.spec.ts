import { expect } from "@playwright/test";
import { test } from "./localChrome";

test("forest opening preserves forward-only speech, narration and resume", async ({ page }) => {
  const activate = (selector: string) =>
    test.info().project.use.hasTouch ? page.locator(selector).tap() : page.locator(selector).click();
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/the-others-return.html");
  await activate("#begin");
  const progress = page.locator("#passage-count");
  const kind = page.locator("#story-controls");
  const dialogue = page.locator("#dialogue-text");
  const portrait = page.locator("#dialogue-portrait");
  await expect(progress).toHaveText("1 / 28");
  await expect(kind).toHaveAttribute("data-dialogue-kind", "speech");
  await expect(page.locator("#speaker-name")).toHaveText("Gared");
  await expect(dialogue).toHaveText("The light's gone. If we wait, we'll be feeling for the trail with our hands.");
  await expect(portrait).toBeVisible();
  await expect(portrait).toHaveAttribute("aria-label", "Gared, sprite portrait");
  await expect(await portrait.evaluate(node => getComputedStyle(node).backgroundImage.startsWith("url("))).toBe(true);
  await expect(page.locator("#previous")).toHaveCount(0);
  await activate("#dialogue-text");
  await expect(progress).toHaveText("2 / 28");
  const keys = () => page.evaluate(() => Object.fromEntries(Object.entries(localStorage)));
  const stored = await keys();
  expect(Object.keys(stored).some(key => key.includes("save"))).toBe(true);
  await page.reload();
  await expect(progress).toHaveText("2 / 28");
  expect(await keys()).toEqual(stored);
  await activate("#journal-open");
  const lines = page.locator("#journal-lines li");
  await expect(lines).toHaveCount(2);
  await expect(lines.first().locator("strong")).toHaveText("Gared");
  await expect(lines.first()).toContainText("we'll be feeling for the trail");
  await page.keyboard.press("ArrowRight");
  await expect(progress).toHaveText("2 / 28");
  await activate("#menu-close");
  await expect(page.locator("#menu-dialog")).toBeHidden();
  for (const passage of [3, 4, 5, 6]) {
    await expect(page.locator("#advance")).toBeEnabled();
    if (passage === 3) await page.keyboard.press("ArrowRight");
    else await activate("#advance");
    await expect(progress).toHaveText(`${passage} / 28`);
  }
  await expect(kind).toHaveAttribute("data-dialogue-kind", "narration");
  await expect(page.locator("#speaker-name")).toHaveText("Narrator");
  await expect(dialogue).toHaveText("Gared takes the reins. Farther up the ridge, the trees swallow Will and Waymar.");
  await expect(portrait).toBeHidden();
  await expect(page.locator("#advance")).toBeDisabled();
  await expect(page.locator("#prologue-canvas canvas")).toHaveAttribute("data-tutorial-grid", "true");
  await activate("#journal-open");
  await expect(lines.last().locator("strong")).toHaveText("Narration");
  await expect(lines.last()).toContainText("Gared takes the reins.");
  expect(errors).toEqual([]);
});
