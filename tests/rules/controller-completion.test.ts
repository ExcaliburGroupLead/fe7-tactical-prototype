import { describe, expect, test } from "vitest";
import { BattleController } from "../../src/battleController";
import { createReferenceScenario } from "../../src/content/referenceScenario";
import { createPlayableScenario } from "../../src/content/playableScenario";
import { createCompanyTrialsContext, createCompanyTrialsState } from "../../src/content/companyTrials";
import { createPromotionTrialsContext, createPromotionTrialsState } from "../../src/content/promotionTrials";
import { performAction, type GameAction } from "../../src/rules/actions";
import { advancePhase, availableUnits } from "../../src/rules/phases";
import { evaluateObjective } from "../../src/rules/objectives";
import { validateRuntimeProgression, type ProgressionContext } from "../../src/rules/progression/runtime";

// Capture every own state/selection field, including the guarded promotion intent.
// Factory and trusted context are not mutable controller selection or battle state.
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

type Intent = { action: GameAction; invoke(): unknown; previewWeapon?: boolean };
type Route = {name: string; prepare(control: BattleController): Intent};
const routes: Route[] = [
  {name: "Wait", prepare(control) {
    select(control, "knight");
    const action = {type: "wait", unitId: "knight"} as const;
    return {action, invoke: () => control.execute(action)};
  }},
  {name: "item", prepare(control) {
    select(control, "knight"); control.mode = "items";
    const action = {type: "useItem", unitId: "knight", itemInstanceId: "knight-vulnerary"} as const;
    return {action, invoke: () => control.execute(action)};
  }},
  {name: "staff target click", prepare(control) {
    select(control, "cleric"); control.chooseWeapon("cleric-heal");
    const action = {type: "staff", unitId: "cleric", targetId: "knight", itemInstanceId: "cleric-heal"} as const;
    return {action, invoke: () => control.clickTile(control.state.units.knight.position)};
  }},
  ...[false, true].map((counterkill): Route => ({name: counterkill ? "counter-killed combat" : "selected-weapon combat", prepare(control) {
    if (counterkill) { control.state.units.knight.stats.hp = 1; control.state.rngState = 4; }
    select(control, "knight"); control.chooseWeapon("knight-steel-sword"); control.clickTile(control.state.units.bandit.position);
    expect(control.mode).toBe("forecast");
    const action = {type: "attack", attackerId: "knight", defenderId: "bandit"} as const;
    return {action, previewWeapon: true, invoke: () => control.confirmCombat()};
  }})),
  {name: "direct combat", prepare(control) {
    select(control, "knight");
    const action = {type: "attack", attackerId: "knight", defenderId: "bandit", randomNumbers: [0, 0, 99, 0, 0, 99]} as const;
    // The public execute path still accepts ordinary attack intents.
    const mutableAction: GameAction = {...action, randomNumbers: [...action.randomNumbers]};
    return {action: mutableAction, invoke: () => control.execute(mutableAction)};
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
    return {action, invoke: () => control.cancel()};
  }})),
  {name: "foot Rescue confirmation", prepare(control) {
    select(control, "knight"); control.beginSupport("rescue"); control.clickTile(control.state.units.cleric.position);
    const action = {type: "rescue", unitId: "knight", targetId: "cleric"} as const;
    return {action, invoke: () => control.confirmSupport()};
  }},
  {name: "foot Drop confirmation", prepare(control) {
    control.state.units.knight.rescuedUnitId = "cleric"; control.state.units.cleric.carriedBy = "knight";
    control.state.units.cleric.position = {...control.state.units.knight.position};
    select(control, "knight"); control.beginSupport("drop"); control.clickTile({x: 0, y: 1});
    const action = {type: "drop", unitId: "knight", to: {x: 0, y: 1}} as const;
    return {action, invoke: () => control.confirmSupport()};
  }},
  {name: "Canto Wait", prepare(control) {
    select(control, "cavalier"); control.beginSupport("rescue"); control.clickTile(control.state.units.lord.position); control.confirmSupport();
    expect(control.mode).toBe("canto"); control.clickTile({x: 2, y: 0}); expect(control.mode).toBe("canto-command");
    const action = {type: "wait", unitId: "cavalier"} as const;
    return {action, invoke: () => control.execute(action)};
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

describe("atomic controller action and automatic phase completion", () => {
  test("original reference last-ready Wait keeps the entire pending command on unsupported phase", () => {
    const control = new BattleController(createReferenceScenario);
    lastReady(control, "knight"); select(control, "knight");
    control.state.units.bandit.statuses = [{type: "poison", turns: 2}];
    const before = snapshot(control), state = control.state;
    expect(() => control.execute({type: "wait", unitId: "knight"})).toThrow("Status timing has not been validated");
    expectUnchanged(control, before, state);
  });

  for (const route of routes) {
    test(`${route.name}: unsupported phase leaves state and selections intact, then same intent commits once`, () => {
      const {control} = fixture(), intent = route.prepare(control);
      lastReady(control, actorId(intent));
      // Negative unsupported-state fixture only: poison remains disabled.
      control.state.units.armor.statuses = [{type: "poison", turns: 2}];
      const before = snapshot(control), state = control.state, unit = state.units[actorId(intent)], activation = state.activation;
      expect(() => intent.invoke()).toThrow("Status timing has not been validated");
      expectUnchanged(control, before, state);
      expect(control.state.units[actorId(intent)]).toBe(unit); expect(control.state.activation).toBe(activation);
      control.state.units.armor.statuses = [];
      const expected = actionDraft(control, intent); advancePhase(expected.draft);
      const result = intent.invoke();
      if (intent.action.type !== "finish-command") expect(result).toEqual(expected.result);
      expect(control.state).toEqual(expected.draft); expect(control.mode).toBe("idle");
      expect(control.state.phase).toBe("enemy");
      expect(control.state.log.filter(line => line === "Turn 1: enemy phase.")).toHaveLength(1);
      if (route.name === "counter-killed combat") expect(control.state.units.knight).toMatchObject({defeated: true, stats: {hp: 0}});
      const committed = snapshot(control);
      try { intent.invoke(); } catch { /* Confirmation or action already completed. */ }
      expect(snapshot(control)).toEqual(committed);
    });

    test(`${route.name}: valid progression history rejects only final phase, then recovers exactly once`, () => {
      const {control, context} = fixture(true), intent = route.prepare(control);
      lastReady(control, actorId(intent));
      // Fill to a valid pre-action history whose action still fits, but phase does not.
      const logDelta = actionDraft(control, intent, context).draft.log.length - control.state.log.length;
      control.state.log = Array.from({length: 5000 - logDelta}, (_, i) => `Existing history ${i}`);
      expect(() => validateRuntimeProgression(control.state, context)).not.toThrow();
      const before = snapshot(control), state = control.state;
      const actionOnly = actionDraft(control, intent, context);
      expect(actionOnly.draft.log).toHaveLength(5000);
      expect(() => advancePhase(actionOnly.draft, context)).toThrow("Invalid original battle history");
      expect(() => intent.invoke()).toThrow("Invalid original battle history");
      expectUnchanged(control, before, state);
      control.state.log.pop();
      const expected = actionDraft(control, intent, context); advancePhase(expected.draft, context);
      const sequence = control.state.progression!.operationSequence;
      const result = intent.invoke();
      if (intent.action.type !== "finish-command") expect(result).toEqual(expected.result);
      expect(control.state).toEqual(expected.draft); expect(control.state.log).toHaveLength(5000);
      expect(control.state.progression!.operationSequence).toBe(sequence + 1);
      expect(control.mode).toBe("idle"); expect(control.state.phase).toBe("enemy");
      if (route.name === "counter-killed combat") expect(control.state.units.knight).toMatchObject({defeated: true, stats: {hp: 0}});
      const committed = snapshot(control);
      try { intent.invoke(); } catch { /* No second reward, item use or RNG draw. */ }
      expect(snapshot(control)).toEqual(committed);
    });

    test(`${route.name}: ordinary non-last completion retains exact legacy/progression result and root contract`, () => {
      for (const progression of [false, true]) {
        const {control, context} = fixture(progression), intent = route.prepare(control);
        const root = control.state, expected = actionDraft(control, intent, context);
        const result = intent.invoke();
        if (intent.action.type !== "finish-command") expect(result).toEqual(expected.result);
        expect(control.state).toEqual(expected.draft); expect(control.state.phase).toBe("player");
        expect(control.mode).toBe("idle"); expect(control.inspectedId).toBe(actorId(intent));
        if (intent.previewWeapon) expect(control.state).not.toBe(root);
        else expect(control.state).toBe(root);
      }
    });
  }

  test("selected combat weapon remains preview-only on error and becomes equipped once after recovery", () => {
    const {control} = fixture(), intent = routes.find(route => route.name === "selected-weapon combat")!.prepare(control);
    lastReady(control, "knight"); control.state.units.armor.statuses = [{type: "poison", turns: 2}];
    expect(control.state.units.knight.equippedItemId).toBe("knight-iron-sword");
    const inventory = [...control.state.units.knight.inventory], uses = control.state.itemInstances["knight-steel-sword"].uses;
    expect(() => intent.invoke()).toThrow();
    expect(control.state.units.knight.inventory).toEqual(inventory);
    expect(control.state.units.knight.equippedItemId).toBe("knight-iron-sword");
    control.state.units.armor.statuses = []; const expected = actionDraft(control, intent); advancePhase(expected.draft);
    intent.invoke(); expect(control.state).toEqual(expected.draft);
    expect(control.state.units.knight.equippedItemId).toBe("knight-steel-sword");
    expect(control.state.itemInstances["knight-steel-sword"].uses).toBe(uses - 1);
    expect(control.state.units.knight.inventory.filter(id => id === "knight-steel-sword")).toHaveLength(1);
  });

  test("successful direct equip retains its command selection and state-root identity without advancing", () => {
    const {control} = fixture(); select(control, "knight"); lastReady(control, "knight");
    control.mode = "weapons"; const root = control.state, before = snapshot(control), expected = structuredClone(control.state);
    const action = {type: "equip", unitId: "knight", itemInstanceId: "knight-steel-sword"} as const;
    expect(control.execute(action)).toEqual(performAction(expected, action));
    expect(control.state).toBe(root); expect(control.state).toEqual(expected);
    expect(snapshot(control)).toEqual({...before, state: expected});
    expect(control.state.phase).toBe("player");
  });

  test("combat objective victory and required-unit counter-death suppress automatic advancement", () => {
    for (const outcome of ["victory", "defeat"] as const) {
      const {control} = fixture();
      const actor = outcome === "victory" ? "knight" : "lord";
      if (outcome === "victory") {
        control.state.units.bandit.position = {x: 7, y: 6}; control.state.units.boss.position = {x: 2, y: 1};
        control.state.units.boss.stats.hp = 1;
      } else {
        control.state.units.knight.position = {x: 7, y: 6}; control.state.units.lord.position = {x: 1, y: 1};
        control.state.units.lord.stats.hp = 1;
      }
      control.state.rngState = 4;
      lastReady(control, actor); select(control, actor);
      control.chooseWeapon(outcome === "victory" ? "knight-armorslayer" : "lord-iron-sword");
      control.clickTile(control.state.units[outcome === "victory" ? "boss" : "bandit"].position);
      const expected = control.previewState(), target = control.targetId!;
      const result = performAction(expected, {type: "attack", attackerId: actor, defenderId: target});
      expect(evaluateObjective(expected)[outcome], JSON.stringify({outcome, result})).toBeTruthy();
      expect(control.confirmCombat()).toEqual(result); expect(control.state).toEqual(expected);
      expect(control.mode).toBe("idle"); expect(control.state.phase).toBe("player"); expect(control.finished).toBe(true);
    }
  });

  test("promotion retains full guarded intent on history failure and the legacy replacement contract on success", () => {
    const context = createPromotionTrialsContext("wounded"), control = new BattleController(() => createPromotionTrialsState("wounded"), context);
    lastReady(control, "candidate"); select(control, "candidate"); control.mode = "items"; control.beginPromotion("seal");
    control.state.log = Array.from({length: 4999}, (_, i) => `History ${i}`);
    const before = snapshot(control), root = control.state;
    expect(() => control.confirmPromotion()).toThrow("Invalid original battle history"); expectUnchanged(control, before, root);
    control.state.log.pop(); const rng = control.state.rngState, result = control.confirmPromotion();
    expect(control.state).not.toBe(root); expect(control.state.progression!.operationSequence).toBe(1);
    expect(control.state.rngState).toBe(rng); expect(control.state.phase).toBe("enemy"); expect(result.promotionEvents).toHaveLength(1);
    const committed = snapshot(control); result.promotionEvents![0].after.actor.stats.hp = 1;
    expect(() => control.confirmPromotion()).toThrow(); expect(snapshot(control)).toEqual(committed);
  });

  test("explicit End Turn and empty enemyStep retain their existing atomic root-preserving path", () => {
    const control = new BattleController(createReferenceScenario); control.inspectedId = "knight";
    control.state.units.bandit.statuses = [{type: "poison", turns: 2}];
    const before = snapshot(control), root = control.state;
    expect(() => control.endPhase()).toThrow("Status timing has not been validated"); expectUnchanged(control, before, root);
    control.state.units.bandit.statuses = []; control.endPhase(); expect(control.state).toBe(root);
    for (const unit of availableUnits(control.state)) unit.hasActed = true;
    control.state.units.knight.statuses = [{type: "poison", turns: 2}];
    const enemy = snapshot(control);
    expect(() => control.enemyStep()).toThrow("Status timing has not been validated"); expectUnchanged(control, enemy, root);
    control.state.units.knight.statuses = []; expect(control.enemyStep()).toEqual([]);
    expect(control.state).toBe(root); expect(control.state.turn).toBe(2); expect(control.state.phase).toBe("player");
  });
});
