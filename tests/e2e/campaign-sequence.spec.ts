import { expect, type Locator, type Page } from "@playwright/test";
import { test } from "./localChrome";

type Point = readonly [number, number];
type Member = "guard" | "bow" | "medic";
type CompanySnapshot = Record<Member, { xp: string; level: string; className: string }>;
type Order =
  | { kind: "attack"; from: Point; to: Point; target: Point }
  | { kind: "care"; from: Point; to: Point; target: Point }
  | { kind: "wait"; from: Point; to: Point }
  | { kind: "objective"; from: Point; to: Point };
type PlannedInput = { id: Member; to: Point; kind: Order["kind"]; target?: Member | "foe-scout" | "foe-bow" | "foe-leader" };

const activate = (locator: Locator) => test.info().project.use.hasTouch ? locator.tap() : locator.click();
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const tile = (page: Page, [x, y]: Point) => page.locator(`.pov-tile[data-x="${x}"][data-y="${y}"]`);
const member = (page: Page, id: Member) => page.locator(`#pov-party article[data-unit-id="${id}"]`);
const stat = (page: Page, id: Member, key: string) => member(page, id).locator(`dd[data-stat="${key}"]`);
const idle = (page: Page) => expect(page.locator("body")).toHaveAttribute("data-pov-playback", "idle", { timeout: 12000 });
const screen = (page: Page, value: string) => expect(page.locator("body")).toHaveAttribute("data-pov-screen", value);

async function company(page: Page): Promise<CompanySnapshot> {
  const result = {} as CompanySnapshot;
  for (const id of ["guard", "bow", "medic"] as const) {
    result[id] = {
      xp: await stat(page, id, "xp").innerText(),
      level: await stat(page, id, "level").innerText(),
      className: await member(page, id).locator("p").first().innerText()
    };
  }
  return result;
}

async function turn(page: Page, number: number) {
  await screen(page, "battle");
  await expect(page.locator("#pov-phase")).toHaveText(new RegExp(`^Player Phase · Turn ${number}/`), { timeout: 15000 });
  await idle(page);
}

async function order(page: Page, command: Order) {
  await idle(page);
  await activate(tile(page, command.from));
  await expect(page.locator("body")).toHaveAttribute("data-pov-mode", "move");
  await activate(tile(page, command.to));
  await expect(page.locator("body")).toHaveAttribute("data-pov-mode", "command");
  if (command.kind === "attack" || command.kind === "care") {
    await activate(button(page, command.kind === "attack" ? "Attack" : "Provide care"));
    await activate(tile(page, command.target));
    await expect(page.locator("body")).toHaveAttribute("data-pov-mode", command.kind === "attack" ? "attack-confirm" : "heal-confirm");
    await activate(button(page, command.kind === "attack" ? "Confirm attack" : "Confirm care"));
  } else if (command.kind === "objective") {
    await activate(button(page, "Secure beacon"));
    await activate(button(page, "Confirm objective"));
  } else await activate(button(page, "Wait"));
  await idle(page);
}

async function finishSignalDrill(page: Page) {
  await turn(page, 1);
  await order(page, { kind: "care", from: [1, 5], to: [1, 5], target: [1, 4] });
  await order(page, { kind: "attack", from: [1, 4], to: [4, 4], target: [5, 4] });
  await order(page, { kind: "attack", from: [0, 5], to: [3, 5], target: [5, 4] });
  await turn(page, 2);
  await order(page, { kind: "attack", from: [3, 5], to: [3, 5], target: [5, 5] });
  await order(page, { kind: "attack", from: [4, 4], to: [5, 4], target: [5, 5] });
  await order(page, { kind: "care", from: [1, 5], to: [3, 4], target: [3, 5] });
  await turn(page, 3);
  await order(page, { kind: "attack", from: [5, 4], to: [6, 2], target: [6, 1] });
  await order(page, { kind: "attack", from: [3, 5], to: [4, 2], target: [6, 1] });
  await order(page, { kind: "wait", from: [3, 4], to: [5, 2] });
  await turn(page, 4);
  await order(page, { kind: "attack", from: [6, 2], to: [6, 2], target: [6, 1] });
  await order(page, { kind: "attack", from: [4, 2], to: [4, 2], target: [6, 1] });
  await order(page, { kind: "objective", from: [5, 2], to: [5, 1] });
  await screen(page, "results");
  await expect(page.locator("#pov-result").getByRole("heading", { name: "Victory", exact: true })).toBeVisible();
}

async function playPlan(page: Page, plan: PlannedInput[], enemyNames: Record<string, string>) {
  const names: Record<string, string> = { guard: "Shieldbearer", bow: "Bowhand", medic: "Field Medic", ...enemyNames };
  const position = async (id: string): Promise<Point> => {
    const cell = page.locator("#pov-board .pov-tile");
    const located = cell.and(page.getByRole("button", { name: new RegExp(`, ${names[id]}, \\d+/\\d+ HP`) }));
    await expect(located).toHaveCount(1);
    return [Number(await located.getAttribute("data-x")), Number(await located.getAttribute("data-y"))];
  };
  for (const input of plan) {
    await expect(page.locator("#pov-phase")).toHaveText(/^Player Phase/, { timeout: 15000 });
    await idle(page);
    const from = await position(input.id);
    if (input.kind === "attack" || input.kind === "care") {
      if (!input.target) throw new Error("The authored combat/care order needs a target");
      await order(page, { kind: input.kind, from, to: input.to, target: await position(input.target) });
    } else await order(page, { kind: input.kind, from, to: input.to });
  }
  await screen(page, "results");
  await expect(page.locator("#pov-result").getByRole("heading", { name: "Victory", exact: true })).toBeVisible();
}

// Legal deterministic plans use the same party earned through the first real
// battle above. Browser state is never injected; every order goes through the
// map, command menu, forecast and confirmation.
const ridgePlan: PlannedInput[] = [
  // Turn 1.
  { id: "guard", to: [2, 6], kind: "wait" },
  { id: "bow", to: [2, 4], kind: "attack", target: "foe-scout" },
  { id: "medic", to: [1, 6], kind: "wait" },
  // Turn 2.
  { id: "guard", to: [4, 5], kind: "attack", target: "foe-bow" },
  { id: "bow", to: [2, 3], kind: "attack", target: "foe-bow" },
  { id: "medic", to: [1, 3], kind: "care", target: "bow" },
  // Turn 3.
  { id: "guard", to: [2, 5], kind: "attack", target: "foe-scout" },
  { id: "bow", to: [2, 2], kind: "attack", target: "foe-scout" },
  { id: "medic", to: [2, 3], kind: "care", target: "bow" },
  // Turn 4.
  { id: "guard", to: [4, 3], kind: "wait" },
  { id: "bow", to: [4, 0], kind: "attack", target: "foe-leader" },
  { id: "medic", to: [3, 5], kind: "wait" },
  // Turn 5.
  { id: "guard", to: [5, 1], kind: "attack", target: "foe-leader" },
  { id: "bow", to: [5, 0], kind: "attack", target: "foe-leader" },
  { id: "medic", to: [4, 2], kind: "wait" },
  // Turn 6.
  { id: "guard", to: [5, 1], kind: "attack", target: "foe-leader" },
  { id: "bow", to: [5, 0], kind: "attack", target: "foe-leader" },
  { id: "medic", to: [6, 1], kind: "objective" },
];
const roadPlan: PlannedInput[] = [
  // Turn 1.
  { id: "guard", to: [4, 4], kind: "attack", target: "foe-scout" },
  { id: "bow", to: [2, 4], kind: "attack", target: "foe-scout" },
  { id: "medic", to: [3, 4], kind: "wait" },
  // Turn 2.
  { id: "guard", to: [4, 4], kind: "attack", target: "foe-scout" },
  { id: "bow", to: [2, 3], kind: "attack", target: "foe-bow" },
  { id: "medic", to: [5, 4], kind: "attack", target: "foe-bow" },
  // Turn 3.
  { id: "guard", to: [5, 3], kind: "attack", target: "foe-bow" },
  { id: "bow", to: [3, 0], kind: "wait" },
  { id: "medic", to: [5, 4], kind: "care", target: "guard" },
  // Turn 4.
  { id: "guard", to: [6, 0], kind: "attack", target: "foe-leader" },
  { id: "bow", to: [5, 0], kind: "attack", target: "foe-leader" },
  { id: "medic", to: [6, 1], kind: "wait" },
  // Turn 5.
  { id: "guard", to: [6, 0], kind: "attack", target: "foe-leader" },
  { id: "bow", to: [5, 0], kind: "attack", target: "foe-leader" },
  { id: "medic", to: [6, 1], kind: "care", target: "guard" },
  // Turn 6.
  { id: "guard", to: [6, 0], kind: "attack", target: "foe-leader" },
  { id: "bow", to: [7, 0], kind: "objective" },
];
const ridgeNames = { "foe-scout": "Ridge Raider", "foe-bow": "Ridge Bow", "foe-leader": "Patrol Captain" };
const roadNames = { "foe-scout": "Road Guard", "foe-bow": "Road Bow", "foe-leader": "Beacon Captain" };

test("three connected encounters preserve earned progression through save, interruption and checkpoint replay", async ({ page }) => {
  test.setTimeout(480000);
  const errors: string[] = [];
  const externalRequests: string[] = [];
  const assetFailures: string[] = [];
  const origin = new URL(test.info().project.use.baseURL ?? "http://127.0.0.1:5173").origin;
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => { if (/^https?:/.test(request.url()) && new URL(request.url()).origin !== origin) externalRequests.push(request.url()); });
  page.on("response", response => { if (response.status() >= 400 && /\.(png|js|css)(\?|$)/i.test(response.url())) assetFailures.push(`${response.status()} ${response.url()}`); });
  await page.goto("/got-pov.html");
  await activate(button(page, "Open mechanics encounter"));
  await expect(page.locator("#pov-campaign-progress")).toHaveAttribute("data-stage", "1");
  await activate(button(page, "Start training encounter"));
  if (test.info().project.use.hasTouch) expect(await page.evaluate(() => navigator.maxTouchPoints)).toBeGreaterThan(0);
  await finishSignalDrill(page);
  for (const name of ["Promote Shieldbearer to Veteran Foot Soldier", "Promote Bowhand to Marksman", "Promote Field Medic to Veteran Medic"]) {
    await activate(button(page, name));
  }
  const firstVictory = await company(page);
  await activate(button(page, "Save game"));
  await page.reload();
  await screen(page, "results");
  expect(await company(page)).toEqual(firstVictory);

  // Later-stage briefing reload must resume this stage rather than reopen the
  // tutorial or reset career XP. Repeated Load cannot reapply mission rewards.
  await activate(button(page, "Continue to Ridge Patrol"));
  await screen(page, "briefing");
  await expect(page.locator("#pov-campaign-progress")).toHaveAttribute("data-stage", "2");
  expect(await company(page)).toEqual(firstVictory);
  await page.reload();
  await screen(page, "briefing");
  await expect(page.locator("#pov-campaign-progress")).toHaveAttribute("data-stage", "2");
  for (let load = 0; load < 2; load++) {
    await activate(button(page, "Load saved game"));
    expect(await company(page)).toEqual(firstVictory);
  }

  await activate(button(page, "Start training encounter"));
  await turn(page, 1);
  // A saved stage-two command preview must reload at the committed starting
  // position, while preserving the previous encounter's earned promotion/XP.
  await activate(tile(page, [1, 4]));
  await activate(tile(page, [1, 3]));
  await activate(button(page, "Save game"));
  await page.reload();
  await turn(page, 1);
  expect(await company(page)).toEqual(firstVictory);
  await expect(tile(page, [1, 4])).toHaveAttribute("aria-label", /Shieldbearer/);
  await expect(tile(page, [1, 3])).not.toHaveAttribute("aria-label", /Shieldbearer/);
  await playPlan(page, ridgePlan, ridgeNames);
  const secondVictory = await company(page);
  for (const id of ["guard", "bow", "medic"] as const) expect(Number(secondVictory[id].xp)).toBeGreaterThan(Number(firstVictory[id].xp));

  // Replay drops this stage's earnings only; it must never roll back the first
  // victory or promotions. The same repeated legal play earns the same total.
  await activate(button(page, "Replay from checkpoint"));
  await activate(page.locator("#pov-dialog").getByRole("button", { name: "Cancel", exact: true }));
  expect(await company(page)).toEqual(secondVictory);
  await activate(button(page, "Replay from checkpoint"));
  await activate(page.locator("#pov-dialog").getByRole("button", { name: "Confirm", exact: true }));
  await turn(page, 1);
  expect(await company(page)).toEqual(firstVictory);
  await activate(button(page, "Save game"));
  await page.reload();
  await turn(page, 1);
  await playPlan(page, ridgePlan, ridgeNames);
  expect(await company(page)).toEqual(secondVictory);

  await activate(button(page, "Continue to Beacon Road"));
  await screen(page, "briefing");
  await expect(page.locator("#pov-campaign-progress")).toHaveAttribute("data-stage", "3");
  expect(await company(page)).toEqual(secondVictory);
  await page.reload();
  await screen(page, "briefing");
  await expect(page.locator("#pov-campaign-progress")).toHaveAttribute("data-stage", "3");
  await activate(button(page, "Start training encounter"));
  await turn(page, 1);
  await playPlan(page, roadPlan, roadNames);
  await expect(page.locator("#pov-campaign-complete")).toBeVisible();
  await expect(page.locator("#pov-next-encounter")).toHaveCount(0);
  const finalVictory = await company(page);
  for (const id of ["guard", "bow", "medic"] as const) expect(Number(finalVictory[id].xp)).toBeGreaterThan(Number(secondVictory[id].xp));
  await activate(button(page, "Save game"));
  await page.reload();
  await screen(page, "results");
  for (let load = 0; load < 2; load++) {
    await activate(button(page, "Load saved game"));
    expect(await company(page)).toEqual(finalVictory);
    await expect(page.locator("#pov-campaign-complete")).toBeVisible();
  }
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: test.info().outputPath("three-encounter-completion.png"), fullPage: true });
  await expect(page.locator("#pov-error")).toBeEmpty();
  await expect(page.locator("#pov-save-error")).toBeEmpty();
  expect(errors).toEqual([]);
  expect(externalRequests).toEqual([]);
  expect(assetFailures).toEqual([]);
});
