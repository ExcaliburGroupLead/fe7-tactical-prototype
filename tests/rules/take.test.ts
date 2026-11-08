import { describe, expect, test } from "vitest";
import extended from "../../docs/reference/fe7-us-extended-observations.json";
import { BattleController } from "../../src/battleController";
import { createReferenceScenario } from "../../src/content/referenceScenario";
import { actionError, performAction } from "../../src/rules/actions";
import { reachableTiles } from "../../src/rules/movement";
import { canTake, getEffectiveStats } from "../../src/rules/stats";
import type { GameState } from "../../src/rules/types";

/** Abstract equivalent of the observed receiver/donor/passenger relationship;
 * it does not claim these original fixture names were the observed ROM cast. */
function takeFixture(): GameState {
  const state = createReferenceScenario();
  for (const row of state.map.tiles) for (const tile of row) tile.terrainId = "plains";
  state.units.cavalier.position = { x: 1, y: 5 }; state.units.cavalier.stats.mov = 8;
  state.units.knight.position = { x: 3, y: 4 }; state.units.knight.rescuedUnitId = "lord";
  state.units.lord.carriedBy = "knight"; state.units.lord.position = { x: 3, y: 4 };
  return state;
}
function movedReceiver(): BattleController {
  const controller = new BattleController(takeFixture);
  controller.clickTile({ x: 1, y: 5 }); controller.clickTile({ x: 3, y: 5 });
  return controller;
}
function confirmTake(controller: BattleController) {
  controller.beginSupport("take"); controller.clickTile(controller.state.units.knight.position);
  return controller.confirmSupport();
}
function observed(id: string) {
  const record = extended.checks.find(check => check.id === id);
  if (!record?.passed) throw new Error(`Missing reference observation ${id}`);
  return record.expected;
}

describe("Take's positively observed transfer and continuation", () => {
  test("EXT-TAKE-01: transfer changes reciprocal links and retains ordinary commands", () => {
    const control = movedReceiver();
    expect(confirmTake(control)).toEqual({ kind: "none" });
    const ids: Record<string, number> = { lord: 1, cavalier: 3 };
    expect({ ended: control.state.units.cavalier.hasActed, canto: Boolean(control.state.activation?.canto),
      passenger: ids[control.state.units.cavalier.rescuedUnitId!],
      oldCarrierPassenger: control.state.units.knight.rescuedUnitId ? -1 : 0,
      passengerCarrier: ids[control.state.units.lord.carriedBy!] }).toEqual(observed("EXT-TAKE-01-retains-command"));
    expect(control.mode).toBe("command"); expect(control.selectedId).toBe("cavalier");
    expect(control.state.activation?.committed).toBe(true);
  });

  test("EXT-TAKE-02: rider Back enters Canto instead of undoing the transfer", () => {
    const control = movedReceiver(); confirmTake(control); control.cancel();
    expect({ ended: control.state.units.cavalier.hasActed, canto: Boolean(control.state.activation?.canto) }).toEqual(observed("EXT-TAKE-02-back-canto"));
    expect(control.mode).toBe("canto"); expect(control.state.units.lord.carriedBy).toBe("cavalier");
  });

  test.each([false, true])("confirmed transfer preserves donor acted=%s and resources, but relocates and ends its passenger", acted => {
    const control = movedReceiver();
    control.state.units.knight.hasActed = acted; control.state.units.lord.hasActed = acted;
    const donor = structuredClone(control.state.units.knight), passenger = structuredClone(control.state.units.lord);
    confirmTake(control);
    expect(control.state.units.knight).toEqual({ ...donor, rescuedUnitId: undefined });
    expect(control.state.units.lord).toEqual({ ...passenger, carriedBy: "cavalier", position: { ...control.state.units.cavalier.position }, hasActed: true });
  });

});

describe("Take shared-controller infrastructure", () => {
  test("selection and layered cancel leave the uncommitted state and RNG untouched", () => {
    const control = movedReceiver(), moved = structuredClone(control.state);
    control.beginSupport("take"); expect(control.mode).toBe("take-target");
    control.clickTile(control.state.units.knight.position); expect(control.mode).toBe("take-confirm");
    expect(control.state).toEqual(moved);
    control.cancel(); expect(control.mode).toBe("take-target"); expect(control.targetId).toBeUndefined();
    control.cancel(); expect(control.mode).toBe("command"); expect(control.state).toEqual(moved);
    control.cancel(); expect(control.mode).toBe("move");
    expect(control.state.units.cavalier.position).toEqual({ x: 1, y: 5 });
    expect(control.state.units.lord.carriedBy).toBe("knight");
    expect(control.state.rngState).toBe(moved.rngState);
  });

  test("Take, pure queries and confirmations consume no RNG or inventory uses", () => {
    const control = movedReceiver(), before = structuredClone(control.state);
    for (let i = 0; i < 4; i++) {
      expect(canTake(control.state, "cavalier", "knight")).toBe(true);
      expect(actionError(control.state, { type: "take", unitId: "cavalier", targetId: "knight" })).toBeUndefined();
      expect(control.alliedTargets("take")).toContain("knight");
    }
    expect(control.state).toEqual(before);
    confirmTake(control);
    expect(control.state.rngState).toBe(before.rngState);
    expect(control.state.itemInstances).toEqual(before.itemInstances);
    for (const id of Object.keys(before.units)) expect(control.state.units[id].inventory).toEqual(before.units[id].inventory);
    const committed = structuredClone(control.state);
    expect(() => control.confirmSupport()).toThrow(/No support/); expect(control.state).toEqual(committed);
  });

  test("invalidated donor selection rejects atomically without dropping the pending confirmation", () => {
    const control = movedReceiver(); control.beginSupport("take"); control.clickTile(control.state.units.knight.position);
    control.state.units.knight.position = { x: 7, y: 0 }; const before = structuredClone(control.state);
    expect(() => control.confirmSupport()).toThrow(/no longer eligible/);
    expect(control.state).toEqual(before); expect(control.mode).toBe("take-confirm"); expect(control.targetId).toBe("knight");
  });

  test("existing Canto path retains budget and transfer through Back, exact movement and Wait", () => {
    const control = movedReceiver(); confirmTake(control); control.cancel();
    expect(control.state.activation?.movementSpent).toBe(2);
    expect(reachableTiles(control.state, "cavalier").get("7,3")?.cost).toBe(6);
    expect(reachableTiles(control.state, "cavalier").has("7,2")).toBe(false);
    const anchor = structuredClone(control.state);
    expect(() => control.clickTile({ x: 7, y: 2 })).toThrow(); expect(control.state).toEqual(anchor);
    control.clickTile({ x: 7, y: 3 }); control.cancel(); expect(control.state).toEqual(anchor);
    control.clickTile({ x: 7, y: 3 }); control.execute({ type: "wait", unitId: "cavalier" });
    expect(control.state.units.cavalier.hasActed).toBe(true); expect(control.state.units.lord.carriedBy).toBe("cavalier");
    expect(control.state.activation).toBeUndefined();
  });

  test("the transfer changes effective carrier stats only through existing carrying links", () => {
    const control = movedReceiver(); const raw = Object.fromEntries(Object.entries(control.state.units).map(([id, unit]) => [id, structuredClone(unit.stats)]));
    const beforeDonor = getEffectiveStats(control.state, "knight"), beforeReceiver = getEffectiveStats(control.state, "cavalier");
    confirmTake(control);
    expect(getEffectiveStats(control.state, "knight").spd).toBe(raw.knight.spd);
    expect(getEffectiveStats(control.state, "knight").spd).toBeGreaterThan(beforeDonor.spd);
    expect(getEffectiveStats(control.state, "cavalier").spd).toBe(Math.floor(beforeReceiver.spd / 2));
    expect(Object.fromEntries(Object.entries(control.state.units).map(([id, unit]) => [id, unit.stats]))).toEqual(raw);
  });

  test("direct shared action and controller confirmation produce identical committed state", () => {
    const control = movedReceiver(), direct = structuredClone(control.state);
    const result = performAction(direct, { type: "take", unitId: "cavalier", targetId: "knight" });
    expect(confirmTake(control)).toEqual(result); expect(control.state).toEqual(direct);
    performAction(direct, { type: "finish-command", unitId: "cavalier" }); control.cancel();
    expect(control.state).toEqual(direct); expect(control.mode).toBe("canto");
  });
});

// These are the approved bounded extension of existing Rescue/command rules.
// They are regression specifications, not additional FE7 ROM observations.
describe("Take's inherited provisional eligibility and continuation", () => {
  test.each([false, true])("unobserved NPC passenger preserves position and acted=%s", acted => {
    const control = movedReceiver();
    control.state.units.lord.faction = "npc";
    control.state.units.lord.hasActed = acted;
    const passenger = structuredClone(control.state.units.lord);
    const donor = structuredClone(control.state.units.knight);
    const direct = structuredClone(control.state);
    expect(canTake(control.state, "cavalier", "knight")).toBe(true);
    performAction(direct, { type: "take", unitId: "cavalier", targetId: "knight" });
    confirmTake(control);
    expect(control.state).toEqual(direct);
    expect(control.state.units.lord).toEqual({ ...passenger, carriedBy: "cavalier" });
    expect(control.state.units.knight).toEqual({ ...donor, rescuedUnitId: undefined });
  });

  test("receiver Aid exactly passenger CON is allowed and one below is rejected", () => {
    const control = movedReceiver();
    const aid = 25 - control.state.units.cavalier.stats.con;
    control.state.units.lord.stats.con = aid;
    expect(canTake(control.state, "cavalier", "knight")).toBe(true);
    expect(actionError(control.state, { type: "take", unitId: "cavalier", targetId: "knight" })).toBeUndefined();
    control.state.units.lord.stats.con++;
    const before = structuredClone(control.state);
    expect(canTake(control.state, "cavalier", "knight")).toBe(false);
    expect(control.alliedTargets("take")).toEqual([]);
    expect(() => performAction(control.state, { type: "take", unitId: "cavalier", targetId: "knight" })).toThrow(/cannot take/);
    expect(control.state).toEqual(before);
  });

  const invalidRelationships: [string, (state: GameState) => void][] = [
    ["empty donor", state => { state.units.knight.rescuedUnitId = undefined; }],
    ["missing donor", state => { delete state.units.knight; }],
    ["missing passenger", state => { state.units.knight.rescuedUnitId = "absent"; }],
    ["inconsistent passenger link", state => { state.units.lord.carriedBy = "archer"; }],
    ["receiver already carrying", state => { state.units.cavalier.rescuedUnitId = "archer"; }],
    ["receiver is carried", state => { state.units.cavalier.carriedBy = "archer"; }],
    ["donor is carried", state => { state.units.knight.carriedBy = "archer"; }],
    ["passenger is a carrier", state => { state.units.lord.rescuedUnitId = "archer"; }],
    ["enemy donor", state => { state.units.knight.faction = "enemy"; }],
    ["neutral donor", state => { state.units.knight.faction = "neutral"; }],
    ["enemy passenger", state => { state.units.lord.faction = "enemy"; }],
    ["neutral passenger", state => { state.units.lord.faction = "neutral"; }],
    ["dead donor", state => { state.units.knight.stats.hp = 0; }],
    ["dead passenger", state => { state.units.lord.stats.hp = 0; }]
  ];
  test.each(invalidRelationships)("%s rejects without changing state", (_label, invalidate) => {
    const control = movedReceiver(); invalidate(control.state);
    const before = structuredClone(control.state);
    expect(canTake(control.state, "cavalier", "knight")).toBe(false);
    expect(actionError(control.state, { type: "take", unitId: "cavalier", targetId: "knight" })).toBeTypeOf("string");
    expect(() => performAction(control.state, { type: "take", unitId: "cavalier", targetId: "knight" })).toThrow();
    expect(control.state).toEqual(before);
  });

  test("full action validation adds adjacency and actor controls to the capacity query", () => {
    const control = movedReceiver();
    control.state.units.knight.position = { x: 4, y: 4 };
    expect(canTake(control.state, "cavalier", "knight")).toBe(true);
    expect(actionError(control.state, { type: "take", unitId: "cavalier", targetId: "knight" })).toMatch(/not adjacent/);
    control.state.units.knight.position = { x: 3, y: 4 };
    control.state.units.cavalier.hasActed = true;
    expect(actionError(control.state, { type: "take", unitId: "cavalier", targetId: "knight" })).toMatch(/cannot act/);
    control.state.units.cavalier.hasActed = false; control.state.phase = "enemy";
    expect(actionError(control.state, { type: "take", unitId: "cavalier", targetId: "knight" })).toMatch(/cannot act/);
  });


  test.each(["foot", "exhausted rider"])("%s retains commands until Back ends the action", kind => {
    const control = movedReceiver();
    if (kind === "foot") control.state.units.cavalier.classId = "armor";
    else control.state.units.cavalier.stats.mov = control.state.activation!.movementSpent;
    const direct = structuredClone(control.state);
    performAction(direct, { type: "take", unitId: "cavalier", targetId: "knight" }); confirmTake(control);
    expect(control.state).toEqual(direct); expect(control.mode).toBe("command");
    expect(control.state.units.cavalier.hasActed).toBe(false); expect(control.state.activation?.canto).toBeUndefined();
    performAction(direct, { type: "finish-command", unitId: "cavalier" }); control.cancel();
    expect(control.state).toEqual(direct); expect(control.mode).toBe("idle");
    expect(control.state.units.cavalier.hasActed).toBe(true); expect(control.state.units.lord.carriedBy).toBe("cavalier");
  });

  test("Take then existing Drop clears links, ends the passenger and starts rider Canto", () => {
    const control = movedReceiver(); confirmTake(control);
    const direct = structuredClone(control.state);
    control.beginSupport("drop"); control.clickTile({ x: 4, y: 5 });
    const selected = structuredClone(control.state); control.cancel();
    expect(control.mode).toBe("drop-target"); expect(control.state).toEqual(selected);
    control.clickTile({ x: 4, y: 5 }); control.confirmSupport();
    performAction(direct, { type: "drop", unitId: "cavalier", to: { x: 4, y: 5 } });
    expect(control.state).toEqual(direct); expect(control.mode).toBe("canto");
    expect(control.state.units.cavalier.rescuedUnitId).toBeUndefined(); expect(control.state.units.lord.carriedBy).toBeUndefined();
    expect(control.state.units.lord.position).toEqual({ x: 4, y: 5 }); expect(control.state.units.lord.hasActed).toBe(true);
    const before = structuredClone(control.state);
    expect(() => performAction(control.state, { type: "take", unitId: "cavalier", targetId: "knight" })).toThrow(/Canto/);
    expect(control.state).toEqual(before);
  });

  test("historical unmarked committed activations retain the previous Trade guard", () => {
    const control = movedReceiver();
    expect(control.alliedTargets("trade")).toContain("knight"); confirmTake(control);
    delete control.state.activation!.postTakeTrade;
    delete control.state.activation!.transferUsed;
    const before = structuredClone(control.state);
    expect(control.alliedTargets("trade")).toEqual([]);
    expect(() => control.beginSupport("trade")).toThrow(/No eligible trade/);
    expect(control.state).toEqual(before);
    // Existing Trade reducer does not share this UI cap. Keep that discrepancy
    // explicit until repeated Trade/transfer chains have an approved contract.
    expect(actionError(control.state, { type: "trade", unitId: "cavalier", targetId: "knight", unitSlot: 0, targetSlot: 0 })).toBeUndefined();
    expect(control.state).toEqual(before);
    expect(control.alliedTargets("take")).toEqual([]);
  });
});
