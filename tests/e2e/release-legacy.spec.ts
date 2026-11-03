import { expect, type Locator } from "@playwright/test";
import { test } from "./localChrome";

const LEGACY = ["got-pov:save:v1", "got-prologue:save:v2", "got-prologue:save:v1"];
const activate = (control: Locator) => control.click();

test("release New game preserves populated legacy demo saves created through normal input", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/got-pov.html");
  await activate(page.getByRole("button", { name: "Open mechanics encounter", exact: true }));
  await activate(page.getByRole("button", { name: "Start training encounter", exact: true }));
  await activate(page.getByRole("button", { name: "Save game", exact: true }));
  await activate(page.getByRole("button", { name: "View prologue", exact: true }));
  const oldStory = page.frameLocator("#pov-prologue-frame");
  await expect(oldStory.locator("#asset-state")).toHaveText("The patrol is ready.", { timeout: 20000 });
  await activate(oldStory.locator("#begin"));
  const old = await page.evaluate(keys => keys.map(key => localStorage.getItem(key)), LEGACY);
  expect(old[0]).not.toBeNull();
  expect(old[1]).not.toBeNull();

  await page.goto("/got-game.html");
  await expect(page.locator("body")).toHaveAttribute("data-pov-screen", "home");
  await activate(page.locator("#pov-start-campaign"));
  await expect(page.locator("body")).toHaveAttribute("data-pov-screen", "prologue");
  expect(await page.evaluate(keys => keys.map(key => localStorage.getItem(key)), LEGACY)).toEqual(old);
  await activate(page.locator("#pov-prologue"));
  await activate(page.getByRole("button", { name: "Start training encounter", exact: true }));
  await activate(page.getByRole("button", { name: "Save game", exact: true }));
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!),
    "got-pov:release:v1")).toMatchObject({ contentVersion: "neutral-release-v1", battle: { combatModel: "exchange" } });
  await activate(page.locator("#pov-new"));
  await activate(page.locator("#pov-dialog").getByRole("button", { name: "Confirm", exact: true }));
  expect(await page.evaluate(keys => keys.map(key => localStorage.getItem(key)), LEGACY)).toEqual(old);
  expect(errors).toEqual([]);
});
