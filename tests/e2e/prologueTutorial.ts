import { expect, type Locator, type Page } from "@playwright/test";
import { test } from "./localChrome";

export const TUTORIAL_KEY = "got-prologue:save:v2";
export const LEGACY_STORY_KEY = "got-prologue:save:v1";
export const storyFrame = (page: Page) => page.frameLocator("#pov-prologue-frame");
const activate = (locator: Locator) => test.info().project.use.hasTouch ? locator.tap() : locator.click();

export async function tutorialCheckpoint(page: Page, storageKey = TUTORIAL_KEY) {
  return page.evaluate(key => JSON.parse(localStorage.getItem(key)!), storageKey);
}

/** Actual player input only. Read-only canvas attributes describe rendered sprites. */
export async function playTutorialGate(page: Page, passageIndex: number, capture = false, storageKey = TUTORIAL_KEY): Promise<boolean> {
  const story = storyFrame(page);
  const panel = story.locator("#tutorial-panel");
  const canvas = story.locator("#prologue-canvas canvas");
  const map = (name: string) => activate(story.locator("#tutorial-map-controls").getByRole("button", { name, exact: true }));
  if (![5, 16, 17, 27].includes(passageIndex)) return false;
  await expect(panel).toBeVisible();
  await expect(story.locator("#advance")).toBeDisabled();
  await expect(canvas).toHaveAttribute("data-tutorial-hold", "true");
  await expect(canvas).toHaveAttribute("data-tutorial-passage", ({ 5: "approach:0", 16: "duel:0", 17: "duel:1", 27: "escape:1" } as Record<number, string>)[passageIndex]);

  if (passageIndex === 5) {
    await expect(canvas).toHaveAttribute("data-tutorial-will", "368,432");
    await expect(story.locator("#tutorial-action-state")).toHaveAttribute("data-spent", "false");
    await map("Will on the map");
    await map("Move Will to the blue square");
    await expect(canvas).toHaveAttribute("data-tutorial-preview", "368,272");
    await expect(canvas).toHaveAttribute("data-tutorial-will", "368,272");
    await expect(story.locator('#tutorial-map-controls [data-tutorial-target="destination"]')).not.toBeVisible();
    await expect(story.locator("#tutorial-wait")).toBeEnabled();
    if (capture) await story.locator(".scene-column").screenshot({ path: test.info().outputPath("tutorial-movement-preview.png") });
    await activate(story.locator("#tutorial-back"));
    await expect(canvas).not.toHaveAttribute("data-tutorial-preview", /.+/);
    await expect(canvas).toHaveAttribute("data-tutorial-will", "368,432");
    expect((await tutorialCheckpoint(page, storageKey)).tutorialProgress.approach).toBe(1);
    await map("Move Will to the blue square");
    await expect(story.locator("#tutorial-wait")).toBeEnabled();
    await activate(story.locator("#tutorial-wait"));
    await expect(story.locator("#advance")).toBeDisabled();
    expect((await tutorialCheckpoint(page, storageKey)).tutorialProgress.approach).toBe(2);
    await expect(story.locator("#tutorial-action-state")).toHaveAttribute("data-spent", "true");
    await expect(story.locator("#tutorial-movement-budget")).toContainText(/spent.*5.*remaining.*0/i);
    await expect(canvas).toHaveAttribute("data-tutorial-hold", "false");
    await expect(canvas).toHaveAttribute("data-tutorial-will", "368,272", { timeout: 15000 });
    return false;
  }

  if (passageIndex === 16) {
    await expect(canvas).toHaveAttribute("data-tutorial-waymar", "414,242");
    await map("Waymar on the map");
    await map("Other on the map");
    await expect(story.locator("#tutorial-forecast")).toHaveAttribute("data-outcome", "parry");
    await expect(story.locator("#tutorial-forecast")).toContainText("No damage");
    await expect(story.locator('#tutorial-map-controls [data-tutorial-target="other"]')).not.toBeVisible();
    await expect(story.locator("#tutorial-action-state")).toHaveAttribute("data-spent", "false");
    expect((await tutorialCheckpoint(page, storageKey)).tutorialProgress.clash).toBe(0);
    if (capture) await panel.screenshot({ path: test.info().outputPath("tutorial-attack-forecast.png") });
    await activate(story.locator("#tutorial-back"));
    await expect(canvas).toHaveAttribute("data-tutorial-hold", "true");
    await expect(canvas).toHaveAttribute("data-tutorial-waymar", "414,242");
    expect((await tutorialCheckpoint(page, storageKey)).tutorialProgress.clash).toBe(0);
    await map("Other on the map");
    // Sample the real lunge as soon as it renders. Waymar returns to his
    // starting pose later, so serial save/DOM assertions must not delay this
    // observation until after the brief motion has already finished.
    const attackMotion = canvas.evaluate(node => new Promise<{ passage: string | null; hold: string | null; pose: string }>((resolve, reject) => {
      const observer = new MutationObserver(capture);
      const timeout = window.setTimeout(() => {
        observer.disconnect();
        reject(new Error("Waymar's committed tutorial lunge was not rendered"));
      }, 6000);
      function capture() {
        const passage = node.getAttribute("data-tutorial-passage");
        const hold = node.getAttribute("data-tutorial-hold");
        const pose = node.getAttribute("data-tutorial-waymar");
        if (passage !== "duel:0" || hold !== "false" || !pose || pose === "414,242") return;
        observer.disconnect(); window.clearTimeout(timeout); resolve({ passage, hold, pose });
      }
      observer.observe(node, { attributes: true, attributeFilter: ["data-tutorial-passage", "data-tutorial-hold", "data-tutorial-waymar"] });
      capture();
    }));
    await activate(story.locator("#tutorial-confirm-attack"));
    await expect(story.locator("#advance")).toBeDisabled();
    expect((await tutorialCheckpoint(page, storageKey)).tutorialProgress.clash).toBe(1);
    await expect(story.locator("#tutorial-action-state")).toHaveAttribute("data-spent", "true");
    await expect(story.locator("#tutorial-resolution")).toContainText(/parried/i);
    await expect(canvas).toHaveAttribute("data-tutorial-hold", "false");
    const motion = await attackMotion;
    expect(motion.passage).toBe("duel:0");
    expect(motion.hold).toBe("false");
    expect(motion.pose).not.toBe("414,242");
    const coordinates = motion.pose.split(",").map(Number);
    expect(coordinates).toHaveLength(2);
    expect(coordinates.every(Number.isFinite)).toBe(true);
    return false;
  }

  if (passageIndex === 17) {
    await activate(story.locator("#tutorial-end-turn"));
    const dialog = story.locator("#tutorial-turn-dialog");
    await expect(dialog).toBeVisible();
    await activate(dialog.getByRole("button", { name: "Cancel", exact: true }));
    await expect(story.locator("#passage-count")).toHaveText("18 / 28");
    expect((await tutorialCheckpoint(page, storageKey)).tutorialProgress.endTurn).toBe(0);
    await expect(canvas).toHaveAttribute("data-tutorial-hold", "true");
    await activate(story.locator("#tutorial-end-turn"));
    await activate(dialog.getByRole("button", { name: "End Turn", exact: true }));
    await expect(story.locator("#passage-count")).toHaveText("19 / 28");
    await expect(story.locator("body")).toHaveAttribute("data-stage", "shatter");
    await expect(story.locator("#tutorial-phase")).toContainText("Enemy Turn");
    expect((await tutorialCheckpoint(page, storageKey)).tutorialProgress.endTurn).toBe(1);
    return true;
  }

  await expect(canvas).toHaveAttribute("data-tutorial-gared", "304,432");
  await map("Gared on the map");
  await map("Move Gared to the escape square");
  await expect(canvas).toHaveAttribute("data-tutorial-preview", "208,496");
  await expect(canvas).toHaveAttribute("data-tutorial-gared", "208,496");
  await expect(story.locator('#tutorial-map-controls [data-tutorial-target="destination"]')).not.toBeVisible();
  await activate(story.locator("#tutorial-back"));
  expect((await tutorialCheckpoint(page, storageKey)).tutorialProgress.escape).toBe(0);
  await map("Move Gared to the escape square");
  await expect(story.locator("#tutorial-escape")).toBeEnabled();
  await activate(story.locator("#tutorial-escape"));
  await expect(story.locator("#advance")).toBeDisabled();
  expect((await tutorialCheckpoint(page, storageKey)).tutorialProgress.escape).toBe(1);
  await expect(story.locator("#tutorial-action-state")).toHaveAttribute("data-spent", "true");
  await expect(story.locator("#tutorial-movement-budget")).toContainText(/spent.*5.*remaining.*0/i);
  await expect(canvas).toHaveAttribute("data-tutorial-hold", "false");
  await expect(canvas).toHaveAttribute("data-tutorial-gared", "185,540", { timeout: 15000 });
  await expect(canvas).toHaveAttribute("data-tutorial-gared-visible", "false", { timeout: 15000 });
  return false;
}
