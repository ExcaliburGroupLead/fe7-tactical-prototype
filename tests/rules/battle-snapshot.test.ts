import { describe, expect, it } from "vitest";
import { BattleController } from "../../src/battleController";
import { createPlayableScenario } from "../../src/content/playableScenario";
import { createOriginalScenario } from "../../src/got-pov/originalCampaign";
import { reachableTiles } from "../../src/rules/movement";
import { restoreBattleController } from "../../src/battleSnapshotController";
import { committedBattleSnapshot, validateBattleSnapshot } from "../../src/rules/battleSnapshot";
import type { GameState } from "../../src/rules/types";

/** Independent authored scene profile, not an approved named-cast assignment. */
function authoredScene(): GameState {
  const state = createPlayableScenario();
  const actor = state.units.lord;
  state.units = { lord: actor };
  actor.name = "Practice climber";
  state.itemInstances = Object.fromEntries(actor.inventory.map(id => [id, state.itemInstances[id]]));
  state.objective = { type: "seize", tile: { x: 2, y: 5 } };
  state.log = ["Reach the marked tile and Seize."];
  return state;
}

describe("canonical fixed-content battle snapshots", () => {
  it.each([0, 1, 2])("preserves original trial %i's existing strict profile", stage => {
    const template = createOriginalScenario(stage);
    const control = new BattleController(() => structuredClone(template));
    control.clickTile(control.state.units.knight.position);
    control.clickTile([...reachableTiles(control.state, "knight").values()].find(tile => tile.canStop && tile.cost > 0)!.position);
    validateBattleSnapshot(control.state, template);
    const live = structuredClone(control.state);
    const saved = committedBattleSnapshot(control.state);
    validateBattleSnapshot(saved, template);
    expect(saved.units.knight.position).toEqual(template.units.knight.position);
    expect(saved.activation).toBeUndefined();
    expect(control.state).toEqual(live);
    expect(saved.rngState).toBe(live.rngState);
  });

  it("supports an independently registered authored scene and canonical Seize completion", () => {
    const template = authoredScene(), control = new BattleController(authoredScene);
    validateBattleSnapshot(control.state, template);
    control.clickTile(control.state.units.lord.position);
    control.clickTile({ x: 2, y: 5 });
    const live = structuredClone(control.state);
    expect(committedBattleSnapshot(live).units.lord.position).toEqual(template.units.lord.position);
    expect(control.execute({ type: "seize", unitId: "lord" })).toEqual({ kind: "objective", victory: "seize" });
    expect(control.finished).toBe(true);
    validateBattleSnapshot(control.state, template);
    const saved = JSON.parse(JSON.stringify(committedBattleSnapshot(control.state)));
    validateBattleSnapshot(saved, template);
    expect(saved).toEqual(control.state);
    expect(saved.victoryAchieved).toBe("seize");
  });

  it("restores the same canonical command and Canto state across scene hosts", () => {
    const factory = createPlayableScenario, control = new BattleController(factory);
    control.clickTile(control.state.units.cavalier.position);
    control.clickTile(control.state.units.cavalier.position);
    control.beginSupport("trade"); control.clickTile(control.state.units.archer.position);
    control.chooseTradeSlot(0); control.chooseTradeSlot(1); control.confirmSupport();
    const raw = structuredClone(control.state);
    const restored = restoreBattleController(raw, factory);
    expect(restored.mode).toBe("command"); expect(restored.selectedId).toBe("cavalier");
    expect(restored.state).toEqual(raw);
    restored.cancel(); expect(restored.mode).toBe("canto");
    const anchor = structuredClone(restored.state);
    restored.clickTile({ x: 4, y: 6 });
    const live = structuredClone(restored.state);
    const resumed = restoreBattleController(restored.state, factory);
    expect(resumed.mode).toBe("canto"); expect(resumed.state).toEqual(anchor);
    expect(restored.state).toEqual(live);
    resumed.clickTile({ x: 4, y: 6 }); resumed.execute({ type: "wait", unitId: "cavalier" });
    expect(resumed.state.units.cavalier.hasActed).toBe(true);
  });

  it("does not add class eligibility rules absent from the canonical Seize action", () => {
    const template = authoredScene();
    template.units.lord.classId = "mercenary";
    const control = new BattleController(() => structuredClone(template));
    control.clickTile(control.state.units.lord.position); control.clickTile({ x: 2, y: 5 });
    control.execute({ type: "seize", unitId: "lord" });
    expect(() => validateBattleSnapshot(control.state, template)).not.toThrow();
  });

  it.each([
    ["changed map", (state: GameState) => { state.map.tiles[0][0].terrainId = "forest"; }],
    ["changed class", (state: GameState) => { state.units.lord.classId = "cavalier"; }],
    ["changed base stats", (state: GameState) => { state.units.lord.stats.str++; }],
    ["changed identity", (state: GameState) => { state.units.lord.name = "Different"; }],
    ["unsupported status", (state: GameState) => { state.units.lord.statuses.push({ type: "poison", turns: 2 }); }],
    ["unsupported hidden flag", (state: GameState) => { state.units.lord.hidden = true; }],
    ["unknown inventory", (state: GameState) => { state.units.lord.inventory.push("foreign-item"); }],
    ["extra state fields", (state: GameState) => { Object.assign(state, { xp: 100 }); }],
    ["false seize completion", (state: GameState) => { state.victoryAchieved = "seize"; }],
    ["other explicit victory flag", (state: GameState) => { state.victoryAchieved = "rout"; }]
  ] as const)("rejects %s without mutating the saved input", (_name, corrupt) => {
    const template = authoredScene(), snapshot = structuredClone(template);
    corrupt(snapshot); const before = structuredClone(snapshot);
    expect(() => validateBattleSnapshot(snapshot, template)).toThrow();
    expect(snapshot).toEqual(before);
  });

  it("does not accept a Seize flag in the existing defeat-boss trials", () => {
    const template = createOriginalScenario(), snapshot = structuredClone(template);
    snapshot.victoryAchieved = "seize";
    expect(() => validateBattleSnapshot(snapshot, template)).toThrow();
  });

  it("validates rollback anchors before normalizing a caller's snapshot", () => {
    const template = createPlayableScenario(), control = new BattleController(() => structuredClone(template));
    control.clickTile(control.state.units.knight.position); control.clickTile({ x: 3, y: 4 });
    control.state.units.lord.position = { ...control.state.activation!.origin };
    const before = structuredClone(control.state);
    expect(() => validateBattleSnapshot(control.state, template)).toThrow(/rollback anchor/);
    expect(control.state).toEqual(before);
  });
});
