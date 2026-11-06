import { expect, type Locator, type Page } from "@playwright/test";
import { test as base } from "./localChrome";

const SAVE_KEY = "got-pov:save:v1";
type Point = readonly [number, number];
type Saved = { battle: { turn: number; phase: string; units: { id: string; hp: number; acted: boolean; healingCharges: number }[] }; rewards: { pendingXp: Record<string, number> } };
type Frame = { hp: string; actorX: number; actorTransform: string; weaponTransform: string | null; targetAction: string | undefined; projectileHidden: boolean; projectileTransform: string; careHidden: boolean; clipId: string | undefined; mapLocked: boolean; endLocked: boolean; inViewport: boolean };
type CompletedFrame = { hp: string; defeated: string | undefined; targetAction: string | undefined; clipId: string | undefined; fallAngle: number };

const test = base.extend<{ game: Page }>({
  game: async ({ page }, use) => {
    const errors: string[] = [];
    const externalRequests: string[] = [];
    const assetFailures: string[] = [];
    const origin = new URL(test.info().project.use.baseURL ?? "http://127.0.0.1:5173").origin;
    page.on("pageerror", error => errors.push(error.message));
    page.on("request", request => { if (/^https?:/.test(request.url()) && new URL(request.url()).origin !== origin) externalRequests.push(request.url()); });
    page.on("response", response => { if (response.status() >= 400 && /\.(png|js|css)(\?|$)/i.test(response.url())) assetFailures.push(`${response.status()} ${response.url()}`); });
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      return !["http:", "https:"].includes(url.protocol) || url.origin === origin ? route.continue() : route.abort();
    });
    await page.goto("/got-pov.html");
    await activate(page.getByRole("button", { name: "Open mechanics encounter", exact: true }));
    await activate(page.getByRole("button", { name: "Start training encounter", exact: true }));
    await expect(page.locator("body")).toHaveAttribute("data-pov-screen", "battle");
    if (test.info().project.use.hasTouch) expect(await page.evaluate(() => navigator.maxTouchPoints)).toBeGreaterThan(0);
    await idle(page);
    await use(page);
    expect(errors).toEqual([]);
    expect(externalRequests).toEqual([]);
    expect(assetFailures).toEqual([]);
    await expect(page.locator("#pov-error")).toBeEmpty();
    await expect(page.locator("#pov-save-error")).toBeEmpty();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test.use({ reducedMotion: "no-preference" });
const activate = (locator: Locator) => test.info().project.use.hasTouch ? locator.tap() : locator.click();
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const tile = (page: Page, [x, y]: Point) => page.locator(`.pov-tile[data-x="${x}"][data-y="${y}"]`);
const scene = (page: Page) => page.locator("#pov-combat");
const rawSave = (page: Page) => page.evaluate(key => localStorage.getItem(key), SAVE_KEY);
const saved = async (page: Page): Promise<Saved> => JSON.parse((await rawSave(page))!);
const hp = (state: Saved, id: string) => state.battle.units.find(unit => unit.id === id)!.hp;
const idle = (page: Page) => expect(page.locator("body")).toHaveAttribute("data-pov-playback", "idle", { timeout: 12000 });
const playing = (page: Page) => expect(page.locator("body")).toHaveAttribute("data-pov-playback", "playing");

async function destination(page: Page, from: Point, to: Point) {
  await idle(page);
  await activate(tile(page, from));
  await expect(page.locator("body")).toHaveAttribute("data-pov-mode", "move");
  await activate(tile(page, to));
  await expect(page.locator("body")).toHaveAttribute("data-pov-mode", "command");
}

async function attackForecast(page: Page, from: Point, to: Point, target: Point) {
  await destination(page, from, to);
  await activate(button(page, "Attack"));
  await activate(tile(page, target));
  await expect(page.locator("body")).toHaveAttribute("data-pov-mode", "attack-confirm");
}

async function careForecast(page: Page, from: Point, to: Point, target: Point) {
  await destination(page, from, to);
  await activate(button(page, "Provide care"));
  await activate(tile(page, target));
  await expect(page.locator("body")).toHaveAttribute("data-pov-mode", "heal-confirm");
}

async function endPhase(page: Page) {
  await idle(page);
  await activate(button(page, "End player phase"));
  await expect(page.locator("#pov-dialog")).toBeVisible();
  await activate(page.locator("#pov-dialog").getByRole("button", { name: "Confirm", exact: true }));
}

async function turn(page: Page, number: number) {
  await expect(page.locator("#pov-phase")).toHaveText(`Player Phase · Turn ${number}/20`, { timeout: 15000 });
  await idle(page);
}

/** Observe only real rendered frames while normal input starts the command. */
async function frameAt(page: Page, actor: string, stage: string): Promise<Frame> {
  const handle = await page.waitForFunction(({ actorName, expectedStage }) => {
    const region = document.querySelector<HTMLElement>("#pov-combat");
    if (region?.dataset.busy !== "true" || region.dataset.stage !== expectedStage ||
        document.querySelector("#pov-combat-actor-name")?.textContent !== actorName) return false;
    const figure = document.querySelector<HTMLElement>("#pov-combat-actor")!;
    const projectile = document.querySelector<HTMLElement>("#pov-combat-projectile")!;
    const rect = region.getBoundingClientRect();
    return {
      hp: document.querySelector("#pov-combat-target-hp")!.textContent!.replace(/\s+HP$/, ""),
      actorX: figure.getBoundingClientRect().x,
      actorTransform: getComputedStyle(figure).transform,
      weaponTransform: figure.querySelector('[data-part="weapon-arm"]')?.getAttribute("transform") ?? null,
      targetAction: document.querySelector<HTMLElement>("#pov-combat-target")!.dataset.action,
      projectileHidden: projectile.hidden,
      projectileTransform: getComputedStyle(projectile).transform,
      careHidden: document.querySelector<HTMLElement>("#pov-combat-care")!.hidden,
      clipId: region.dataset.clipId,
      mapLocked: !!document.querySelector<HTMLButtonElement>('.pov-tile[data-x="1"][data-y="4"]')?.disabled,
      endLocked: !!document.querySelector<HTMLButtonElement>("#pov-end-phase")?.disabled,
      inViewport: rect.bottom > 0 && rect.top < innerHeight
    };
  }, { actorName: actor, expectedStage: stage }, { timeout: 6000, polling: "raf" });
  const result = await handle.jsonValue() as Frame;
  await handle.dispose();
  return result;
}

/** Capture completion before the next automatic enemy queue can replace it. */
function completedFrameFor(page: Page, actorName: string): Promise<CompletedFrame> {
  return page.evaluate(expectedActor => new Promise<CompletedFrame>((resolve, reject) => {
    const region = document.querySelector<HTMLElement>("#pov-combat")!;
    const observer = new MutationObserver(capture);
    const timeout = window.setTimeout(() => {
      observer.disconnect();
      reject(new Error(`No completed combat frame was observed for ${expectedActor}`));
    }, 6000);
    function capture() {
      if (region.hidden || region.dataset.busy !== "false" || region.dataset.stage !== "complete" ||
          document.querySelector("#pov-combat-actor-name")?.textContent !== expectedActor) return;
      const target = document.querySelector<HTMLElement>("#pov-combat-target")!;
      const matrix = new DOMMatrixReadOnly(getComputedStyle(target).transform);
      const frame: CompletedFrame = {
        hp: document.querySelector("#pov-combat-target-hp")!.textContent!.replace(/\s+HP$/, ""),
        defeated: region.dataset.defeated,
        targetAction: target.dataset.action,
        clipId: region.dataset.clipId,
        fallAngle: Math.abs(Math.atan2(matrix.b, matrix.a) * 180 / Math.PI)
      };
      observer.disconnect(); window.clearTimeout(timeout); resolve(frame);
    }
    observer.observe(region, { attributes: true, childList: true, characterData: true, subtree: true });
    capture();
  }), actorName);
}

test("normal playback visibly animates care, melee, a projectile and defeat with impact-synchronized HP", async ({ game: page }) => {
  test.setTimeout(90000);
  await expect(page.locator("#pov-reduced-motion")).not.toBeChecked();
  await careForecast(page, [1, 5], [1, 5], [1, 4]);
  const carePrepare = frameAt(page, "Field Medic", "prepare");
  const careImpact = frameAt(page, "Field Medic", "impact");
  await activate(button(page, "Confirm care"));
  const careStart = await carePrepare;
  expect(careStart.hp).toBe("20/24");
  expect(careStart.mapLocked).toBe(true);
  expect(careStart.endLocked).toBe(true);
  expect(careStart.inViewport).toBe(true);
  await expect(scene(page)).toBeInViewport();
  const committedCare = await saved(page);
  expect(hp(committedCare, "guard")).toBe(24);
  expect(committedCare.rewards.pendingXp.medic).toBe(15);
  expect(committedCare.battle.units.find(unit => unit.id === "medic")!.healingCharges).toBe(2);
  const careHit = await careImpact;
  expect(careHit.hp).toBe("24/24");
  expect(careHit.careHidden).toBe(false);
  await idle(page);
  await expect(scene(page)).toHaveAttribute("data-kind", "heal");

  await attackForecast(page, [1, 4], [4, 4], [5, 4]);
  const meleePrepare = frameAt(page, "Shieldbearer", "prepare");
  const meleeStrike = frameAt(page, "Shieldbearer", "strike");
  const meleeImpact = frameAt(page, "Shieldbearer", "impact");
  await activate(button(page, "Confirm attack"));
  const [readyFrame, strikeFrame, impactFrame] = await Promise.all([meleePrepare, meleeStrike, meleeImpact]);
  expect(readyFrame.hp).toBe("14/14");
  expect(strikeFrame.hp).toBe("14/14");
  expect(strikeFrame.actorX).toBeGreaterThan(readyFrame.actorX + 1);
  expect(strikeFrame.weaponTransform).not.toBe(readyFrame.weaponTransform);
  expect(impactFrame.hp).toBe("7/14");
  expect(impactFrame.targetAction).toBe("hurt");
  await idle(page);
  await expect(scene(page)).toHaveAttribute("data-ranged", "false");
  expect((await saved(page)).rewards.pendingXp.guard).toBe(10);
  await scene(page).screenshot({ path: test.info().outputPath("melee-result.png") });

  await attackForecast(page, [0, 5], [3, 5], [5, 4]);
  const rangedStrike = frameAt(page, "Bowhand", "strike");
  const rangedImpact = frameAt(page, "Bowhand", "impact");
  const rangedComplete = completedFrameFor(page, "Bowhand");
  await activate(button(page, "Confirm attack"));
  const arrow = await rangedStrike;
  expect(arrow.hp).toBe("7/14");
  expect(arrow.projectileHidden).toBe(false);
  expect(arrow.projectileTransform).not.toBe("none");
  const defeated = await rangedImpact;
  expect(defeated.hp).toBe("0/14");
  expect(defeated.targetAction).toBe("defeat");
  const completed = await rangedComplete;
  expect(completed.clipId).toBe(defeated.clipId);
  expect(completed.hp).toBe("0/14");
  expect(completed.defeated).toBe("true");
  expect(completed.targetAction).toBe("defeat");
  expect(completed.fallAngle).toBeGreaterThan(60);
  await turn(page, 2);
  expect(hp(await saved(page), "bow")).toBe(11);
  expect((await saved(page)).rewards.pendingXp).toEqual({ guard: 10, bow: 30, medic: 15 });
});

test("enemy queues use sequential resolved HP and Skip preserves the already committed result", async ({ game: page }) => {
  test.setTimeout(90000);
  await endPhase(page);
  await turn(page, 2);
  const firstEnemy = frameAt(page, "Training Bow", "prepare");
  await endPhase(page);
  expect((await firstEnemy).hp).toBe("19/19");
  await playing(page);
  const committed = await rawSave(page);
  const state = await saved(page);
  expect(state.battle).toMatchObject({ turn: 3, phase: "player" });
  expect(hp(state, "bow")).toBe(11);
  expect(hp(state, "medic")).toBe(12);
  await expect(tile(page, [1, 4])).toBeDisabled();
  await activate(page.locator("#pov-combat-skip"));
  await idle(page);
  expect(await rawSave(page)).toBe(committed);
  await expect(page.locator("#pov-combat-target-name")).toHaveText("Field Medic");
  await expect(page.locator("#pov-combat-target-hp")).toHaveText("12/19 HP");
  await expect(page.locator("#pov-combat-sequence")).toHaveText("Action 2 of 2");
  await turn(page, 3);

  const bowPrepare = frameAt(page, "Training Bow", "prepare");
  const bowImpact = frameAt(page, "Training Bow", "impact");
  const raiderPrepare = frameAt(page, "Training Raider", "prepare");
  const raiderImpact = frameAt(page, "Training Raider", "impact");
  await endPhase(page);
  const [first, firstHit, second, secondHit] = await Promise.all([bowPrepare, bowImpact, raiderPrepare, raiderImpact]);
  expect(first.hp).toBe("11/19");
  expect(firstHit.hp).toBe("3/19");
  expect(second.hp).toBe("3/19");
  expect(secondHit.hp).toBe("0/19");
  expect(second.clipId).not.toBe(first.clipId);
  expect(secondHit.targetAction).toBe("defeat");
  await turn(page, 4);
  const final = await saved(page);
  expect(hp(final, "bow")).toBe(0);
  expect(final.rewards.pendingXp).toEqual({ guard: 0, bow: 0, medic: 0 });
});

test("reload, story view, Load and New campaign cancel visuals without repeating damage, rewards or an old enemy phase", async ({ game: page }) => {
  test.setTimeout(90000);
  await attackForecast(page, [1, 4], [4, 4], [5, 4]);
  await activate(button(page, "Confirm attack"));
  await playing(page);
  const committedAttack = await rawSave(page);
  expect(hp(await saved(page), "foe-scout")).toBe(7);
  await page.reload();
  await idle(page);
  expect(await rawSave(page)).toBe(committedAttack);
  await expect(scene(page)).not.toBeVisible();
  await expect(tile(page, [4, 4])).toHaveAttribute("aria-label", /Shieldbearer.*acted/);
  expect((await saved(page)).rewards.pendingXp.guard).toBe(10);

  await attackForecast(page, [0, 5], [3, 5], [5, 4]);
  await activate(button(page, "Confirm attack"));
  await playing(page);
  const committedKill = await rawSave(page);
  await activate(button(page, "View prologue"));
  await expect(page.locator("body")).toHaveAttribute("data-pov-screen", "prologue");
  await idle(page);
  const story = page.frameLocator("#pov-prologue-frame");
  await expect(story.locator("#asset-state")).toHaveText("The patrol is ready.", { timeout: 20000 });
  expect(await rawSave(page)).toBe(committedKill);
  await activate(button(page, "Return to encounter"));
  await idle(page);
  expect(await rawSave(page)).toBe(committedKill);
  expect(hp(await saved(page), "foe-scout")).toBe(0);
  expect((await saved(page)).rewards.pendingXp).toEqual({ guard: 10, bow: 30, medic: 0 });
  await expect(scene(page)).not.toBeVisible();

  const enemy = frameAt(page, "Training Bow", "prepare");
  await endPhase(page);
  await enemy;
  await playing(page);
  const committedEnemy = await rawSave(page);
  await activate(button(page, "Load saved game"));
  await turn(page, 2);
  expect(await rawSave(page)).toBe(committedEnemy);
  expect(hp(await saved(page), "bow")).toBe(11);
  await expect(scene(page)).not.toBeVisible();

  const nextEnemy = frameAt(page, "Training Bow", "prepare");
  await endPhase(page);
  await nextEnemy;
  await playing(page);
  await activate(button(page, "New campaign"));
  await activate(page.locator("#pov-dialog").getByRole("button", { name: "Confirm", exact: true }));
  await expect(page.locator("body")).toHaveAttribute("data-pov-screen", "prologue");
  await idle(page);
  const fresh = await rawSave(page);
  expect((await saved(page)).battle).toMatchObject({ turn: 1, phase: "player" });
  expect((await saved(page)).rewards.pendingXp).toEqual({ guard: 0, bow: 0, medic: 0 });
  await expect(story.locator("#asset-state")).toHaveText("The patrol is ready.", { timeout: 20000 });
  await activate(story.locator("#begin"));
  for (let passage = 0; passage < 4; passage++) {
    await expect(story.locator("#advance")).toBeEnabled({ timeout: 10000 });
    await activate(story.locator("#advance"));
  }
  expect(await rawSave(page)).toBe(fresh);
  await expect(scene(page)).not.toBeVisible();
});

test("the live reduced-motion preference skips safely, persists and gives motion-free care feedback", async ({ game: page }) => {
  test.setTimeout(60000);
  await attackForecast(page, [1, 4], [4, 4], [5, 4]);
  await activate(button(page, "Confirm attack"));
  await playing(page);
  const committed = await rawSave(page);
  await activate(page.locator("#pov-reduced-motion"));
  await expect(page.locator("#pov-reduced-motion")).toBeChecked();
  await idle(page);
  expect(await rawSave(page)).toBe(committed);
  await careForecast(page, [1, 5], [3, 4], [4, 4]);
  await activate(button(page, "Confirm care"));
  await idle(page);
  await expect(scene(page)).toHaveAttribute("data-reduced-motion", "true");
  await expect(page.locator("#pov-combat-target-hp")).toHaveText("24/24 HP");
  await expect(page.locator("#pov-combat-actor")).toHaveAttribute("style", /transform:\s*none/);
  await expect(page.locator("#pov-combat-target")).toHaveAttribute("style", /transform:\s*none/);
  await expect(page.locator("#pov-combat-projectile")).not.toBeVisible();
  await expect(page.locator("#pov-combat-impact")).not.toBeVisible();
  await expect(page.locator("#pov-combat-care")).not.toBeVisible();
  const result = await rawSave(page);
  expect((await saved(page)).rewards.pendingXp).toEqual({ guard: 10, bow: 0, medic: 15 });
  await page.reload();
  await idle(page);
  await expect(page.locator("#pov-reduced-motion")).toBeChecked();
  expect(await rawSave(page)).toBe(result);
});
