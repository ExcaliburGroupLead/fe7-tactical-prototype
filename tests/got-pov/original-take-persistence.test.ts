import { describe, expect, test } from "vitest";
import { BattleController } from "../../src/battleController";
import { validateBattleSnapshot } from "../../src/rules/battleSnapshot";
import { performAction } from "../../src/rules/actions";
import { createOriginalController, createOriginalScenario, loadOriginalCampaign, saveOriginalCampaign, updateOriginalBattle, type OriginalCampaign } from "../../src/got-pov/originalCampaign";
import type { SaveStorage } from "../../src/got-pov/persistence";

function campaignFixture(stageIndex: number): OriginalCampaign {
  const battle = createOriginalScenario(stageIndex);
  return { schemaVersion: 1, gameId: "got-original", stageIndex, screen: "battle", battle, checkpoint: structuredClone(battle) };
}
function saveAndLoad(campaign: OriginalCampaign): OriginalCampaign {
  const values = new Map<string, string>();
  const storage: SaveStorage = { getItem: key => values.get(key) ?? null, setItem: (key, raw) => { values.set(key, raw); }, removeItem: key => { values.delete(key); } };
  expect(saveOriginalCampaign(storage, campaign)).toEqual({ ok: true });
  const beforeRead = [...values.entries()];
  const loaded = loadOriginalCampaign(storage); expect(loaded.status).toBe("valid");
  expect([...values.entries()], "loading cannot normalize or rewrite raw bytes").toEqual(beforeRead);
  if (loaded.status !== "valid") throw new Error("Expected valid canonical save");
  return loaded.state;
}
function prepareReceiver(control: BattleController) {
  // Existing original Rescue creates the input carrying relationship. This
  // tests serialization/entry parity, not a fresh FE7 observation of this chain.
  control.clickTile(control.state.units.knight.position); control.clickTile({ x: 2, y: 5 });
  control.beginSupport("rescue"); control.clickTile(control.state.units.lord.position); control.confirmSupport();
  control.clickTile(control.state.units.cavalier.position); control.clickTile({ x: 3, y: 5 });
}

describe("canonical Take snapshot infrastructure", () => {
  test.each([0, 1])("trial %i saves preview rollback, committed Take and Canto anchors without a new schema", stage => {
    const campaign = campaignFixture(stage), direct = new BattleController(() => createOriginalScenario(stage)), wrapped = createOriginalController(campaign);
    prepareReceiver(direct); prepareReceiver(wrapped);
    expect(wrapped.state).toEqual(direct.state);
    const afterRescue = updateOriginalBattle(campaign, wrapped.state);
    const beforeTransfer = structuredClone(wrapped.state);
    wrapped.beginSupport("take"); wrapped.clickTile(wrapped.state.units.knight.position);
    expect(wrapped.mode).toBe("take-confirm");
    const previewSave = saveAndLoad(updateOriginalBattle(afterRescue, wrapped.state));
    expect(previewSave.battle.units.lord.carriedBy).toBe("knight");
    expect(previewSave.battle.units.cavalier.position).toEqual(campaign.checkpoint.units.cavalier.position);
    expect(previewSave.battle.activation).toBeUndefined();
    expect(wrapped.state).toEqual(beforeTransfer);

    performAction(direct.state, { type: "take", unitId: "cavalier", targetId: "knight" }); wrapped.confirmSupport();
    expect(wrapped.state).toEqual(direct.state);
    const committedSave = saveAndLoad(updateOriginalBattle(afterRescue, wrapped.state));
    expect(committedSave.schemaVersion).toBe(1);
    expect(committedSave.battle.units.knight.rescuedUnitId).toBeUndefined();
    expect(committedSave.battle.units.cavalier.rescuedUnitId).toBe("lord");
    expect(committedSave.battle.units.lord.carriedBy).toBe("cavalier");
    expect(committedSave.battle.units.lord.position).toEqual(beforeTransfer.units.cavalier.position);
    expect(committedSave.battle.units.lord.hasActed).toBe(true);
    expect(committedSave.battle.units.knight.hasActed).toBe(beforeTransfer.units.knight.hasActed);
    expect(committedSave.battle.rngState).toBe(beforeTransfer.rngState);
    expect(committedSave.battle.itemInstances).toEqual(beforeTransfer.itemInstances);
    const restored = createOriginalController(committedSave);
    expect(restored.mode).toBe("command"); expect(restored.selectedId).toBe("cavalier");
    expect(restored.state).toEqual(wrapped.state);

    performAction(direct.state, { type: "finish-command", unitId: "cavalier" }); restored.cancel();
    expect(restored.mode).toBe("canto"); expect(restored.state).toEqual(direct.state);
    const anchor = structuredClone(restored.state);
    restored.clickTile({ x: 4, y: 5 });
    const cantoSave = saveAndLoad(updateOriginalBattle(committedSave, restored.state));
    expect(cantoSave.battle).toEqual(anchor);
    expect(cantoSave.battle.units.lord.position).toEqual(committedSave.battle.units.lord.position);
    expect(cantoSave.battle.units.lord.hasActed).toBe(true);
    expect(restored.state.units.cavalier.position).toEqual({ x: 4, y: 5 });
    const again = createOriginalController(cantoSave); expect(again.mode).toBe("canto");
    again.clickTile({ x: 4, y: 5 }); again.execute({ type: "wait", unitId: "cavalier" });
    performAction(direct.state, { type: "move", unitId: "cavalier", to: { x: 4, y: 5 } }); performAction(direct.state, { type: "wait", unitId: "cavalier" });
    expect(again.state).toEqual(direct.state);
    expect(saveAndLoad(updateOriginalBattle(cantoSave, again.state)).battle).toEqual(again.state);
  });

  test.each([0, 1])("trial %i keeps the inherited Take-to-Drop result and remaining Canto on repeated load", stage => {
    const campaign = campaignFixture(stage), control = createOriginalController(campaign);
    prepareReceiver(control); control.beginSupport("take"); control.clickTile(control.state.units.knight.position); control.confirmSupport();
    const taken = saveAndLoad(updateOriginalBattle(campaign, control.state));
    const restored = createOriginalController(taken);
    restored.beginSupport("drop"); restored.clickTile({ x: 4, y: 5 }); restored.confirmSupport();
    expect(restored.mode).toBe("canto");
    const dropped = saveAndLoad(updateOriginalBattle(taken, restored.state));
    expect(dropped.battle.units.lord.position).toEqual({ x: 4, y: 5 });
    expect(dropped.battle.units.lord.hasActed).toBe(true);
    expect(dropped.battle.units.lord.carriedBy).toBeUndefined();
    expect(dropped.battle.units.cavalier.rescuedUnitId).toBeUndefined();
    expect(dropped.battle.activation?.movementSpent).toBe(taken.battle.activation?.movementSpent);
    const again = createOriginalController(saveAndLoad(dropped));
    expect(again.mode).toBe("canto"); expect(again.state).toEqual(restored.state);
    expect(() => again.confirmSupport()).toThrow(/No support/);
    again.execute({ type: "wait", unitId: "cavalier" });
    expect(again.state.units.cavalier.hasActed).toBe(true);
    expect(saveAndLoad(updateOriginalBattle(dropped, again.state)).battle).toEqual(again.state);
  });

  test.each([0, 1])("trial %i preserves existing pre-correction Take saves without a silent migration", stage => {
    const campaign = campaignFixture(stage), control = createOriginalController(campaign);
    prepareReceiver(control);
    const previousPassenger = structuredClone(control.state.units.lord);
    control.beginSupport("take"); control.clickTile(control.state.units.knight.position); control.confirmSupport();
    // Reconstruct the old supported v1 representation, not a new gameplay claim.
    const older = updateOriginalBattle(campaign, control.state);
    delete older.battle.activation!.postTakeTrade;
    older.battle.units.lord.position = previousPassenger.position;
    older.battle.units.lord.hasActed = previousPassenger.hasActed;
    const loaded = saveAndLoad(older);
    expect(loaded).toEqual(older);
    const restored = createOriginalController(loaded);
    expect(restored.state).toEqual(older.battle);
    expect(restored.state.units.lord.carriedBy).toBe("cavalier");
    const bytes = JSON.stringify(loaded);
    expect(JSON.stringify(saveAndLoad(loaded))).toBe(bytes);
  });

});

describe("post-Take first exchange save compatibility", () => {
 test.each([0,1])("trial %i retains explicit allowance and consumed state across reload", stage => {
  const campaign=campaignFixture(stage), control=createOriginalController(campaign);
  prepareReceiver(control); control.beginSupport("take"); control.clickTile(control.state.units.knight.position); control.confirmSupport();
  expect(control.state.activation?.postTakeTrade).toBe(true);
  const saved=saveAndLoad(updateOriginalBattle(campaign,control.state)), restored=createOriginalController(saved);
  expect(restored.alliedTargets("trade")).toContain("lord");
  restored.beginSupport("trade");restored.clickTile(restored.state.units.cavalier.position);restored.chooseTradeSlot(0);restored.chooseTradeSlot(0);
  expect(saveAndLoad(updateOriginalBattle(saved,restored.state)).battle).toEqual(saved.battle);
  restored.confirmSupport();expect(restored.state.activation?.postTakeTrade).toBe(false);
  const used=saveAndLoad(updateOriginalBattle(saved,restored.state)), again=createOriginalController(used);
  expect(again.state).toEqual(restored.state);expect(again.alliedTargets("trade")).toEqual([]);
  const before=structuredClone(again.state);
  expect(()=>performAction(again.state,{type:"trade",unitId:"cavalier",targetId:"knight",unitSlot:0,targetSlot:0})).toThrow();expect(again.state).toEqual(before);
  again.cancel();expect(again.state.activation?.postTakeTrade).toBeUndefined();
  expect(saveAndLoad(updateOriginalBattle(used,again.state)).battle).toEqual(again.state);
 });
});


test("post-Take save marker rejects malformed, uncommitted, Canto and missing-passenger states", () => {
 const campaign=campaignFixture(0), c=createOriginalController(campaign);
 prepareReceiver(c);c.beginSupport("take");c.clickTile(c.state.units.knight.position);c.confirmSupport();
 validateBattleSnapshot(c.state,campaign.checkpoint);
 const malformed=structuredClone(c.state) as unknown as {activation: {postTakeTrade: unknown}};
 malformed.activation.postTakeTrade="true";expect(()=>validateBattleSnapshot(malformed,campaign.checkpoint)).toThrow();
 for(const mutate of [
  (s: typeof c.state)=>{s.activation!.committed=false;},
  (s: typeof c.state)=>{s.activation!.canto={origin:{...s.units.cavalier.position},movementSpent:2};},
  (s: typeof c.state)=>{delete s.units.cavalier.rescuedUnitId;delete s.units.lord.carriedBy;},
 ]) {const bad=structuredClone(c.state);mutate(bad);expect(()=>validateBattleSnapshot(bad,campaign.checkpoint)).toThrow();}
});
