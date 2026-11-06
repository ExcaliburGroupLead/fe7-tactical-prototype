import { describe, expect, test } from "vitest";
import { advanceClass } from "../../src/gameplay-lab/progression";
import { applyBattleAction, createBattle } from "../../src/got-pov/battle";
import { createBattleUnits, createParty, playerIds, povProgression, POV_CONTENT, POV_RULESET, POV_SAVE_KEY } from "../../src/got-pov/catalog";
import { deleteSave, loadSave, MAX_SAVE_BYTES, saveGame, validatePovState, type SaveStorage } from "../../src/got-pov/persistence";
import { accrueRewards, applyMissionRewards, createRewardLedger } from "../../src/got-pov/rewards";
import type { BattleEvent, PovState } from "../../src/got-pov/types";

class MemoryStorage implements SaveStorage {
  values = new Map<string, string>();
  calls: Array<{ operation: string; key: string }> = [];
  getItem(key: string): string | null { this.calls.push({ operation: "get", key }); return this.values.get(key) ?? null; }
  setItem(key: string, value: string): void { this.calls.push({ operation: "set", key }); this.values.set(key, value); }
  removeItem(key: string): void { this.calls.push({ operation: "remove", key }); this.values.delete(key); }
}

function initial(): PovState {
  const party = createParty();
  const rewards = createRewardLedger();
  return {
    schemaVersion: 1, gameId: "got-pov", rulesetId: POV_RULESET, contentVersion: POV_CONTENT,
    growthMode: "fixed", screen: "briefing", party,
    battle: createBattle("save-fixture", createBattleUnits(party, "fixed")), rewards,
    checkpoint: { party: structuredClone(party), rewards: structuredClone(rewards) }
  };
}

function midEncounter(): PovState {
  const state = initial();
  state.screen = "battle";
  const healed = applyBattleAction(state.battle, { type: "heal", unitId: "medic", targetId: "guard" });
  state.battle = healed.state;
  state.rewards = accrueRewards(state.rewards, healed.events);
  return state;
}

function completed(outcome: "victory" | "defeat"): PovState {
  const state = midEncounter();
  for (const unit of state.battle.units) if (unit.team === (outcome === "victory" ? "enemy" : "player")) unit.hp = 0;
  state.battle.objectiveSecured = outcome === "victory";
  state.battle.outcome = outcome;
  const event: BattleEvent = { id: `${state.battle.instanceId}:${++state.battle.eventSequence}`, kind: outcome, text: `Fixture ${outcome}.` };
  state.rewards = accrueRewards(state.rewards, [event]);
  const applied = applyMissionRewards(state.party, state.rewards, outcome);
  state.party = applied.party;
  state.rewards = applied.ledger;
  state.screen = "results";
  return state;
}

describe("POV save and resume", () => {
  test("round-trips fresh and committed mid-encounter states in the dedicated namespace", () => {
    const storage = new MemoryStorage();
    storage.values.set("another-game:save", "leave me alone");
    expect(loadSave(storage)).toEqual({ status: "missing" });
    const briefing = initial();
    expect(saveGame(storage, briefing)).toEqual({ ok: true });
    expect(loadSave(storage)).toEqual({ status: "valid", state: briefing });
    const battle = midEncounter();
    expect(saveGame(storage, battle)).toEqual({ ok: true });
    const loaded = loadSave(storage);
    expect(loaded).toEqual({ status: "valid", state: battle });
    if (loaded.status !== "valid") throw new Error("Expected a valid saved battle");
    expect(loaded.state.battle.units.find(unit => unit.id === "medic")?.healingCharges).toBe(2);
    expect(loaded.state.party.medic.progression.xp).toBe(300);
    expect(loaded.state.rewards.pendingXp.medic).toBeGreaterThan(0);
    loaded.state.party.medic.name = "Detached loaded name";
    expect(battle.party.medic.name).toBe("Field Medic");
    expect(storage.values.get("another-game:save")).toBe("leave me alone");
    expect(storage.calls.every(call => call.key === POV_SAVE_KEY)).toBe(true);
  });

  test("enemy-phase resume preserves the committed phase rather than a UI preview", () => {
    const state = midEncounter();
    const ended = applyBattleAction(state.battle, { type: "end-player-phase" });
    state.battle = ended.state;
    state.rewards = accrueRewards(state.rewards, ended.events);
    const storage = new MemoryStorage();
    expect(saveGame(storage, state)).toEqual({ ok: true });
    const loaded = loadSave(storage);
    expect(loaded.status).toBe("valid");
    if (loaded.status !== "valid") throw new Error("Expected enemy-phase save");
    expect(loaded.state.battle.phase).toBe("enemy");
    expect(loaded.state).toEqual(state);
    expect(Object.keys(loaded.state)).not.toContain("preview");
  });

  test("equivalent JSON object key ordering does not invalidate a save", () => {
    function reorder(value: unknown): unknown {
      if (Array.isArray(value)) return value.map(reorder);
      if (value !== null && typeof value === "object") return Object.fromEntries(Object.entries(value).reverse().map(([key, entry]) => [key, reorder(entry)]));
      return value;
    }
    const storage = new MemoryStorage();
    const state = initial();
    storage.values.set(POV_SAVE_KEY, JSON.stringify(reorder(state)));
    expect(loadSave(storage)).toEqual({ status: "valid", state });
  });

  test("results and a legal post-victory promotion resume without awarding XP again", () => {
    const state = completed("victory");
    state.party.guard.progression = advanceClass(state.party.guard.progression, "veteran-soldier", povProgression).state;
    const storage = new MemoryStorage();
    expect(saveGame(storage, state)).toEqual({ ok: true });
    const loaded = loadSave(storage);
    expect(loaded).toEqual({ status: "valid", state });
    if (loaded.status !== "valid") throw new Error("Expected victory save");
    const repeated = applyMissionRewards(loaded.state.party, loaded.state.rewards, "victory");
    expect(repeated.party).toEqual(state.party);
    expect(repeated.ledger.applied).toBe(true);
    expect(loadSave(storage)).toEqual({ status: "valid", state });
  });

  test("defeat results preserve the checkpoint's progression and unapplied rewards", () => {
    const state = completed("defeat");
    expect(state.rewards.pendingXp.medic).toBeGreaterThan(0);
    const storage = new MemoryStorage();
    expect(saveGame(storage, state)).toEqual({ ok: true });
    expect(loadSave(storage)).toEqual({ status: "valid", state });
    expect(state.rewards.applied).toBe(false);
    for (const id of playerIds) expect(state.party[id].progression).toEqual(state.checkpoint.party[id].progression);
  });

  test("corrupt, oversized and incompatible saves are rejected without changing stored data", () => {
    const storage = new MemoryStorage();
    const incompatible = initial();
    incompatible.rulesetId = "different-rules";
    for (const payload of ["not JSON", "{", JSON.stringify(incompatible), "x".repeat(MAX_SAVE_BYTES + 1)]) {
      storage.values.set(POV_SAVE_KEY, payload);
      storage.calls = [];
      expect(loadSave(storage).status).toBe("invalid");
      expect(storage.values.get(POV_SAVE_KEY)).toBe(payload);
      expect(storage.calls).toEqual([{ operation: "get", key: POV_SAVE_KEY }]);
    }
  });

  test.each([
    { screen: ["briefing"] },
    { screen: ["battle"] },
    { screen: ["results"] },
    { screen: { value: "battle" } },
    { screen: null },
    { screen: 1 }
  ])("non-string saved screen $screen is invalid without overwriting the raw save", ({ screen }) => {
    const storage = new MemoryStorage();
    const state = midEncounter();
    const malformed = { ...state, screen };
    const raw = JSON.stringify(malformed);
    storage.values.set(POV_SAVE_KEY, raw);
    expect(() => validatePovState(malformed)).toThrow(/screen/i);
    expect(loadSave(storage).status).toBe("invalid");
    expect(storage.values.get(POV_SAVE_KEY)).toBe(raw);
    expect(storage.calls).toEqual([{ operation: "get", key: POV_SAVE_KEY }]);
  });

  test("schema, roots, identities, stats, flags and occupied/blocked tiles are validated", () => {
    const mutations: Array<(state: PovState) => void> = [
      state => { state.schemaVersion = 2 as 1; },
      state => { state.gameId = "fe7" as "got-pov"; },
      state => { state.contentVersion = "old-content"; },
      state => { state.growthMode = "unknown" as "fixed"; },
      state => { state.party.guard.rootClassId = "archer"; },
      state => { state.party.guard.progression.classId = "veteran-soldier"; state.party.guard.progression.advancementHistory = ["veteran-soldier"]; },
      state => { state.party.guard.growthSeed = NaN; },
      state => { state.party.guard.progression.learnedAbilityIds = ["unknown"]; },
      state => { state.battle.units[0].name = "A different character"; },
      state => { state.battle.units[0].power += 1; },
      state => { state.battle.units[0].hp = state.battle.units[0].maxHp + 1; },
      state => { state.battle.units[0].position = { x: 2, y: 1 }; },
      state => { state.battle.units[0].position = { ...state.battle.units[1].position }; },
      state => { state.battle.units[0].moved = "yes" as unknown as boolean; },
      state => { state.battle.units.push(structuredClone(state.battle.units[0])); },
      state => { state.battle.units.splice(0, 1); },
      state => { state.battle.units.find(unit => unit.id === "medic")!.healingCharges = 4; },
      state => { state.battle.units.find(unit => unit.id === "foe-scout")!.id = "another-foe"; },
      state => { state.rewards.processedEventIds = ["another-encounter:1"]; },
      state => { state.rewards.processedEventIds = ["save-fixture:100"]; },
      state => { state.rewards.careByTarget = { stranger: 10 }; },
      state => { state.checkpoint.rewards.pendingXp.guard = 1; },
      state => { state.party.guard.progression.xp += 1; }
    ];
    for (const mutate of mutations) {
      const state = midEncounter();
      mutate(state);
      const before = structuredClone(state);
      expect(() => validatePovState(state)).toThrow();
      expect(state).toEqual(before);
    }
  });

  test("outcome, pending reward and progression commits must agree atomically", () => {
    const wrongScreen = completed("victory");
    wrongScreen.screen = "battle";
    expect(() => validatePovState(wrongScreen)).toThrow();
    const notApplied = completed("victory"); notApplied.rewards.applied = false;
    expect(() => validatePovState(notApplied)).toThrow();
    const wrongXp = completed("victory"); wrongXp.party.guard.progression.xp += 1;
    expect(() => validatePovState(wrongXp)).toThrow();
    const wrongLedger = completed("defeat"); wrongLedger.rewards.outcome = "victory";
    expect(() => validatePovState(wrongLedger)).toThrow();
    const falseResults = midEncounter(); falseResults.screen = "results";
    expect(() => validatePovState(falseResults)).toThrow();
  });

  test("uncommitted UI fields and changed briefing progress cannot be serialized", () => {
    const storage = new MemoryStorage();
    const state = initial();
    expect(saveGame(storage, { ...state, preview: { selectedId: "guard" } } as PovState)).toMatchObject({ ok: false });
    expect(storage.values.has(POV_SAVE_KEY)).toBe(false);
    state.battle.units[0].position = { x: 0, y: 4 };
    expect(() => validatePovState(state)).toThrow();
    const moved = initial(); moved.battle.eventSequence = 1;
    expect(() => validatePovState(moved)).toThrow();
  });

  test("read, quota, write-verification and deletion failures never report success", () => {
    const denied: SaveStorage = {
      getItem() { throw new Error("Denied"); },
      setItem() { throw new Error("Quota exceeded"); },
      removeItem() { throw new Error("Denied"); }
    };
    expect(loadSave(denied).status).toBe("unavailable");
    expect(saveGame(denied, initial())).toMatchObject({ ok: false });
    expect(deleteSave(denied)).toMatchObject({ ok: false });
    const ignoredWrites: SaveStorage = { getItem: () => null, setItem() {}, removeItem() {} };
    expect(saveGame(ignoredWrites, initial())).toMatchObject({ ok: false });
    const failedConfirmation: SaveStorage = { getItem() { throw new Error("Denied"); }, setItem() {}, removeItem() {} };
    expect(saveGame(failedConfirmation, initial())).toMatchObject({ ok: false });
  });

  test("explicit deletion clears only this game's save", () => {
    const storage = new MemoryStorage();
    storage.values.set(POV_SAVE_KEY, "corrupt data the user chose to remove");
    storage.values.set("another-game:save", "keep");
    expect(deleteSave(storage)).toEqual({ ok: true });
    expect(loadSave(storage)).toEqual({ status: "missing" });
    expect(storage.values.get("another-game:save")).toBe("keep");
    expect(storage.calls.every(call => call.key === POV_SAVE_KEY)).toBe(true);
  });
});
