import { describe, expect, test } from "vitest";
import { createReferenceScenario } from "../../src/content/referenceScenario";
import { createCompanyTrialsContext, createCompanyTrialsState } from "../../src/content/companyTrials";
import { advancePhase, advancePhaseDetailed } from "../../src/rules/phases";
import type { PhaseReceiptV1 } from "../../src/rules/phaseReceipt";
import { evaluateObjective } from "../../src/rules/objectives";
import { validateRuntimeProgression } from "../../src/rules/progression/runtime";
import { isOnMap, terrainAt } from "../../src/rules/stats";
import type { GameState, Phase } from "../../src/rules/types";

// Frozen pre-receipt algorithm, independent of both new public entry points.
function legacyPhase(state: GameState) {
  if (Object.keys(evaluateObjective(state)).length) throw new Error("The battle is finished");
  if (state.activation) throw new Error("Finish or cancel the active unit first");
  const draft = structuredClone(state), phases: Phase[] = ["player", "enemy", "npc"];
  do {
    draft.phase = phases[(phases.indexOf(draft.phase) + 1) % phases.length];
    if (draft.phase === "player") draft.turn += 1;
  } while (draft.phase !== "player" && !Object.values(draft.units).some(unit => unit.faction === draft.phase && isOnMap(unit)));
  for (const unit of Object.values(draft.units)) if (unit.faction === draft.phase) unit.hasActed = false;
  const units = Object.values(draft.units).filter(unit => unit.faction === draft.phase && isOnMap(unit));
  if (units.some(unit => unit.statuses.length)) throw new Error("Status timing has not been validated");
  for (const unit of units) unit.stats.hp = Math.min(unit.stats.maxHp, unit.stats.hp + Math.floor(unit.stats.maxHp * terrainAt(draft, unit.position).healPercent / 100));
  draft.log.push(`Turn ${draft.turn}: ${draft.phase} phase.`);
  Object.assign(state, draft);
}

function expectRejected(state: GameState, message: string, context?: ReturnType<typeof createCompanyTrialsContext>) {
  const before = structuredClone(state), units = state.units;
  let receipt: PhaseReceiptV1 | undefined;
  expect(() => { receipt = advancePhaseDetailed(state, context); }).toThrow(message);
  expect(receipt).toBeUndefined();
  expect(state).toEqual(before); expect(JSON.stringify(state)).toBe(JSON.stringify(before));
  expect(state.units).toBe(units);
}

describe("detached committed phase receipts", () => {
  for (const phase of ["player", "enemy", "npc"] as const) for (const npc of [false, true]) {
    test(`${phase} transition, NPC ${npc ? "present" : "absent"}: legacy state bytes and void return stay identical`, () => {
      const state = createReferenceScenario(); state.phase = phase;
      if (npc) state.units.flier.faction = "npc";
      for (const unit of Object.values(state.units)) unit.hasActed = true;
      state.units.knight.position = {x: 0, y: 4}; state.units.knight.stats.hp = 10;
      const legacy = structuredClone(state), wrapper = structuredClone(state), root = state;
      legacyPhase(legacy);
      expect(advancePhase(wrapper)).toBeUndefined();
      const receipt = advancePhaseDetailed(state);
      expect(state).toBe(root); expect(JSON.stringify(state)).toBe(JSON.stringify(legacy));
      expect(JSON.stringify(wrapper)).toBe(JSON.stringify(legacy));
      expect(receipt.exiting).toEqual({phase, turn: 1});
      expect(receipt.entering).toEqual({phase: state.phase, turn: state.turn});
      expect(receipt.rngBefore).toBe(7); expect(receipt.rngAfter).toBe(7); expect(receipt.randomSource).toBe("none");
      expect(receipt.logEntries).toEqual([`Turn ${state.turn}: ${state.phase} phase.`]);
      expect(state).not.toHaveProperty("phaseReceipts");
    });
  }

  test("records actual insertion-order refresh then heals, with full and zero/clamped healing facts", () => {
    const state = createReferenceScenario();
    // Deliberately unlike alphabetical or source-slot order.
    const {armor, boss, bandit, ...others} = state.units;
    state.units = {armor, boss, bandit, ...others};
    for (const unit of [armor, boss, bandit]) {
      unit.hasActed = true;
      state.map.tiles[unit.position.y][unit.position.x].terrainId = "fort";
    }
    armor.stats.hp = 23; bandit.stats.hp = 10;
    const before = structuredClone(state), receipt = advancePhaseDetailed(state);
    expect(receipt.effects.map(effect => `${effect.kind}:${effect.unitId}`)).toEqual([
      "refresh:armor", "refresh:boss", "refresh:bandit", "terrain-heal:armor", "terrain-heal:boss", "terrain-heal:bandit"
    ]);
    expect(receipt.effects.slice(3)).toEqual([
      {kind: "terrain-heal", unitId: "armor", terrainId: "fort", position: armor.position, maxHp: 24, healPercent: 20, amount: 4, hpBefore: 23, hpAfter: 24, effectiveHealing: 1},
      {kind: "terrain-heal", unitId: "boss", terrainId: "fort", position: boss.position, maxHp: 28, healPercent: 20, amount: 5, hpBefore: 28, hpAfter: 28, effectiveHealing: 0},
      {kind: "terrain-heal", unitId: "bandit", terrainId: "fort", position: bandit.position, maxHp: 22, healPercent: 20, amount: 4, hpBefore: 10, hpAfter: 14, effectiveHealing: 4}
    ]);
    for (const id of ["armor", "boss", "bandit"]) expect(receipt.units[id]).toEqual({before: before.units[id], after: state.units[id]});
    expect(state.log).toEqual(["Turn 1: enemy phase."]);
  });

  test("zero assignments are recorded but unchanged units are not claimed as changed", () => {
    const state = createReferenceScenario();
    for (const row of state.map.tiles) for (const tile of row) tile.terrainId = "plains";
    const receipt = advancePhaseDetailed(state);
    expect(receipt.units).toEqual({});
    expect(receipt.effects.filter(effect => effect.kind === "refresh")).toHaveLength(3);
    const heals = receipt.effects.filter(effect => effect.kind === "terrain-heal");
    expect(heals).toHaveLength(3);
    for (const heal of heals) expect(heal).toMatchObject({amount: 0, effectiveHealing: 0, hpBefore: heal.hpAfter});
  });

  test("preserves refresh of off-map units, on-map-only healing, and existing hidden eligibility", () => {
    const state = createReferenceScenario();
    state.units.bandit.stats.hp = 0; state.units.bandit.defeated = true;
    state.units.armor.carriedBy = "boss"; state.units.boss.rescuedUnitId = "armor";
    state.units.boss.hidden = true;
    for (const id of ["bandit", "armor", "boss"]) state.units[id].hasActed = true;
    const legacy = structuredClone(state); legacyPhase(legacy);
    const receipt = advancePhaseDetailed(state);
    expect(state).toEqual(legacy);
    expect(receipt.effects.filter(effect => effect.kind === "refresh").map(effect => effect.unitId)).toEqual(["bandit", "armor", "boss"]);
    expect(receipt.effects.filter(effect => effect.kind === "terrain-heal").map(effect => effect.unitId)).toEqual(["boss"]);
  });

  test("records both skipped factions, no invented skipped-faction effects, and the uncapped legacy increment", () => {
    const state = createReferenceScenario(); state.objective = {type: "seize", tile: {x: 0, y: 0}};
    state.turn = 999;
    for (const unit of Object.values(state.units)) if (unit.faction === "enemy") { unit.stats.hp = 0; unit.defeated = true; }
    const receipt = advancePhaseDetailed(state);
    expect(receipt.skippedPhases).toEqual(["enemy", "npc"]);
    expect(receipt.entering).toEqual({phase: "player", turn: 1000});
    expect(receipt.effects.every(effect => state.units[effect.unitId].faction === "player")).toBe(true);
  });

  test("an entering NPC phase has its own effects and does not increment the turn", () => {
    const state = createReferenceScenario(); state.phase = "enemy"; state.units.flier.faction = "npc"; state.units.flier.hasActed = true;
    const receipt = advancePhaseDetailed(state);
    expect(receipt.skippedPhases).toEqual([]); expect(receipt.entering).toEqual({phase: "npc", turn: 1});
    expect(receipt.effects.map(effect => effect.unitId)).toEqual(["flier", "flier"]);
  });

  test("objective outcome is recorded after the existing turn change, without extra phase advancement", () => {
    const state = createReferenceScenario(); state.phase = "enemy"; state.objective = {type: "defend", turns: 1};
    const receipt = advancePhaseDetailed(state);
    expect(receipt.outcomeBefore).toEqual({}); expect(receipt.outcomeAfter).toEqual({victory: "defend"});
    expect(receipt.skippedPhases).toEqual(["npc"]); expect(state.turn).toBe(2);
    expectRejected(state, "The battle is finished");
  });

  test("receipt, live state and captured before values share no nested objects in either direction", () => {
    const state = createReferenceScenario(); state.units.bandit.hasActed = true; state.units.bandit.stats.hp = 10;
    state.map.tiles[1][2].terrainId = "fort";
    const receipt = advancePhaseDetailed(state), saved = structuredClone(state), savedReceipt = structuredClone(receipt);
    state.units.bandit.stats.hp = 1; state.units.bandit.inventory.length = 0; state.log.length = 0;
    expect(receipt).toEqual(savedReceipt);
    Object.assign(state, saved);
    receipt.units.bandit.before.position.x = 99; receipt.units.bandit.after.stats.hp = 99;
    receipt.units.bandit.after.inventory.length = 0; receipt.logEntries[0] = "changed";
    const heal = receipt.effects.find(effect => effect.kind === "terrain-heal")!;
    if (heal.kind === "terrain-heal") heal.position.x = 99;
    receipt.entering.turn = 99; receipt.outcomeAfter.defeat = "changed";
    expect(state).toEqual(saved);
  });

  test("unsupported entering status emits no receipt and preserves all state", () => {
    const state = createReferenceScenario(); state.units.bandit.hasActed = true;
    state.units.boss.statuses = [{type: "poison", turns: 2}];
    expectRejected(state, "Status timing has not been validated");
    state.units.boss.statuses = [];
    expect(advancePhaseDetailed(state).logEntries).toEqual(["Turn 1: enemy phase."]);
  });

  test("a late terrain lookup failure exposes no earlier refresh/heal facts or state", () => {
    const state = createReferenceScenario();
    state.units.bandit.stats.hp = 10; state.map.tiles[1][2].terrainId = "fort";
    state.map.tiles[state.units.boss.position.y][state.units.boss.position.x].terrainId = "missing";
    for (const unit of Object.values(state.units)) unit.hasActed = true;
    const before = structuredClone(state);
    let receipt: PhaseReceiptV1 | undefined;
    expect(() => { receipt = advancePhaseDetailed(state); }).toThrow();
    expect(receipt).toBeUndefined(); expect(state).toEqual(before);
  });

  test("activation and terminal guards remain atomic", () => {
    const state = createReferenceScenario();
    state.activation = {unitId: "knight", origin: {...state.units.knight.position}, movementSpent: 0, committed: false};
    expectRejected(state, "Finish or cancel the active unit first");
    state.activation = undefined; state.units.lord.stats.hp = 0;
    expectRejected(state, "The battle is finished");
  });

  test("post-log progression validation rejects without receipt, refresh or healing publication", () => {
    const state = createCompanyTrialsState(), context = createCompanyTrialsContext();
    state.log = Array.from({length: 5000}, (_, index) => `History ${index}`);
    state.units.boss.stats.hp = 10; state.units.boss.hasActed = true;
    expect(() => validateRuntimeProgression(state, context)).not.toThrow();
    expectRejected(state, "Invalid original battle history", context);
    state.log.pop();
    const beforeProgression = structuredClone(state.progression), receipt = advancePhaseDetailed(state, context);
    expect(state.log).toHaveLength(5000); expect(state.progression).toEqual(beforeProgression);
    expect(receipt.logEntries).toHaveLength(1); expect(receipt.rngAfter).toBe(receipt.rngBefore);
  });
});
