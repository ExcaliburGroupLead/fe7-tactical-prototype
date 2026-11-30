import { expect, type Locator, type Page } from "@playwright/test";
import { test } from "./localChrome";
import { originalReleasePlans } from "./originalReleasePlans";
import type { OriginalPlannedOrder } from "../helpers/originalTrialPlanner";

const fixed = "got-original:save:v1", progression = "got-company-trials:progression:v2";
const activate = (locator: Locator) => test.info().project.use.hasTouch ? locator.tap() : locator.click();
const body = (page: Page) => page.locator("body");
const unit = (page: Page, id: string) => page.locator(`#pov-board .pov-tile:has([data-unit-id="${id}"])`);
const button = (page: Page, text: string) => page.getByRole("button", { name: text, exact: true });
const mode = (page: Page, value: string) => expect(body(page)).toHaveAttribute("data-pov-mode", value);
const idle = (page: Page) => expect(body(page)).toHaveAttribute("data-pov-playback", "idle");
const scene = (page: Page) => page.locator("#pov-combat");
const raw = (page: Page, key: string) => page.evaluate(k => localStorage.getItem(k), key);
const orders = originalReleasePlans[0].orders;

async function start(page: Page, edition = "fixed") {
  await page.goto("/got-game.html");
  if (edition === "fixed") {
    await activate(page.locator("#pov-start-campaign"));
  } else await activate(page.locator("#pov-start-progression"));
  await activate(button(page, "Start training encounter"));
  await expect(body(page)).toHaveAttribute("data-pov-screen", "battle");
}

async function choose(page: Page, order: OriginalPlannedOrder) {
  await expect(page.locator("#pov-phase")).toHaveText(/^Player Phase/);
  await activate(unit(page, order.unitId)); await mode(page, "move");
  await activate(page.locator(`#pov-board .pov-tile[data-x="${order.to.x}"][data-y="${order.to.y}"]`)); await mode(page, "command");
  if (order.action.type === "staff" || order.action.type === "attack") {
    if (order.action.type === "attack") await activate(page.locator("#original-attack"));
    await activate(page.locator(`#original-panel [data-item-id="${order.action.itemId}"]`));
    await activate(unit(page, order.action.targetId));
    if (order.action.type === "attack") await mode(page, "forecast");
  }
}

async function finishOrder(page: Page, order: OriginalPlannedOrder) {
  await choose(page, order);
  if (order.action.type === "attack") await activate(page.locator("#pov-confirm-attack"));
  if (order.action.type === "wait") await activate(button(page, "Wait"));
  await idle(page);
}

interface VisualSample {
  id: string; strike: string; stage: string; pose: string; otherPose: string; actor: string; hp: string;
  sprite: string; locked: boolean; contact: boolean; trail: boolean; arrow: boolean; amount: string;
  motion: string; reduced: boolean; left: number;
}
type Monitor = Window & { trialSamples?: VisualSample[]; stopTrialSamples?: () => void };
async function observe(page: Page) {
  await page.evaluate(() => {
    const w = window as Monitor, scene = document.querySelector<HTMLElement>("#pov-combat")!;
    const actor = document.querySelector<HTMLElement>("#pov-combat-actor")!, target = document.querySelector<HTMLElement>("#pov-combat-target")!;
    const amount = document.querySelector<HTMLElement>("#pov-combat-amount")!;
    const clip = (s: string) => document.querySelector<HTMLElement>(s)!;
    w.stopTrialSamples?.();
    const samples = w.trialSamples = [] as VisualSample[];
    const observer = new MutationObserver(() => {
      if (scene.dataset.busy !== "true" || scene.dataset.trialPixel !== "true") return;
      const data: VisualSample = {
        id: scene.dataset.clipId!, strike: scene.dataset.strikeRole!, stage: scene.dataset.stage!, pose: actor.dataset.pose!,
        otherPose: target.dataset.pose!, actor: clip("#pov-combat-actor-name").textContent!,
        hp: clip("#pov-combat-target-hp").textContent!, sprite: actor.querySelector(".combat-pixel-figure")?.innerHTML ?? "",
        left: actor.offsetLeft, motion: actor.style.transform, reduced: scene.dataset.reducedMotion === "true",
        locked: clip("#pov-view").inert, contact: !clip("#pov-combat-impact").hidden,
        trail: !clip(".combat-trial-trail").hidden, arrow: !clip("#pov-combat-projectile").hidden,
        amount: amount.hidden ? "" : amount.textContent!
      };
      const prev = samples.at(-1);
      if (!prev || [data.id, data.stage, data.pose, data.otherPose, data.arrow].join() !==
        [prev.id, prev.stage, prev.pose, prev.otherPose, prev.arrow].join()) samples.push(data);
    });
    observer.observe(scene, { subtree: true, attributes: true, childList: true });
    w.stopTrialSamples = () => observer.disconnect();
  });
}
const samples = (page: Page) => page.evaluate(() => (window as Monitor).trialSamples!);

test("fixed Company Trials shows a real pixel sword swing and missed counter in their resolved order", async ({ page }) => {
  await start(page);
  for (const order of orders.slice(0,2)) await finishOrder(page, order);
  const before = await raw(page, fixed);
  await activate(page.locator("#pov-reduced-motion"));
  await choose(page, orders[2]); expect(await raw(page, fixed)).toBe(before);
  await observe(page);
  await activate(page.locator("#pov-confirm-attack"));
  await expect(scene(page)).toHaveAttribute("data-trial-pixel", "true");
  const committed = await raw(page, fixed);
  await expect(page.locator("#pov-combat-actor")).toHaveAttribute("data-pose", /^(swing|extend)$/);
  await scene(page).screenshot({ path: test.info().outputPath("company-trials-real-swing.png") });
  await idle(page);
  expect(await raw(page, fixed)).toBe(committed);
  expect(committed).not.toBe(before);
  expect(JSON.parse(committed!).battle.log).toContain("Raider: miss to Mara.");
  const observed = await samples(page);
  const opening = observed.filter(s => s.strike === "initial");
  const reaction = observed.filter(s => s.strike === "counter");
  expect(opening[0].actor).toBe("Mara");
  expect(opening.find(s=>s.pose==="windup")?.sprite).not.toBe(opening.find(s=>s.pose==="swing")?.sprite);
  expect(opening.some(s=>s.pose==="swing" && s.trail && s.stage==="strike" && !s.contact && s.amount==="")).toBe(true);
  expect(opening.some(s=>s.stage==="impact" && s.contact && s.amount.startsWith("−") && s.hp!==opening[0].hp)).toBe(true);
  expect(opening.some(s=>s.pose==="recover" && s.stage==="recover")).toBe(true);
  expect(reaction[0].actor).toBe("Raider");
  expect(reaction[0].left).toBeGreaterThan(opening[0].left);
  expect(reaction.some(s=>s.stage==="impact" && s.otherPose==="dodge" && !s.contact && s.amount==="MISS")).toBe(true);
  expect(reaction.every(s=>s.hp===reaction[0].hp)).toBe(true);
  expect(observed.every(s=>s.locked && !s.arrow)).toBe(true);
  expect([...new Set(observed.map(s=>s.strike))]).toEqual(["initial","counter"]);
  expect(await raw(page, progression)).toBeNull();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("a legal Company Trials bow attack draws and releases only the arrows the resolver committed", async ({ page }) => {
  await start(page);
  for (const order of orders.slice(0,9)) await finishOrder(page, order);
  await activate(page.locator("#pov-reduced-motion"));
  const before: string[] = JSON.parse((await raw(page, fixed))!).battle.log;
  await choose(page, orders[9]); await observe(page);
  await activate(page.locator("#pov-confirm-attack")); await idle(page);
  const observed = await samples(page);
  expect(observed.some(s=>s.stage==="prepare" && s.pose==="windup" && !s.arrow)).toBe(true);
  expect(observed.some(s=>s.stage==="strike" && s.arrow && s.amount==="")).toBe(true);
  const after: string[] = JSON.parse((await raw(page, fixed))!).battle.log;
  const committedArrows = after.slice(before.length).filter(line => /^Nia: (?:miss|(?:critical, )?\d+ damage) to /.test(line));
  expect(committedArrows.length).toBeGreaterThan(0);
  expect(observed.every(s=>s.actor==="Nia" && s.motion==="none" && !s.trail && s.strike!=="counter")).toBe(true);
  expect(new Set(observed.filter(s=>s.arrow).map(s=>s.id)).size).toBe(committedArrows.length);
});

test("progression reduced motion, reload and skip keep the committed result and unlock", async ({ page }) => {
  await start(page,"progression");
  await choose(page, orders[2]); await observe(page);
  await activate(page.locator("#pov-confirm-attack")); await idle(page);
  expect((await samples(page)).every(s=>s.reduced && s.pose==="ready" && s.otherPose==="ready" && !s.arrow && !s.contact && !s.trail && s.motion==="none")).toBe(true);
  expect((await samples(page)).some(s=>s.stage==="impact" && s.amount!=="")).toBe(true);
  const committed = await raw(page, progression);
  await page.reload();
  await activate(page.locator("#pov-continue-progression")); await idle(page);
  expect(await raw(page, progression)).toBe(committed);
  await activate(page.locator("#pov-reduced-motion"));
  await choose(page, orders[3]);
  await activate(page.locator("#pov-confirm-attack"));
  await expect(scene(page)).toHaveAttribute("data-busy", "true");
  const second = await raw(page, progression);
  expect(second).not.toBe(committed);
  const skip = page.locator("#pov-combat-skip");
  if (test.info().project.use.hasTouch) await activate(skip); else { await expect(skip).toBeFocused(); await page.keyboard.press("Escape"); }
  await idle(page); expect(await raw(page, progression)).toBe(second);
  expect(await raw(page, fixed)).toBeNull();
  await expect(page.locator("#pov-animation-error")).toBeEmpty();
});

test("an immediate rendering failure after confirmation unlocks play without repeating the attack", async ({ page }) => {
  await start(page,"progression");
  await activate(page.locator("#pov-reduced-motion"));
  const before = await raw(page, progression);
  await choose(page, orders[2]);
  await page.evaluate(() => {
    // Synthetic view-only failure. Never intercept resolution, storage or RNG.
    document.querySelector("#pov-combat")!.scrollIntoView = () => { throw Error("fixture: animation can't be brought into view"); };
  });
  const confirm = page.locator("#pov-confirm-attack");
  const touch = test.info().project.use.hasTouch;
  if (touch) await activate(confirm);
  else { await confirm.focus(); await page.keyboard.press("Enter"); }
  await idle(page); await mode(page,"idle");
  await expect(page.locator("#pov-animation-error")).toContainText("committed game state is preserved");
  expect(await page.locator("#pov-view").evaluate(node => (node as HTMLElement).inert)).toBe(false);
  if (!touch) await expect(page.locator("#pov-board .pov-tile[tabindex='0']")).toBeFocused();
  const result = (await raw(page, progression))!;
  expect(result).not.toBe(before);
  expect(JSON.parse(result).battle.battle.progression.operationSequence).toBe(1);
  await page.reload(); await activate(page.locator("#pov-continue-progression"));
  expect(await raw(page, progression)).toBe(result);
  await idle(page); await mode(page,"idle");
});

for (const edition of ["fixed", "progression"]) {
  for (const completion of ["natural", "escape"]) {
    test(`keyboard returns to ${edition} board after ${completion} playback`, async ({ page }) => {
      test.skip(Boolean(test.info().project.use.hasTouch), "Keyboard handoff; touch playback is covered separately.");
      await start(page, edition);
      if (edition === "fixed") for (const order of orders.slice(0, 2)) await finishOrder(page, order);
      const key = edition === "fixed" ? fixed : progression;
      const before = await raw(page, key);
      await choose(page, orders[2]);
      await page.locator("#pov-confirm-attack").focus();
      await page.keyboard.press("Enter");
      const skip = page.locator("#pov-combat-skip");
      await expect(skip).toBeFocused();
      const committed = await raw(page, key);
      expect(committed).not.toBe(before);
      if (completion === "escape") await page.keyboard.press("Escape");
      await idle(page); await mode(page, "idle");
      expect(await raw(page, key)).toBe(committed);
      await expect(page.locator("#pov-board .pov-tile[tabindex='0']")).toBeFocused({ timeout: 1500 });
      const cursorBefore = await page.locator(":focus").getAttribute("data-x");
      await page.keyboard.press("ArrowRight");
      await expect(page.locator("#pov-board .pov-tile[tabindex='0']")).toBeFocused();
      expect(Number(await page.locator(":focus").getAttribute("data-x"))).toBe(Number(cursorBefore) + 1);
      expect(await raw(page, key)).toBe(committed);
    });
  }
}

test("playback completion preserves a toolbar control the player focused", async ({ page }) => {
  test.skip(Boolean(test.info().project.use.hasTouch), "Keyboard handoff.");
  await start(page, "progression");
  await activate(page.locator("#pov-reduced-motion"));
  await choose(page, orders[2]);
  await page.locator("#pov-confirm-attack").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#pov-combat-skip")).toBeFocused();
  const committed = await raw(page, progression);
  await page.keyboard.press("Shift+Tab");
  await expect(page.locator("#pov-reduced-motion")).toBeFocused();
  await idle(page);
  await expect(page.locator("#pov-reduced-motion")).toBeFocused();
  expect(await raw(page, progression)).toBe(committed);
});

test("keyboard can continue from the result of a finishing pixel strike", async ({ page }) => {
  test.skip(Boolean(test.info().project.use.hasTouch), "Keyboard handoff.");
  await start(page);
  for (const order of orders.slice(0, -1)) await finishOrder(page, order);
  const before = await raw(page, fixed);
  await choose(page, orders.at(-1)!);
  await page.locator("#pov-confirm-attack").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#pov-combat-skip")).toBeFocused();
  const committed = await raw(page, fixed);
  expect(committed).not.toBe(before);
  await idle(page);
  await expect(body(page)).toHaveAttribute("data-pov-screen", "results");
  await expect(page.getByRole("heading", { name: "Victory", exact: true })).toBeFocused();
  expect(await raw(page, fixed)).toBe(committed);
  await page.keyboard.press("Tab");
  await expect(page.locator("#pov-next-encounter")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(body(page)).toHaveAttribute("data-pov-screen", "briefing");
});
