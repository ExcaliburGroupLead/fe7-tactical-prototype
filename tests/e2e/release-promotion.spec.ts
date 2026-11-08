import { expect, type Locator, type Page } from '@playwright/test';
import { test } from './localChrome';
import { promotionVictoryRoute } from '../helpers/promotionVictoryRoute';
import {
  createPromotionTrialsCampaign, createPromotionTrialsController, parsePromotionTrialsCampaign,
  PROMOTION_TRIALS_SAVE_KEY, startPromotionTrialsEncounter, updatePromotionTrialsBattle
} from '../../src/got-pov/promotionTrialsCampaign';
import type { PromotionTrialCaseId } from '../../src/content/promotionTrials';

const SAVE = PROMOTION_TRIALS_SAVE_KEY;
const FIXED = 'got-original:save:v1', COMPANY = 'got-company-trials:progression:v2';
const activate = (node: Locator) => test.info().project.use.hasTouch ? node.tap() : node.click();
const tile = (page: Page, x: number, y: number) => page.locator(`.pov-tile[data-x="${x}"][data-y="${y}"]`);
const rawSave = (page: Page) => page.evaluate(key => localStorage.getItem(key), SAVE);
const readSave = async (page: Page) => parsePromotionTrialsCampaign((await rawSave(page))!);
const readOtherSaves = (page: Page) => page.evaluate(key => Object.fromEntries(Object.entries(localStorage).filter(([name]) => name !== key)), SAVE);
const mode = (page: Page, value: string) => expect(page.locator('body')).toHaveAttribute('data-pov-mode', value);
async function screenshot(page: Page, name: string) {
  if (await page.locator('#original-turn-banner').count()) await expect(page.locator('#original-turn-banner')).toBeHidden();
  await page.screenshot({path: test.info().outputPath(`${name}.png`), fullPage: true});
}
async function bounds(page: Page, selectors: string[]) {
  const viewport = page.viewportSize()!;
  for (const selector of selectors) {
    const node = page.locator(selector); await expect(node).toBeInViewport({ratio: 1});
    const box = (await node.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0); expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 1);
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height + 1);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width + 1);
}
async function openPreview(page: Page) {
  await activate(tile(page, 1, 1)); await mode(page, 'move');
  await activate(tile(page, 1, 1)); await mode(page, 'command');
  await activate(page.locator('#original-inventory')); await mode(page, 'items');
  await activate(page.locator('#original-item-seal')); await mode(page, 'promotion-confirm');
}
function expectedPromotion(caseId: PromotionTrialCaseId) {
  // Independent expected controller stays in the test process. Never injected
  // into the browser; every browser state is created through actual user input.
  const initial = startPromotionTrialsEncounter(createPromotionTrialsCampaign(caseId));
  const direct = createPromotionTrialsController(initial);
  direct.clickTile({x: 1, y: 1}); direct.clickTile({x: 1, y: 1}); direct.mode = 'items';
  direct.beginPromotion('seal'); direct.confirmPromotion();
  return {initial, promoted: updatePromotionTrialsBattle(initial, direct.state)};
}
async function doubleConfirm(page: Page) {
  const confirm = page.locator('#original-confirm-promotion');
  await expect(confirm).toBeInViewport({ratio: 1});
  if (test.info().project.use.hasTouch) {
    const box = (await confirm.boundingBox())!, x = box.x + box.width / 2, y = box.y + box.height / 2;
    await page.touchscreen.tap(x, y); await page.touchscreen.tap(x, y);
  } else await confirm.dblclick();
}

async function waitForPracticeState(page: Page, expected: ReturnType<typeof promotionVictoryRoute>['victory'], opaqueSave?: string) {
  if (opaqueSave === undefined) await expect.poll(() => readSave(page)).toEqual(expected);
  else expect(await rawSave(page)).toBe(opaqueSave);
  await expect(page.locator('body')).toHaveAttribute('data-pov-playback', 'idle');
  await expect(page.locator('body')).toHaveAttribute('data-pov-screen', expected.screen);
  if (expected.screen === 'battle') {
    await expect(page.locator('#pov-phase')).toHaveText(`Player Phase · Turn ${expected.battle.turn}`);
    const rider = expected.battle.units.candidate;
    await expect(tile(page, rider.position.x, rider.position.y)).toHaveAttribute('aria-label', new RegExp(`${rider.stats.hp}/${rider.stats.maxHp} HP`));
  }
  if (opaqueSave !== undefined) expect(await rawSave(page)).toBe(opaqueSave);
}
async function promoteLastReady(page: Page, route: ReturnType<typeof promotionVictoryRoute>, opaqueSave?: string) {
  await activate(tile(page, 2, 1)); await activate(tile(page, 2, 1)); await activate(page.locator('#original-wait'));
  await waitForPracticeState(page, route.lastReady, opaqueSave);
  await expect(tile(page, 2, 1)).toHaveAttribute('aria-label', /Ally, .*player, acted/);
  await openPreview(page); await activate(page.locator('#original-confirm-promotion'));
  // No End Turn input occurs here. The actual last-ready confirmation must
  // advance to enemy phase and return to turn 2 through the ordinary scheduler.
  await waitForPracticeState(page, route.returned, opaqueSave);
  await expect(page.locator('#original-promotion-receipt')).toContainText(`Operation ${route.promoted.battle.progression!.operationSequence}`);
  await expect(page.locator('#original-promotion-receipt')).toContainText('Action ended, no Canto');
  if (opaqueSave === undefined) expect((await readSave(page)).battle.log.filter(line => line === 'Turn 1: enemy phase.')).toHaveLength(1);
}
async function playPracticeVictory(page: Page, route: ReturnType<typeof promotionVictoryRoute>, opaqueSave?: string) {
  let rider = route.returned.battle.units.candidate.position;
  for (const round of route.rounds) {
    await activate(tile(page, rider.x, rider.y)); await activate(tile(page, 4, 3));
    await activate(page.locator('#original-attack')); await activate(page.locator('#original-weapon-sword'));
    await activate(tile(page, 4, 4)); await mode(page, 'forecast');
    await activate(page.locator('#pov-confirm-attack'));
    await waitForPracticeState(page, round.afterAttack, opaqueSave);
    if (round.afterAttack.screen === 'battle') {
      // Historical receipt inventory must not change as the live sword is used.
      await expect(page.locator('#original-promotion-receipt')).toContainText('1. Practice Sword (46 uses); 2. Practice Axe (20 uses)');
    }
    if (round.afterEnemy) {
      await activate(page.locator('#original-end-turn')); await activate(page.locator('#original-confirm-end-turn'));
      await waitForPracticeState(page, round.afterEnemy, opaqueSave);
    }
    rider = (round.afterEnemy ?? round.afterAttack).battle.units.candidate.position;
  }
  await expect(page.locator('#pov-original-result')).toHaveText('Victory');
  await expect(page.locator('#pov-campaign-complete')).toHaveText('Practice complete. No next map or carryover follows.');
  await expect(page.locator('#pov-campaign-complete')).not.toContainText('saved');
  await expect(page.locator('#pov-next-encounter')).toHaveCount(0);
  await expect(page.locator('.pov-original-overview')).not.toContainText('Trial 1 of 3');
  await page.locator('#pov-campaign-complete').scrollIntoViewIfNeeded();
  await bounds(page, ['#pov-campaign-complete']);
}

for (const caseId of ['wounded', 'full'] as const) test(`Promotion Practice ${caseId}: last-ready automatic phase, real victory and saved results reload`, async ({page}) => {
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  const route = promotionVictoryRoute(caseId);
  await page.goto('/got-game.html'); await activate(page.locator(`#pov-start-promotion-${caseId}`));
  await activate(page.getByRole('button', {name: 'Start promotion practice', exact: true}));
  await promoteLastReady(page, route);
  await screenshot(page, `promotion-${caseId}-last-ready-return`);
  await playPracticeVictory(page, route);
  await expect(page.locator('#pov-status')).toHaveText('Saved locally · Promotion Practice.');
  const committed = await rawSave(page); expect(await readSave(page)).toEqual(route.victory);
  await screenshot(page, `promotion-${caseId}-victory`);
  await page.reload(); await activate(page.locator('#pov-continue-promotion'));
  await waitForPracticeState(page, route.victory);
  await expect(page.locator('#pov-status')).toHaveText('Loaded Promotion Practice campaign.');
  await expect(page.locator('#pov-campaign-complete')).toHaveText('Practice complete. No next map or carryover follows.');
  expect(await rawSave(page)).toBe(committed);
  await activate(page.locator('#pov-home')); await activate(page.locator('#pov-continue-promotion'));
  await waitForPracticeState(page, route.victory); expect(await rawSave(page)).toBe(committed);
  await page.locator('#pov-campaign-complete').scrollIntoViewIfNeeded(); await screenshot(page, `promotion-${caseId}-victory-reloaded`);
  expect(errors).toEqual([]);
});

for (const caseId of ['wounded', 'full'] as const) test(`Promotion Practice ${caseId}: pure preview, one native commit, resume, retry and edition isolation`, async ({page}) => {
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  // Populate both older canonical editions through normal UI, not save seeding.
  await page.goto('/got-game.html?encounter=1');
  await activate(page.getByRole('button', {name: 'Start training encounter', exact: true}));
  await expect(page.locator('#pov-status')).toHaveText('Saved locally · original mechanics.');
  await activate(page.locator('#pov-home')); await activate(page.locator('#pov-start-progression'));
  await activate(page.getByRole('button', {name: 'Start training encounter', exact: true}));
  await expect(page.locator('#pov-status')).toHaveText('Saved locally · Company Trials progression.');
  await activate(page.locator('#pov-home'));
  const older = await readOtherSaves(page); expect(older[FIXED]).toBeTruthy(); expect(older[COMPANY]).toBeTruthy();
  await activate(page.locator(`#pov-start-promotion-${caseId}`));
  await expect(page.locator('.pov-original-overview')).not.toContainText('Trial 1 of 3');
  await expect(page.locator('.pov-original-overview')).not.toContainText('Promotions are not enabled');
  await expect(page.locator('#pov-next-encounter')).toHaveCount(0);
  await activate(page.getByRole('button', {name: 'Start promotion practice', exact: true}));
  await expect(page.locator('body')).toHaveAttribute('data-pov-edition', 'promotion-trials-v1');
  await expect(page.locator('#pov-status')).toHaveText('Saved locally · Promotion Practice.');
  const {initial, promoted} = expectedPromotion(caseId), hp = caseId === 'full' ? 23 : 18;
  await expect.poll(() => readSave(page)).toEqual(initial); const initialRaw = await rawSave(page);
  await openPreview(page);
  await expect(page.locator('#original-panel')).toContainText('Rider → Veteran Rider');
  await expect(page.locator('#original-panel')).toContainText(`${hp}/23 → ${hp}/25`);
  await expect(page.locator('#original-panel')).toContainText('10 / 37 → 1 / 0');
  await expect(page.locator('#original-panel')).toContainText('D (31) → D (61)');
  await expect(page.locator('#original-panel')).toContainText('none (0) → E (1)');
  await expect(page.locator('#original-panel')).toContainText('Promotion Seal: 1 → 0 uses');
  await expect(page.locator('#original-panel')).toContainText('Ends action · No Canto');
  await expect(page.locator('#original-panel')).toContainText('1. Practice Sword (46 uses); 2. Practice Axe (20 uses)');
  await bounds(page, ['#original-panel', '#pov-back', '#original-confirm-promotion']);
  await screenshot(page, `promotion-${caseId}-preview`);
  expect(await rawSave(page)).toBe(initialRaw);
  await activate(page.locator('#pov-save')); await mode(page, 'promotion-confirm'); expect(await rawSave(page)).toBe(initialRaw);
  await activate(page.locator('#pov-back')); await mode(page, 'items'); expect(await rawSave(page)).toBe(initialRaw);
  await activate(page.locator('#original-item-seal')); await mode(page, 'promotion-confirm');
  await activate(page.locator('#pov-home')); await activate(page.locator('#pov-continue-promotion')); await mode(page, 'idle');
  expect(await rawSave(page)).toBe(initialRaw);
  await openPreview(page); await doubleConfirm(page);
  await expect.poll(() => readSave(page)).toEqual(promoted); await mode(page, 'idle');
  const committedRaw = await rawSave(page);
  await expect(page.locator('#original-promotion-receipt')).toContainText(`HP ${hp}/25`);
  await expect(page.locator('#original-promotion-receipt')).toContainText('Action ended, no Canto');
  await expect(page.locator('#original-promotion-receipt')).toContainText('Operation 1');
  await bounds(page, ['#original-promotion-receipt']); await screenshot(page, `promotion-${caseId}-receipt`);
  // Promotion is an immediate receipt, not a combat animation with a replayable callback.
  await expect(page.locator('body')).toHaveAttribute('data-pov-playback', 'idle');
  await page.keyboard.press('Escape'); expect(await rawSave(page)).toBe(committedRaw);
  await activate(page.locator('#original-journal'));
  await expect(page.locator('#original-session-log')).toContainText('Promotion committed');
  await screenshot(page, `promotion-${caseId}-journal`);
  await activate(page.locator('#original-journal-close')); expect(await rawSave(page)).toBe(committedRaw);
  await page.reload(); await activate(page.locator('#pov-continue-promotion')); await mode(page, 'idle');
  await expect(page.locator('#pov-status')).toHaveText('Loaded Promotion Practice campaign.');
  expect(await rawSave(page)).toBe(committedRaw); await expect(page.locator('#original-promotion-receipt')).toHaveCount(0);
  await expect(tile(page, 1, 1)).toHaveAttribute('aria-label', new RegExp(`${hp}/25 HP, player, acted`));
  await screenshot(page, `promotion-${caseId}-reloaded`);
  await activate(page.locator('#pov-home')); await activate(page.locator('#pov-continue-progression'));
  await expect(page.locator('body')).toHaveAttribute('data-pov-edition', 'company-trials-v2');
  await activate(page.locator('#pov-home')); await activate(page.locator('#pov-continue'));
  await expect(page.locator('body')).toHaveAttribute('data-pov-edition', 'fixed-v1');
  await activate(page.locator('#pov-home')); await activate(page.locator('#pov-continue-promotion'));
  expect(await rawSave(page)).toBe(committedRaw); expect(await readOtherSaves(page)).toEqual(older);
  await activate(page.locator('#original-retry-checkpoint')); await expect(page.locator('#pov-dialog')).toBeVisible();
  await activate(page.locator('#pov-dialog-cancel')); expect(await rawSave(page)).toBe(committedRaw);
  await activate(page.locator('#original-retry-checkpoint')); await activate(page.locator('#pov-dialog-confirm'));
  await expect.poll(() => readSave(page)).toEqual(initial); await mode(page, 'idle');
  // Re-promote the explicitly restored checkpoint, then reload immediately after
  // native confirmation, before reading or displaying any presentation result.
  await openPreview(page); await activate(page.locator('#original-confirm-promotion')); await page.reload();
  await activate(page.locator('#pov-continue-promotion')); await expect.poll(() => readSave(page)).toEqual(promoted);
  const nextCase = caseId === 'full' ? 'wounded' : 'full';
  await activate(page.locator('#pov-home')); await activate(page.locator(`#pov-start-promotion-${nextCase}`));
  await expect(page.locator('#pov-dialog')).toContainText('No progress carries between cases');
  await activate(page.locator('#pov-dialog-cancel')); expect((await readSave(page)).caseId).toBe(caseId);
  await activate(page.locator('#pov-continue-promotion')); expect((await readSave(page)).caseId).toBe(caseId);
  await activate(page.locator('#pov-home')); await activate(page.locator(`#pov-start-promotion-${nextCase}`));
  await activate(page.locator('#pov-dialog-confirm')); expect((await readSave(page)).caseId).toBe(nextCase);
  expect((await readSave(page)).battle.progression!.operationSequence).toBe(0);
  expect((await readSave(page)).battle.itemInstances.seal.uses).toBe(1); expect(await readOtherSaves(page)).toEqual(older);
  expect(errors).toEqual([]);
});

test('Promotion Practice preserves unknown bytes through recovery, session-only play and explicit replacement', async ({browser, baseURL}) => {
  const unknown = '{"schemaVersion":99,"future":"opaque promotion bytes"}';
  const sentinels = {[FIXED]: 'opaque fixed historical bytes', [COMPANY]: 'opaque company historical bytes', 'got-pov:release:v1': 'opaque legacy historical bytes'};
  // Opaque invalid save fixture only: no valid GameState, rewards, progression
  // or controller is injected, and no browser-side mutation helpers are used.
  const context = await browser.newContext({viewport: test.info().project.use.viewport, isMobile: test.info().project.use.isMobile, hasTouch: test.info().project.use.hasTouch, reducedMotion: "reduce", storageState: {cookies: [], origins: [{origin: new URL(baseURL!).origin,
    localStorage: Object.entries({...sentinels, [SAVE]: unknown}).map(([name,value]) => ({name,value}))}]}});
  const page = await context.newPage(); const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto(new URL('/got-game.html', baseURL!).href); await activate(page.locator('#pov-recover-promotion'));
    await expect(page.locator('body')).toHaveAttribute('data-pov-screen', 'recovery'); expect(await rawSave(page)).toBe(unknown);
    await screenshot(page, 'promotion-recovery-preserved');
    await activate(page.getByRole('button', {name: 'Retry loading', exact: true})); expect(await rawSave(page)).toBe(unknown);
    await activate(page.getByRole('button', {name: 'Continue without saving', exact: true}));
    await activate(page.getByRole('button', {name: 'Start promotion practice', exact: true}));
    const route = promotionVictoryRoute('wounded');
    await promoteLastReady(page, route, unknown);
    await expect(page.locator('#original-promotion-receipt')).toContainText('HP 18/25');
    await playPracticeVictory(page, route, unknown);
    await screenshot(page, 'promotion-session-only-victory');
    await expect(page.locator('#pov-status')).toContainText('Playing without saving'); expect(await rawSave(page)).toBe(unknown);
    await activate(page.locator('#pov-home')); await activate(page.locator('#pov-continue-promotion'));
    await expect(page.locator('#pov-original-result')).toHaveText('Victory');
    await expect(page.locator('#pov-campaign-complete')).not.toContainText('saved'); expect(await rawSave(page)).toBe(unknown);
    await page.reload(); await activate(page.locator('#pov-recover-promotion')); expect(await rawSave(page)).toBe(unknown);
    await activate(page.getByRole('button', {name: 'Replace invalid save', exact: true}));
    await activate(page.locator('#pov-dialog-cancel')); expect(await rawSave(page)).toBe(unknown);
    await activate(page.getByRole('button', {name: 'Replace invalid save', exact: true}));
    await activate(page.locator('#pov-dialog-confirm'));
    expect(await readSave(page)).toEqual(createPromotionTrialsCampaign('wounded'));
    expect(await readOtherSaves(page)).toEqual(sentinels); expect(errors).toEqual([]);
    await screenshot(page, 'promotion-recovery-replaced');
  } finally { await context.close(); }
});
