import { describe, expect, test } from "vitest";
import { BattleController, type ControllerCompletion } from "../../src/battleController";
import { createReferenceScenario } from "../../src/content/referenceScenario";
import { createPlayableScenario } from "../../src/content/playableScenario";
import { createCompanyTrialsContext, createCompanyTrialsState } from "../../src/content/companyTrials";
import { createPromotionTrialsContext, createPromotionTrialsState } from "../../src/content/promotionTrials";
import { performAction, type ActionResult, type GameAction } from "../../src/rules/actions";
import { advancePhaseDetailed, availableUnits, runAiUnit } from "../../src/rules/phases";
import { evaluateObjective } from "../../src/rules/objectives";
import { validateRuntimeProgression, type ProgressionContext } from "../../src/rules/progression/runtime";

function snapshot(control: BattleController) {
  return structuredClone(Object.fromEntries(Object.entries(control)
    .filter(([key]) => key !== "factory" && key !== "progressionContext")));
}
function select(control: BattleController, id: string) {
  control.clickTile(control.state.units[id].position);
  control.clickTile(control.state.units[id].position);
  expect(control.mode).toBe("command");
}
function lastReady(control: BattleController, id: string) {
  for (const unit of Object.values(control.state.units)) if (unit.faction === "player") unit.hasActed = unit.id !== id;
}
function fixture(progression = false) {
  const context = progression ? createCompanyTrialsContext() : undefined;
  const control = new BattleController(progression ? createCompanyTrialsState : createPlayableScenario, context);
  const positions = { lord: [0, 0], knight: [1, 1], cavalier: [1, 0], cleric: [0, 1], archer: [1, 3],
    bandit: [2, 1], armor: [3, 0], boss: [6, 4] };
  for (const [id, [x, y]] of Object.entries(positions)) control.state.units[id].position = {x, y};
  return {control, context};
}

type Intent = { action: GameAction; invoke(): ControllerCompletion<ActionResult | void>; previewWeapon?: boolean };
type Route = {name: string; prepare(control: BattleController): Intent};
const routes: Route[] = [
  {name: "Wait", prepare(control) {
    select(control, "knight");
    const action = {type: "wait", unitId: "knight"} as const;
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
  ...[false, true].map((counterkill): Route => ({name: counterkill ? "counter-killed combat" : "selected-weapon combat", prepare(control) {
    if (counterkill) { control.state.units.knight.stats.hp = 1; control.state.rngState = 4; }
    select(control, "knight"); control.chooseWeapon("knight-steel-sword"); control.clickTile(control.state.units.bandit.position);
    expect(control.mode).toBe("forecast");
    const action = {type: "attack", attackerId: "knight", defenderId: "bandit"} as const;
    return {action, previewWeapon: true, invoke: () => control.confirmCombatDetailed()};
  }})),
  {name: "direct combat", prepare(control) {
    select(control, "knight");
    const action = {type: "attack", attackerId: "knight", defenderId: "bandit", randomNumbers: [0, 0, 99, 0, 0, 99]} as const;
    // The public execute path still accepts ordinary attack intents.
    const mutableAction: GameAction = {...action, randomNumbers: [...action.randomNumbers]};
    return {action: mutableAction, invoke: () => control.executeDetailed(mutableAction)};
  }},
  ...(["trade", "take", "give"] as const).map((kind): Route => ({name: `committed ${kind} Back`, prepare(control) {
    if (kind !== "trade") {
      const carrier = kind === "take" ? "cavalier" : "knight";
      control.state.units[carrier].rescuedUnitId = "cleric";
      control.state.units.cleric.carriedBy = carrier;
      control.state.units.cleric.position = {...control.state.units[carrier].position};
    }
    select(control, "knight"); control.beginSupport(kind); control.clickTile(control.state.units.cavalier.position);
    if (kind === "trade") { control.chooseTradeSlot(3); control.chooseTradeSlot(1); }
    control.confirmSupport();
    expect(control.mode).toBe("command"); expect(control.state.activation?.committed).toBe(true);
    const action = {type: "finish-command", unitId: "knight"} as const;
    return {action, invoke: () => control.cancelDetailed()};
  }})),
  {name: "foot Rescue confirmation", prepare(control) {
    select(control, "knight"); control.beginSupport("rescue"); control.clickTile(control.state.units.cleric.position);
    const action = {type: "rescue", unitId: "knight", targetId: "cleric"} as const;
    return {action, invoke: () => control.confirmSupportDetailed()};
  }},
  {name: "foot Drop confirmation", prepare(control) {
    control.state.units.knight.rescuedUnitId = "cleric"; control.state.units.cleric.carriedBy = "knight";
    control.state.units.cleric.position = {...control.state.units.knight.position};
    select(control, "knight"); control.beginSupport("drop"); control.clickTile({x: 0, y: 1});
    const action = {type: "drop", unitId: "knight", to: {x: 0, y: 1}} as const;
    return {action, invoke: () => control.confirmSupportDetailed()};
  }},
  {name: "Canto Wait", prepare(control) {
    select(control, "cavalier"); control.beginSupport("rescue"); control.clickTile(control.state.units.lord.position); control.confirmSupport();
    expect(control.mode).toBe("canto"); control.clickTile({x: 2, y: 0}); expect(control.mode).toBe("canto-command");
    const action = {type: "wait", unitId: "cavalier"} as const;
    return {action, invoke: () => control.executeDetailed(action)};
  }}
];
function actorId(intent: Intent) { return intent.action.type === "attack" ? intent.action.attackerId : intent.action.unitId; }
function actionDraft(control: BattleController, intent: Intent, context?: ProgressionContext) {
  const draft = intent.previewWeapon ? control.previewState() : structuredClone(control.state);
  const result = performAction(draft, intent.action, context);
  return {draft, result};
}
function expectUnchanged(control: BattleController, before: ReturnType<typeof snapshot>, state: BattleController["state"]) {
  expect(snapshot(control)).toEqual(before);
  expect(JSON.stringify(snapshot(control))).toBe(JSON.stringify(before));
  expect(control.state).toBe(state);
}

describe("return-only controller phase completion receipts", () => {
  for (const route of routes) {
    test(`${route.name}: automatic completion returns exactly one phase receipt and unchanged action result`, () => {
      const {control, context} = fixture(true), intent = route.prepare(control);
      lastReady(control, actorId(intent));
      const expected = actionDraft(control, intent, context);
      const receipt = advancePhaseDetailed(expected.draft, context);
      const sequence = control.state.progression!.operationSequence, root = control.state;
      const actual = intent.invoke();
      expect(actual.result).toEqual(intent.action.type === "finish-command" ? undefined : expected.result);
      expect(actual.phaseReceipts).toEqual([receipt]);
      expect(control.state).toEqual(expected.draft); expect(JSON.stringify(control.state)).toBe(JSON.stringify(expected.draft));
      expect(control.state.progression!.operationSequence).toBe(sequence + 1);
      expect(control.state.log.filter(line => line === "Turn 1: enemy phase.")).toHaveLength(1);
      if (intent.previewWeapon) expect(control.state).not.toBe(root); else expect(control.state).toBe(root);
      const committed = snapshot(control);
      let repeated: ControllerCompletion<ActionResult | void> | undefined;
      try { repeated = intent.invoke(); } catch { /* Stale confirmation/action is rejected. */ }
      expect(repeated?.phaseReceipts ?? []).toEqual([]); expect(snapshot(control)).toEqual(committed);
      expect(Object.keys(control)).not.toContain("phaseReceipts");
    });

    test(`${route.name}: non-last completion returns no phase receipt`, () => {
      const {control} = fixture(), intent = route.prepare(control), expected = actionDraft(control, intent);
      const result = intent.invoke();
      expect(result).toEqual({result: intent.action.type === "finish-command" ? undefined : expected.result, phaseReceipts: []});
      expect(control.state).toEqual(expected.draft); expect(control.state.phase).toBe("player");
    });

    for (const blocker of ["status", "history"] as const) test(`${route.name}: ${blocker} failure publishes no completion, then same intent succeeds once`, () => {
      const {control, context} = fixture(blocker === "history"), intent = route.prepare(control);
      lastReady(control, actorId(intent));
      if (blocker === "status") control.state.units.armor.statuses = [{type: "poison", turns: 2}];
      else {
        const delta = actionDraft(control, intent, context).draft.log.length - control.state.log.length;
        control.state.log = Array.from({length: 5000 - delta}, (_, index) => `History ${index}`);
        expect(() => validateRuntimeProgression(control.state, context)).not.toThrow();
      }
      const before = snapshot(control), root = control.state;
      let completion: ControllerCompletion<ActionResult | void> | undefined;
      expect(() => { completion = intent.invoke(); }).toThrow(blocker === "status" ? "Status timing has not been validated" : "Invalid original battle history");
      expect(completion).toBeUndefined(); expectUnchanged(control, before, root);
      if (blocker === "status") control.state.units.armor.statuses = []; else control.state.log.pop();
      const expected = actionDraft(control, intent, context), receipt = advancePhaseDetailed(expected.draft, context);
      expect(intent.invoke().phaseReceipts).toEqual([receipt]); expect(control.state).toEqual(expected.draft);
    });
  }

  test("explicit End Turn and AI phase completion are separate receipts with no AI action replay", () => {
    const control = new BattleController(createReferenceScenario), expected = structuredClone(control.state);
    expect(control.enemyStepDetailed()).toEqual({result: [], phaseReceipts: []});
    const entering = advancePhaseDetailed(expected);
    expect(control.endPhaseDetailed()).toEqual({result: undefined, phaseReceipts: [entering]});
    expect(control.state).toEqual(expected);
    expect(() => control.endPhaseDetailed()).toThrow("Finish or cancel the active unit first");
    while (availableUnits(control.state).length) {
      const id = availableUnits(expected)[0].id;
      const result = runAiUnit(expected, id);
      expect(control.enemyStepDetailed()).toEqual({result, phaseReceipts: []});
      expect(control.state).toEqual(expected);
    }
    expect(control.state.phase).toBe("enemy");
    const next = advancePhaseDetailed(expected);
    expect(control.enemyStepDetailed()).toEqual({result: [], phaseReceipts: [next]});
    expect(control.state).toEqual(expected); expect(control.state.phase).toBe("player");
    expect(control.enemyStepDetailed()).toEqual({result: [], phaseReceipts: []});
    expect(control.state).toEqual(expected); expect(next.skippedPhases).toEqual(["npc"]);
  });

  for (const mode of ["end", "empty-ai"] as const) for (const blocker of ["status", "history"] as const) {
    test(`${mode}: ${blocker} failure emits nothing and retains selection/state`, () => {
      const {control, context} = fixture(blocker === "history");
      if (mode === "empty-ai") { control.endPhase(); for (const unit of availableUnits(control.state)) unit.hasActed = true; }
      control.inspectedId = "knight";
      const target = mode === "end" ? "armor" : "knight";
      if (blocker === "status") control.state.units[target].statuses = [{type: "poison", turns: 1}];
      else control.state.log = Array.from({length: 5000}, (_, index) => `History ${index}`);
      const before = snapshot(control), root = control.state;
      const invoke = () => mode === "end" ? control.endPhaseDetailed() : control.enemyStepDetailed();
      let result: unknown;
      expect(() => { result = invoke(); }).toThrow(blocker === "status" ? "Status timing has not been validated" : "Invalid original battle history");
      expect(result).toBeUndefined(); expectUnchanged(control, before, root);
      if (blocker === "status") control.state.units[target].statuses = []; else control.state.log.pop();
      const expected = structuredClone(control.state), receipt = advancePhaseDetailed(expected, context);
      expect(invoke().phaseReceipts).toEqual([receipt]); expect(control.state).toEqual(expected);
    });
  }

  test("preview, movement, forecast, reversible Back and retained support commands do not emit receipts", () => {
    const {control} = fixture();
    expect(control.clickTileDetailed(control.state.units.knight.position)).toEqual({result: undefined, phaseReceipts: []});
    expect(control.clickTileDetailed(control.state.units.knight.position)).toEqual({result: undefined, phaseReceipts: []});
    control.chooseWeapon("knight-steel-sword");
    expect(control.clickTileDetailed(control.state.units.bandit.position).phaseReceipts).toEqual([]);
    const before = snapshot(control);
    for (let i = 0; i < 3; i++) { control.previewState(); control.forecast(); control.targets(); }
    expect(snapshot(control)).toEqual(before);
    expect(control.cancelDetailed().phaseReceipts).toEqual([]);
    expect(control.cancelDetailed().phaseReceipts).toEqual([]);
    control.beginSupport("trade"); control.clickTile(control.state.units.cavalier.position);
    control.chooseTradeSlot(3); control.chooseTradeSlot(1);
    const result = control.confirmSupportDetailed();
    expect(result.phaseReceipts).toEqual([]); expect(control.state.activation?.committed).toBe(true);
  });

  test("promotion preview discards its dry-run phase receipt; confirmation returns one detached completion", () => {
    const context = createPromotionTrialsContext("wounded"), control = new BattleController(() => createPromotionTrialsState("wounded"), context);
    lastReady(control, "candidate"); select(control, "candidate"); control.mode = "items";
    const before = snapshot(control);
    for (let i = 0; i < 3; i++) expect(control.promotionChoices()).toHaveLength(1);
    expect(snapshot(control)).toEqual(before);
    control.beginPromotion("seal");
    const selected = snapshot(control), request = control.promotionPreview()!.request;
    for (let i = 0; i < 3; i++) expect(control.promotionPreview()).toBeDefined();
    expect(snapshot(control)).toEqual(selected);
    control.state.log = Array.from({length: 4999}, (_, index) => `History ${index}`);
    const failed = snapshot(control), root = control.state;
    let result: unknown;
    expect(() => { result = control.confirmPromotionDetailed(); }).toThrow("Invalid original battle history");
    expect(result).toBeUndefined(); expectUnchanged(control, failed, root);
    control.state.log.pop();
    // The history change does not alter the guarded promotion material.
    const expected = structuredClone(control.state), action = performAction(expected, request, context);
    const receipt = advancePhaseDetailed(expected, context);
    const committed = control.confirmPromotionDetailed();
    expect(committed).toEqual({result: action, phaseReceipts: [receipt]}); expect(control.state).toEqual(expected);
    expect(committed.result.promotionEvents).toHaveLength(1); expect(committed.phaseReceipts).toHaveLength(1);
    expect(control.state.rngState).toBe(receipt.rngBefore);
    expect(() => control.confirmPromotionDetailed()).toThrow("No promotion to confirm");
  });

  for (const outcome of ["victory", "defeat"] as const) test(`terminal action ${outcome} emits no phase receipt`, () => {
    const {control} = fixture(), actor = outcome === "victory" ? "knight" : "lord";
    if (outcome === "victory") {
      control.state.units.bandit.position = {x: 7, y: 6}; control.state.units.boss.position = {x: 2, y: 1}; control.state.units.boss.stats.hp = 1;
    } else {
      control.state.units.knight.position = {x: 7, y: 6}; control.state.units.lord.position = {x: 1, y: 1}; control.state.units.lord.stats.hp = 1;
    }
    control.state.rngState = 4; lastReady(control, actor); select(control, actor);
    control.chooseWeapon(outcome === "victory" ? "knight-armorslayer" : "lord-iron-sword");
    control.clickTile(control.state.units[outcome === "victory" ? "boss" : "bandit"].position);
    const expected = control.previewState(), result = performAction(expected, {type: "attack", attackerId: actor, defenderId: control.targetId!});
    expect(evaluateObjective(expected)[outcome]).toBeTruthy();
    expect(control.confirmCombatDetailed()).toEqual({result, phaseReceipts: []}); expect(control.state).toEqual(expected);
    expect(control.enemyStepDetailed()).toEqual({result: [], phaseReceipts: []});
  });

  test("returned receipts are isolated from each other, live state and restart; legacy calls retain nothing", () => {
    const control = new BattleController(createReferenceScenario);
    control.state.units.bandit.hasActed = true;
    const result = control.endPhaseDetailed(), receipt = structuredClone(result.phaseReceipts[0]), committed = structuredClone(control.state);
    result.phaseReceipts[0].units.bandit.after.stats.hp = 1;
    result.phaseReceipts[0].effects.length = 0;
    expect(control.state).toEqual(committed);
    control.restart(); expect(control.state).toEqual(createReferenceScenario());
    expect(control.enemyStepDetailed()).toEqual({result: [], phaseReceipts: []});
    control.state.units.bandit.hasActed = true;
    const repeatedAfterRestart = control.endPhaseDetailed();
    expect(repeatedAfterRestart.phaseReceipts).toEqual([receipt]);
    control.restart();
    expect(control.endPhase()).toBeUndefined();
    for (const unit of availableUnits(control.state)) unit.hasActed = true;
    const next = control.enemyStepDetailed();
    expect(next.phaseReceipts).toHaveLength(1); expect(next.phaseReceipts[0].exiting.phase).toBe("enemy");
    expect(next.phaseReceipts[0].entering.phase).toBe("player");
  });
});
