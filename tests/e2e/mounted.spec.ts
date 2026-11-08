import { expect, type Locator, type Page } from "@playwright/test";
import { test as base } from "./localChrome";

const test = base.extend<{ game: Page }>({
  game: async ({ page }, use) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto("/");
    await expect(page.locator("#map-shell")).toHaveAttribute("data-rendered", "8,7");
    if (test.info().project.use.hasTouch) expect(await page.evaluate(() => navigator.maxTouchPoints)).toBeGreaterThan(0);
    await use(page);
    expect(errors).toEqual([]);
    await expect(page.locator("#error")).toBeEmpty();
  }
});

const tile = (page: Page, x: number, y: number) => page.locator(`.tile-hit[data-x="${x}"][data-y="${y}"]`);
const activate = (locator: Locator) => test.info().project.use.hasTouch ? locator.tap() : locator.click();
const command = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const back = (page: Page) => activate(command(page, "Back"));
const mode = (page: Page, value: string) => expect(page.locator("body")).toHaveAttribute("data-mode", value);

test("rescue confirmation, retained Canto, rollback and next-turn Drop use the ordinary encounter", async ({ game: page }) => {
  test.setTimeout(60_000);
  await activate(tile(page, 3, 6));
  await activate(tile(page, 2, 5));
  await activate(command(page, "Rescue"));
  await activate(tile(page, 2, 6));
  await mode(page, "rescue-confirm");
  await back(page);
  await expect(tile(page, 2, 6)).toHaveAttribute("aria-label", /Nia, 20 HP/);
  await back(page);
  await back(page);
  await mode(page, "move");
  await expect(tile(page, 3, 6)).toHaveAttribute("aria-label", /Alder/);

  await activate(tile(page, 2, 5));
  await activate(command(page, "Rescue"));
  await activate(tile(page, 2, 6));
  await activate(command(page, "Confirm Rescue"));
  await mode(page, "canto");
  await expect(page.locator("#panel")).toContainText("Carrying Nia");
  await expect(page.locator("#panel")).toContainText("Movement remaining: 5");
  await expect(tile(page, 2, 6)).not.toHaveAttribute("aria-label", /Nia/);
  await expect(page.locator("#end-phase")).toBeDisabled();
  await activate(tile(page, 4, 5));
  await mode(page, "canto-command");
  await expect(page.locator("#panel")).toContainText("Movement remaining: 3");
  await expect(command(page, "Trade")).toHaveCount(0);
  await expect(command(page, "Rescue")).toHaveCount(0);
  await expect(command(page, "Drop")).toHaveCount(0);
  await back(page);
  await mode(page, "canto");
  await expect(tile(page, 2, 5)).toHaveAttribute("aria-label", /Alder/);
  await expect(page.locator("#panel")).toContainText("Movement remaining: 5");
  await activate(tile(page, 0, 6));
  await activate(command(page, "Wait"));
  await mode(page, "idle");
  await expect(tile(page, 0, 6)).toHaveAttribute("aria-label", /Alder.*done/);

  await activate(command(page, "End Player Phase"));
  await activate(command(page, "Confirm"));
  await expect(page.locator("#phase")).toContainText("TURN 02", { timeout: 10000 });
  await expect(page.locator("#phase")).toContainText("Player Phase");
  await activate(tile(page, 0, 6));
  await activate(tile(page, 0, 6));
  await activate(command(page, "Drop"));
  await activate(tile(page, 0, 5));
  await mode(page, "drop-confirm");
  await back(page);
  await expect(tile(page, 0, 5)).not.toHaveAttribute("aria-label", /Nia/);
  await expect(page.locator("#panel")).toContainText("Carrying Nia");
  await activate(tile(page, 0, 5));
  await activate(command(page, "Confirm Drop"));
  await expect(tile(page, 0, 5)).toHaveAttribute("aria-label", /Nia.*done/);
  await mode(page, "canto");
  await expect(page.locator("#panel")).toContainText("Movement remaining: 7");
  await expect(page.locator("#panel")).not.toContainText("Carrying Nia");
  await page.screenshot({ path: test.info().outputPath("mounted-drop.png"), fullPage: true });
  await activate(tile(page, 0, 6));
  await activate(command(page, "Wait"));
  await activate(tile(page, 0, 5));
  await mode(page, "idle");
  await expect(tile(page, 0, 5)).toHaveAttribute("aria-label", /Nia.*done/);
});

test("Trade selects real inventory slots and cancellation cannot undo a confirmed exchange", async ({ game: page }) => {
  await activate(tile(page, 3, 6));
  await activate(tile(page, 3, 6));
  await activate(command(page, "Trade"));
  await activate(tile(page, 2, 6));
  await mode(page, "trade-own");
  await activate(page.getByRole("button", { name: /^Alder: Iron Sword/ }));
  await activate(page.getByRole("button", { name: /^Nia: Empty slot/ }));
  await mode(page, "trade-confirm");
  await back(page);
  await mode(page, "trade-other");
  await back(page);
  await expect(page.getByRole("button", { name: /^Alder: Iron Sword/ })).toBeEnabled();
  await activate(page.getByRole("button", { name: /^Alder: Iron Sword/ }));
  await activate(page.getByRole("button", { name: /^Nia: Empty slot/ }));
  await activate(command(page, "Confirm Trade"));
  // A completed exchange returns to the actor's real command menu. Back now
  // commits the action and enters Canto rather than restoring either inventory.
  await mode(page, "command");
  await expect(command(page, "Trade")).toBeDisabled();
  await activate(command(page, "Items"));
  await expect(page.getByRole("button", { name: /^Equip Iron Sword/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Use Vulnerary/ })).toHaveCount(1);
  await back(page);
  await back(page);
  await mode(page, "canto");
  await expect(page.locator("#panel")).toContainText("Movement remaining: 7");
  await activate(tile(page, 4, 6));
  await activate(command(page, "Wait"));
  await expect(tile(page, 4, 6)).toHaveAttribute("aria-label", /Alder.*done/);
  await activate(tile(page, 2, 6));
  await activate(tile(page, 2, 6));
  await activate(command(page, "Items"));
  await expect(page.getByRole("button", { name: /^Equip Iron Sword/ })).toBeDisabled();
});

test("empty Trade slots require a real counterpart in the ordinary interface", async ({ game: page }) => {
  await activate(tile(page, 3, 6));
  await activate(tile(page, 3, 6));
  await activate(command(page, "Trade"));
  await activate(tile(page, 2, 6));
  await activate(page.getByRole("button", { name: /^Alder: Empty slot/ }));
  await activate(page.getByRole("button", { name: /^Nia: Iron Bow/ }));
  await activate(command(page, "Confirm Trade"));
  await back(page);
  await mode(page, "canto");
  await activate(tile(page, 3, 6));
  await activate(command(page, "Wait"));

  await activate(tile(page, 1, 5));
  await activate(tile(page, 2, 5));
  await activate(command(page, "Trade"));
  await activate(tile(page, 2, 6));
  await expect(page.getByRole("button", { name: /^Rowan: Empty slot/ })).toBeDisabled();
  await expect(page.getByRole("button", { name: /^Rowan: Iron Sword/ })).toBeEnabled();
  await activate(page.getByRole("button", { name: /^Rowan: Iron Sword/ }));
  await expect(page.getByRole("button", { name: /^Nia: Empty slot/ })).toBeEnabled();
  await activate(page.getByRole("button", { name: /^Nia: Empty slot/ }));
  await mode(page, "trade-confirm");
  // Leaving every pending selection preserves Rowan's pre-move position and
  // item; no exchange occurs until the dedicated confirmation is activated.
  for (let step = 0; step < 6; step++) await back(page);
  await mode(page, "idle");
  await expect(tile(page, 1, 5)).toHaveAttribute("aria-label", /Rowan/);
});
