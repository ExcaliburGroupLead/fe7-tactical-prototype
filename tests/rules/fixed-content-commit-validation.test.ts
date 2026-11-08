import { describe, expect, test } from "vitest";
import { BattleController, type ControllerCompletion } from "../../src/battleController";
import { restoreBattleController } from "../../src/battleSnapshotController";
import { createPlayableScenario } from "../../src/content/playableScenario";
import { createOriginalCampaign, createOriginalController, createOriginalScenario, loadOriginalCampaign, ORIGINAL_SAVE_KEY, saveOriginalCampaign, startOriginalEncounter, updateOriginalBattle } from "../../src/got-pov/originalCampaign";
import { createTacticalTowerScenario } from "../../src/got-secrets/tacticalTower";
import { CLIMB_INDEX } from "../../src/got-secrets/story";
import { createCanonicalSecrets, loadCanonicalSecrets, saveCanonicalSecrets, updateCanonicalSecretsPassage, updateCanonicalTower } from "../../src/got-secrets/tacticalTowerPersistence";
import { performAction, type ActionResult, type GameAction } from "../../src/rules/actions";
import { validateBattleSnapshot } from "../../src/rules/battleSnapshot";
import { advancePhaseDetailed, availableUnits, runAiUnit } from "../../src/rules/phases";

const history = (length: number) => Array.from({length}, (_, i) => `History ${i}`);
function storage() {
  const data = new Map<string, string>();
  return {data, getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); }, removeItem: (key: string) => { data.delete(key); }};
}
function snapshot(control: BattleController) {
  return structuredClone({state: control.state, mode: control.mode, selectedId: control.selectedId,
    inspectedId: control.inspectedId, weaponId: control.weaponId, targetId: control.targetId,
    tradeUnitSlot: control.tradeUnitSlot, tradeTargetSlot: control.tradeTargetSlot, dropPosition: control.dropPosition});
}
function assertRejected(control: BattleController, invoke: () => unknown) {
  const before = snapshot(control), bytes = JSON.stringify(before), root = control.state;
  const units = root.units, items = root.itemInstances, log = root.log, activation = root.activation;
  const actor = control.selectedId ? units[control.selectedId] : undefined;
  let published: unknown;
  expect(() => { published = invoke(); }).toThrow("Invalid original battle history");
  expect(published).toBeUndefined(); expect(snapshot(control)).toEqual(before);
  expect(JSON.stringify(snapshot(control))).toBe(bytes); expect(control.state).toBe(root);
  expect(root.units).toBe(units); expect(root.itemInstances).toBe(items);
  expect(root.log).toBe(log); expect(root.activation).toBe(activation);
  if (actor) expect(root.units[actor.id]).toBe(actor);
}
function select(control: BattleController, id: string) {
  control.clickTile(control.state.units[id].position); control.clickTile(control.state.units[id].position);
  expect(control.mode).toBe("command");
}
function fixture() {
  const state = createOriginalScenario();
  const positions = {lord: [0, 0], knight: [1, 1], cavalier: [1, 0], cleric: [0, 1], archer: [1, 3], bandit: [2, 1], armor: [3, 0], boss: [6, 4]};
  for (const [id, [x, y]] of Object.entries(positions)) state.units[id].position = {x, y};
  return restoreBattleController(state, createOriginalScenario);
}
type Intent = {action: GameAction; invoke(): ControllerCompletion<ActionResult | void>; previewWeapon?: boolean};
const routes: {name: string; prepare(control: BattleController): Intent}[] = [
  {name: "Wait", prepare(control) {
    select(control, "knight"); const action = {type: "wait", unitId: "knight"} as const;
    return {action, invoke: () => control.executeDetailed(action)};
  }},
  {name: "item", prepare(control) {
    select(control, "knight"); control.mode = "items";
    const action = {type: "useItem", unitId: "knight", itemInstanceId: "knight-vulnerary"} as const;
    return {action, invoke: () => control.executeDetailed(action)};
  }},
  {name: "staff target click", prepare(control) {
    select(control, "cleric"); control.chooseWeapon("cleric-heal");
    const action = {type: "staff", unitId: "cleric", targetId: "knight", itemInstanceId: "cleric-heal"} as const;
    return {action, invoke: () => control.clickTileDetailed(control.state.units.knight.position)};
  }},
  {name: "selected combat weapon", prepare(control) {
    select(control, "knight"); control.chooseWeapon("knight-steel-sword"); control.clickTile(control.state.units.bandit.position);
    expect(control.mode).toBe("forecast");
    return {action: {type: "attack", attackerId: "knight", defenderId: "bandit"}, previewWeapon: true, invoke: () => control.confirmCombatDetailed()};
  }},
  {name: "direct combat", prepare(control) {
    select(control, "knight"); const action = {type: "attack", attackerId: "knight", defenderId: "bandit"} as const;
    return {action, invoke: () => control.executeDetailed(action)};
  }},
  ...(["trade", "take", "give"] as const).map(kind => ({name: `committed ${kind} Back`, prepare(control: BattleController): Intent {
    if (kind !== "trade") {
      const carrier = kind === "take" ? "cavalier" : "knight";
      control.state.units[carrier].rescuedUnitId = "cleric"; control.state.units.cleric.carriedBy = carrier;
      control.state.units.cleric.position = {...control.state.units[carrier].position};
    }
    select(control, "knight"); control.beginSupport(kind); control.clickTile(control.state.units.cavalier.position);
    if (kind === "trade") { control.chooseTradeSlot(3); control.chooseTradeSlot(1); }
    control.confirmSupport(); expect(control.state.activation?.committed).toBe(true);
    return {action: {type: "finish-command", unitId: "knight"}, invoke: () => control.cancelDetailed()};
  }})),
  {name: "foot Rescue", prepare(control) {
    select(control, "knight"); control.beginSupport("rescue"); control.clickTile(control.state.units.cleric.position);
    return {action: {type: "rescue", unitId: "knight", targetId: "cleric"}, invoke: () => control.confirmSupportDetailed()};
  }},
  {name: "foot Drop", prepare(control) {
    control.state.units.knight.rescuedUnitId = "cleric"; control.state.units.cleric.carriedBy = "knight";
    control.state.units.cleric.position = {...control.state.units.knight.position};
    select(control, "knight"); control.beginSupport("drop"); control.clickTile({x: 0, y: 1});
    return {action: {type: "drop", unitId: "knight", to: {x: 0, y: 1}}, invoke: () => control.confirmSupportDetailed()};
  }},
  {name: "Canto Wait", prepare(control) {
    select(control, "cavalier"); control.beginSupport("rescue"); control.clickTile(control.state.units.lord.position); control.confirmSupport();
    expect(control.mode).toBe("canto"); control.clickTile({x: 2, y: 0});
    const action = {type: "wait", unitId: "cavalier"} as const;
    return {action, invoke: () => control.executeDetailed(action)};
  }}
];
function actionDraft(control: BattleController, intent: Intent) {
  const draft = intent.previewWeapon ? control.previewState() : structuredClone(control.state);
  return {draft, result: performAction(draft, intent.action)};
}

describe("fixed-content precommit snapshot validation", () => {
  test("persisted fixed-v1 final Wait rejects before the controller or host can publish", () => {
    let campaign = startOriginalEncounter(createOriginalCampaign());
    campaign.battle.log = history(5000);
    for (const unit of Object.values(campaign.battle.units)) if (unit.faction === "player") unit.hasActed = unit.id !== "knight";
    const store = storage(); expect(saveOriginalCampaign(store, campaign)).toEqual({ok: true});
    const raw = store.getItem(ORIGINAL_SAVE_KEY), loaded = loadOriginalCampaign(store);
    expect(loaded.status).toBe("valid"); if (loaded.status !== "valid") throw new Error("Expected valid saved campaign");
    campaign = loaded.state; const control = createOriginalController(campaign); select(control, "knight");
    assertRejected(control, () => control.executeDetailed({type: "wait", unitId: "knight"}));
    expect(store.getItem(ORIGINAL_SAVE_KEY)).toBe(raw);
    expect(() => updateOriginalBattle(campaign, control.state)).not.toThrow();
  });

  for (const route of routes) test(`${route.name}: final-phase overflow preserves all state and selection, then commits once`, () => {
    const control = fixture(), intent = route.prepare(control);
    const actor = intent.action.type === "attack" ? intent.action.attackerId : intent.action.unitId;
    for (const unit of Object.values(control.state.units)) if (unit.faction === "player") unit.hasActed = unit.id !== actor;
    const delta = actionDraft(control, intent).draft.log.length - control.state.log.length;
    control.state.log = history(5000 - delta);
    expect(() => validateBattleSnapshot(control.state, createOriginalScenario())).not.toThrow();
    expect(actionDraft(control, intent).draft.log).toHaveLength(5000);
    assertRejected(control, intent.invoke);
    control.state.log.pop(); // Test-only recovery, never runtime truncation.
    const root = control.state, expected = actionDraft(control, intent), receipt = advancePhaseDetailed(expected.draft);
    const completed = intent.invoke();
    if (intent.action.type !== "finish-command") expect(completed.result).toEqual(expected.result);
    expect(completed.phaseReceipts).toEqual([receipt]); expect(control.state).toEqual(expected.draft);
    expect(JSON.stringify(control.state)).toBe(JSON.stringify(expected.draft)); expect(control.state.log).toHaveLength(5000);
    expect(control.mode).toBe("idle"); expect(control.state.phase).toBe("enemy");
    if (intent.previewWeapon) expect(control.state).not.toBe(root); else expect(control.state).toBe(root);
    const after = snapshot(control); completed.phaseReceipts[0].logEntries.push("Detached receipt edit");
    expect(snapshot(control)).toEqual(after);
    try { intent.invoke(); } catch { /* The already-finished intent must not reapply. */ }
    expect(snapshot(control)).toEqual(after);
  });

  for (const route of routes.filter(route => ["item", "staff target click", "selected combat weapon", "direct combat"].includes(route.name)))
    test(`${route.name}: action-only overflow rejects without an automatic phase`, () => {
      const control = fixture(), intent = route.prepare(control); control.state.log = history(5000);
      const expected = actionDraft(control, intent); expect(expected.draft.phase).toBe("player"); expect(expected.draft.log.length).toBeGreaterThan(5000);
      assertRejected(control, intent.invoke);
    });

  for (const route of ["explicit End Turn", "empty enemy step"] as const) test(`${route}: rejects phase overflow without publishing receipts`, () => {
    const control = fixture(); control.inspectedId = "knight";
    if (route === "empty enemy step") {
      control.state.phase = "enemy"; for (const unit of availableUnits(control.state)) unit.hasActed = true;
    }
    control.state.log = history(5000);
    const invoke = () => route === "explicit End Turn" ? control.endPhaseDetailed() : control.enemyStepDetailed();
    assertRejected(control, invoke); control.state.log.pop();
    const root = control.state, expected = structuredClone(root), receipt = advancePhaseDetailed(expected);
    expect(invoke().phaseReceipts).toEqual([receipt]); expect(control.state).toBe(root); expect(control.state).toEqual(expected);
    expect(JSON.stringify(control.state)).toBe(JSON.stringify(expected));
  });

  for (const moveFirst of [false, true]) test(`AI ${moveFirst ? "move plus attack" : "attack"}: rejects the whole step before RNG, durability or position commits`, () => {
    const control = fixture(); control.state.phase = "enemy";
    if (moveFirst) control.state.units.bandit.position = {x: 3, y: 1};
    control.state.log = history(5000); validateBattleSnapshot(control.state, createOriginalScenario());
    const actionOnly = structuredClone(control.state), results = runAiUnit(actionOnly, "bandit");
    expect(results).toHaveLength(moveFirst ? 2 : 1); expect(results.at(-1)?.kind).toBe("combat");
    expect(actionOnly.log.length).toBeGreaterThan(5000);
    assertRejected(control, () => control.enemyStepDetailed());
    control.state.log = history(5000 - (actionOnly.log.length - control.state.log.length));
    const root = control.state, expected = structuredClone(root), expectedResults = runAiUnit(expected, "bandit");
    expect(control.enemyStepDetailed()).toEqual({result: expectedResults, phaseReceipts: []});
    expect(control.state).toBe(root); expect(control.state).toEqual(expected); expect(JSON.stringify(control.state)).toBe(JSON.stringify(expected));
  });

  test("restored tower Wait rejects the skipped-faction phase atomically and successful bytes still save/load", () => {
    const chapter = updateCanonicalSecretsPassage(createCanonicalSecrets(), CLIMB_INDEX); chapter.battle.log = history(5000);
    const store = storage(); expect(saveCanonicalSecrets(store, chapter)).toEqual({ok: true});
    const loaded = loadCanonicalSecrets(store); expect(loaded.status).toBe("valid");
    if (loaded.status !== "valid") throw new Error("Expected valid tower save");
    const control = restoreBattleController(loaded.state.battle, createTacticalTowerScenario);
    select(control, "bran"); const invoke = () => control.executeDetailed({type: "wait", unitId: "bran"});
    assertRejected(control, invoke); expect(control.state.turn).toBe(1);
    control.state.log.pop(); const root = control.state, expected = structuredClone(root);
    const result = performAction(expected, {type: "wait", unitId: "bran"}), receipt = advancePhaseDetailed(expected);
    expect(invoke()).toEqual({result, phaseReceipts: [receipt]}); expect(receipt.skippedPhases).toEqual(["enemy", "npc"]);
    expect(control.state).toBe(root); expect(control.state).toEqual(expected); expect(control.state.turn).toBe(2);
    const saved = updateCanonicalTower(loaded.state, control.state); expect(saveCanonicalSecrets(store, saved)).toEqual({ok: true});
    expect(loadCanonicalSecrets(store)).toEqual({status: "valid", state: saved});
  });

  test("unregistered controllers retain their existing unbounded history behavior", () => {
    const control = new BattleController(createPlayableScenario); control.state.log = history(5000);
    expect(control.endPhaseDetailed().phaseReceipts).toHaveLength(1); expect(control.state.log).toHaveLength(5001);
  });
});
