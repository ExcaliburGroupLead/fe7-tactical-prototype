import { expect, test } from "@playwright/test";

test("boots the tactical map and supports select then attack", async ({ page }) => {
  await page.goto("/");

  const canvas = page.locator("canvas");
  await expect(canvas).toBeVisible();
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.width).toBeGreaterThan(400);
  expect(box!.height).toBeGreaterThan(300);

  const screenshot = await canvas.screenshot();
  expect(screenshot.length).toBeGreaterThan(10_000);

  const clickTile = async (x: number, y: number) => {
    await page.mouse.click(box!.x + (x + 0.5) * (box!.width / 8), box!.y + (y + 0.5) * (box!.height / 7));
  };

  await expect(page.locator("#hud")).toContainText("Objective: defeat-boss");
  await clickTile(1, 1);
  await expect(page.locator("#hud")).toContainText("Selected Mara");
  await clickTile(2, 1);
  await expect(page.locator("#hud")).toContainText("Objective: defeat-boss");
});
