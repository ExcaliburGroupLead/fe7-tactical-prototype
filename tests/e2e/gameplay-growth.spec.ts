import { expect, type Locator, type Page } from "@playwright/test";
import { test as base } from "./localChrome";

const test = base.extend<{ lab: Page }>({
  lab: async ({ page }, use) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto("/mechanics-lab.html");
    await expect(page.getByRole("heading", { name: "Class & advancement lab", exact: true })).toBeVisible();
    await expect(page.getByText("Provisional test data", { exact: true })).toBeVisible();
    if (test.info().project.use.hasTouch) expect(await page.evaluate(() => navigator.maxTouchPoints)).toBeGreaterThan(0);
    await noOverflow(page);
    await use(page);
    expect(errors).toEqual([]);
    await expect(page.locator("#lab-error")).toBeEmpty();
    await expect(page.locator("#lab-growth-error")).toBeEmpty();
    await noOverflow(page);
  }
});

const activate = (locator: Locator) => test.info().project.use.hasTouch ? locator.tap() : locator.click();
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const noOverflow = (page: Page) => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

async function growthRows(page: Page) {
  const rows = page.locator("#lab-growth-table tbody tr[data-stat]");
  await expect(rows.first()).toBeVisible();
  const result: { stat: string; base: number; fixed: number; seeded: number }[] = [];
  for (const row of await rows.all()) {
    const values = (await row.locator("th, td").allTextContents()).slice(-3).map(value => Number(value.trim()));
    expect(values).toHaveLength(3);
    expect(values.every(Number.isSafeInteger)).toBe(true);
    result.push({ stat: (await row.getAttribute("data-stat"))!, base: values[0], fixed: values[1], seeded: values[2] });
  }
  return result;
}

const paths = [
  { unit: "pikeman", start: "Pikeman", advanced: "Veteran Pikeman" },
  { unit: "archer", start: "Archer", advanced: "Marksman" },
  { unit: "rider", start: "Rider", advanced: "Veteran Rider" },
  { unit: "medic", start: "Field Medic", advanced: "Veteran Medic" }
];

for (const path of paths) {
  test(`draft ${path.start} follows its defined promotion path using a fresh neutral unit`, async ({ lab: page }) => {
    const roster = page.locator("#lab-roster");
    await expect(roster.locator("article.roster-entry")).toHaveCount(6);
    for (const role of [{ start: "Foot Soldier", advanced: "Veteran Foot Soldier" }, { start: "Scout", advanced: "Ranger" }, ...paths]) {
      await expect(roster.getByRole("heading", { name: `${role.start} → ${role.advanced}`, exact: true })).toBeVisible();
    }
    await activate(button(page, "Award 25 XP"));
    await activate(button(page, `New ${path.unit} test unit`));
    await expect(page.locator("#lab-class")).toHaveText(path.start);
    await expect(page.locator("#lab-level")).toHaveText("1");
    await expect(page.locator("#lab-xp")).toHaveText("0");
    await expect(page.locator("#lab-role-plan")).not.toBeEmpty();
    for (const label of ["Proposed job:", "Proposed equipment:", "Strength:", "Tradeoff:"]) await expect(page.locator("#lab-role-plan")).toContainText(label);
    const rolePlan = await page.locator("#lab-role-plan").textContent() ?? "";
    const promotion = button(page, `Promote to ${path.advanced}`);
    await expect(page.locator("#lab-promotion-options button")).toHaveCount(1);
    await expect(promotion).toBeDisabled();
    for (let award = 1; award <= 4; award++) {
      await activate(button(page, "Award 100 XP"));
      await expect(page.locator("#lab-level")).toHaveText(String(award + 1));
      if (award < 4) await expect(promotion).toBeDisabled();
    }
    await expect(promotion).toBeEnabled();
    await activate(promotion);
    await expect(page.locator("#lab-class")).toHaveText(path.advanced);
    await expect(page.locator("#lab-level")).toHaveText("5");
    await expect(page.locator("#lab-xp")).toHaveText("400");
    await expect(promotion).toHaveCount(0);
    await expect(page.locator("#lab-log")).toContainText(path.advanced);
    await expect(page.locator("#lab-role-plan")).toHaveText(rolePlan);
  });
}

test("growth comparison replays a seed, excludes promotion bonuses and supports zero level-ups", async ({ lab: page }) => {
  await expect(page.getByLabel("Level-ups to simulate", { exact: true })).toHaveValue("9");
  await expect(page.getByLabel("Random seed", { exact: true })).toHaveValue("7");
  await activate(button(page, "Compare growth"));
  await expect(page.locator("#lab-growth-table").getByRole("columnheader")).toHaveText(["Attribute", "Base", "Fixed", "Seeded"]);
  const original = await growthRows(page);
  expect(original.some(row => row.fixed > row.base)).toBe(true);
  expect(original.some(row => ["mov", "movement", "mobility"].includes(row.stat.toLowerCase()))).toBe(false);
  await activate(button(page, "Compare growth"));
  expect(await growthRows(page)).toEqual(original);
  await page.getByLabel("Random seed", { exact: true }).fill("42");
  await activate(button(page, "Compare growth"));
  const otherSeed = await growthRows(page);
  expect(otherSeed.map(({ stat, base: value, fixed }) => ({ stat, base: value, fixed }))).toEqual(original.map(({ stat, base: value, fixed }) => ({ stat, base: value, fixed })));
  // These two seeds produce different trajectories for the displayed draft
  // Foot Soldier profile; this does not claim every pair of seeds must differ.
  expect(otherSeed.map(row => row.seeded)).not.toEqual(original.map(row => row.seeded));
  await page.getByLabel("Random seed", { exact: true }).fill("7");
  await activate(button(page, "Compare growth"));
  expect(await growthRows(page)).toEqual(original);

  for (let award = 0; award < 4; award++) await activate(button(page, "Award 100 XP"));
  await activate(button(page, "Promote to Veteran Foot Soldier"));
  await activate(button(page, "Compare growth"));
  expect(await growthRows(page)).toEqual(original);
  await expect(page.getByText(/promotion bonuses.*excluded|excludes promotion bonuses/i)).toBeVisible();
  await page.getByLabel("Level-ups to simulate", { exact: true }).fill("0");
  await activate(button(page, "Compare growth"));
  const zero = await growthRows(page);
  expect(zero.every(row => row.fixed === row.base && row.seeded === row.base)).toBe(true);
  await page.screenshot({ path: test.info().outputPath("growth-comparison.png"), fullPage: true });
});

test("invalid growth inputs retain the last valid preview and recover after correction", async ({ lab: page }) => {
  await activate(button(page, "Compare growth"));
  const original = await growthRows(page);
  const levels = page.getByLabel("Level-ups to simulate", { exact: true });
  const seed = page.getByLabel("Random seed", { exact: true });
  for (const invalid of ["21", "0.5", "-1", ""]) {
    await levels.fill(invalid);
    await activate(button(page, "Compare growth"));
    await expect(page.locator("#lab-growth-error")).not.toBeEmpty();
    expect(await growthRows(page)).toEqual(original);
    await expect(page.locator("#lab-xp")).toHaveText("0");
    await noOverflow(page);
  }
  await levels.fill("9");
  await seed.fill("4294967296");
  await activate(button(page, "Compare growth"));
  await expect(page.locator("#lab-growth-error")).not.toBeEmpty();
  expect(await growthRows(page)).toEqual(original);
  await seed.fill("7");
  await activate(button(page, "Compare growth"));
  await expect(page.locator("#lab-growth-error")).toBeEmpty();
  expect(await growthRows(page)).toEqual(original);
});
