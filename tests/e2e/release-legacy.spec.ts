import { expect, type Locator } from "@playwright/test";
import { test } from "./localChrome";
import { createPovState, startEncounter } from "../../src/got-pov/campaign";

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
    "got-original:save:v1")).toMatchObject({ gameId: "got-original", stageIndex: 0, battle: { objective: { type: "defeat-boss", bossId: "boss" } } });
  await activate(page.locator("#pov-new"));
  await activate(page.locator("#pov-dialog").getByRole("button", { name: "Confirm", exact: true }));
  expect(await page.evaluate(keys => keys.map(key => localStorage.getItem(key)), LEGACY)).toEqual(old);
  expect(errors).toEqual([]);
});


test("an explicit old deterministic checkpoint keeps its legacy rules and bytes when a new original game starts", async ({ page }) => {
  // A narrowly scoped migration fixture is necessary because the new-game UI
  // no longer creates this old schema. It is not full-run acceptance evidence.
  const legacyKey = "got-pov:release:v1", originalKey = "got-original:save:v1";
  const fixture = JSON.stringify(startEncounter(createPovState("fixed", "exchange")));
  await page.addInitScript(({ key, value }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, value);
  }, { key: legacyKey, value: fixture });
  await page.goto("/got-game.html");
  await expect(page.locator("#pov-continue-legacy")).toHaveText("Continue legacy campaign");
  await activate(page.locator("#pov-continue-legacy"));
  await expect(page.locator("body")).toHaveAttribute("data-pov-combat-model", "exchange");
  await expect(page.locator("#pov-legacy-mode")).toContainText("Legacy campaign");
  expect(await page.evaluate(key => localStorage.getItem(key), legacyKey)).toBe(fixture);
  expect(await page.evaluate(key => localStorage.getItem(key), originalKey)).toBeNull();
  await activate(page.locator("#pov-home"));
  await activate(page.locator("#pov-start-campaign"));
  await activate(page.locator("#pov-dialog-confirm"));
  await expect(page.locator("body")).toHaveAttribute("data-pov-screen", "prologue");
  expect(await page.evaluate(key => localStorage.getItem(key), legacyKey)).toBe(fixture);
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), originalKey)).toMatchObject({ gameId: "got-original", stageIndex: 0 });
  await activate(page.locator("#pov-prologue"));
  await activate(page.getByRole("button", { name: "Start training encounter", exact: true }));
  await expect(page.locator("body")).toHaveAttribute("data-pov-combat-model", "original");
  await expect(page.locator('#pov-board [data-unit-id="cavalier"]')).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), legacyKey)).toBe(fixture);
});
