import { describe, expect, test } from "vitest";
import { applyBattleAction, createBattle, exchangeForecast, resolveEnemyPhase, validateBattle } from "../../src/got-pov/battle";
import { advanceEncounter, createPovState, endPlayerPhase, retryEncounter, startEncounter } from "../../src/got-pov/campaign";
import { createBattleUnits, createParty, getLoadout, POV_CONTENT, POV_RELEASE_CONTENT, POV_RELEASE_SAVE_KEY, POV_SAVE_KEY } from "../../src/got-pov/catalog";
import { loadSave, saveGame, validatePovState, type SaveStorage } from "../../src/got-pov/persistence";
import { accrueRewards, applyMissionRewards, createRewardLedger } from "../../src/got-pov/rewards";
import type { BattleEvent, BattleState, BattleUnit, PovState } from "../../src/got-pov/types";

function unit(id: string, team: "player" | "enemy", x: number, y: number, extra: Partial<BattleUnit> = {}): BattleUnit {
  return { id, name: id, classId: "soldier", team, position: { x, y }, hp: 20, maxHp: 20,
    power: 8, guard: 3, movement: 4, minRange: 1, maxRange: 1,
    healingPower: 0, healingCharges: 0, moved: false, acted: false,
    attackSpeed: 5, loadoutId: team === "player" ? "training-sword" : "raider-blade", ...extra };
}

function melee(attacker: Partial<BattleUnit> = {}, defender: Partial<BattleUnit> = {}): BattleState {
  return createBattle("release-test", [unit("guard", "player", 2, 5, attacker), unit("foe", "enemy", 3, 5, defender), unit("medic", "player", 0, 6)], "signal-drill", "exchange");
}

function attacks(events: BattleEvent[]) { return events.filter(event => event.kind === "attack"); }

class MemoryStorage implements SaveStorage {
  values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
  removeItem(key: string) { this.values.delete(key); }
}

function victoryFixture(source: PovState): PovState {
  const state = structuredClone(source);
  state.screen = "results"; state.battle.outcome = "victory"; state.battle.objectiveSecured = true;
  for (const entry of state.battle.units) if (entry.team === "enemy") entry.hp = 0;
  state.rewards = accrueRewards(state.rewards, [{ id: `${state.battle.instanceId}:${++state.battle.eventSequence}`, kind: "victory", text: "Campaign boundary fixture." }]);
  const applied = applyMissionRewards(state.party, state.rewards, "victory");
  state.party = applied.party; state.rewards = applied.ledger;
  validatePovState(state);
  return state;
}

describe("release deterministic exchanges", () => {
  test("release assumptions are explicit while legacy factories and saves retain their old shapes", () => {
    const legacy = createPovState();
    expect(legacy.contentVersion).toBe(POV_CONTENT);
    expect(legacy.battle).not.toHaveProperty("combatModel");
    expect(legacy.battle.units.every(entry => entry.attackSpeed === undefined && entry.loadoutId === undefined)).toBe(true);
    const release = createPovState("fixed", "exchange");
    expect(release.contentVersion).toBe(POV_RELEASE_CONTENT);
    expect(release.battle.combatModel).toBe("exchange");
    expect(release.battle.units.map(entry => entry.attackSpeed)).toEqual([5, 7, 6, 6, 5, 3]);
    expect(release.battle.units.map(entry => entry.power)).toEqual(legacy.battle.units.map(entry => entry.power));
    const loadout = getLoadout("short-bow"); loadout.name = "local preview";
    expect(getLoadout("short-bow")).toMatchObject({ name: "Short bow", might: 3, minRange: 2, maxRange: 3 });
    expect(() => getLoadout("unknown")).toThrow();
    expect(() => createBattle("bad", legacy.battle.units, "signal-drill", "other" as "exchange")).toThrow();
    expect(() => createBattleUnits(createParty(), "fixed", "signal-drill", "other" as "exchange")).toThrow();
  });

  test("opening, eligible counter and faster initiator follow-up use sequential HP without changing the forecast input", () => {
    const source = melee({ attackSpeed: 9 });
    const before = structuredClone(source);
    const prediction = exchangeForecast(source, "guard", "foe");
    expect(prediction.strikes).toEqual([
      { actorId: "guard", targetId: "foe", role: "initial", damage: 5, targetHpAfter: 15 },
      { actorId: "foe", targetId: "guard", role: "counter", damage: 5, targetHpAfter: 15 },
      { actorId: "guard", targetId: "foe", role: "followup", damage: 5, targetHpAfter: 10 }
    ]);
    expect(prediction).toMatchObject({ attackerHpAfter: 15, targetHpAfter: 10, attackerStrikes: 2, defenderStrikes: 1, counterAvailable: true });
    expect(source).toEqual(before);
    const result = applyBattleAction(source, { type: "attack", unitId: "guard", targetId: "foe" });
    expect(attacks(result.events).map(event => event.strikeRole)).toEqual(["initial", "counter", "followup"]);
    expect(attacks(result.events).every(event => event.exchangeId === result.events[0].id)).toBe(true);
    expect(result.state.units[0]).toMatchObject({ hp: 15, acted: true });
    expect(result.state.units[1]).toMatchObject({ hp: 10, acted: false });
    expect(result.state.phase).toBe("player"); // Medic's action remains available.
    expect(source).toEqual(before);
  });

  test.each([3, 4])("speed gap %i has the exact follow-up boundary", gap => {
    const state = melee({ attackSpeed: 5 + gap });
    expect(exchangeForecast(state, "guard", "foe").attackerStrikes).toBe(gap === 4 ? 2 : 1);
  });

  test("a faster defender counters and follows up without spending its activation", () => {
    const result = applyBattleAction(melee({ attackSpeed: 1 }, { attackSpeed: 5 }), { type: "attack", unitId: "guard", targetId: "foe" });
    expect(attacks(result.events).map(event => [event.actorId, event.strikeRole])).toEqual([["guard", "initial"], ["foe", "counter"], ["foe", "followup"]]);
    expect(result.state.units[0].hp).toBe(10);
    expect(result.state.units[1]).toMatchObject({ hp: 15, acted: false, moved: false });
  });

  test("a bow cannot counter adjacent attacks or gain a defensive follow-up outside its range", () => {
    const state = melee({ attackSpeed: 1 }, { classId: "archer", attackSpeed: 20, loadoutId: "patrol-bow", minRange: 2, maxRange: 2 });
    const forecast = exchangeForecast(state, "guard", "foe");
    expect(forecast).toMatchObject({ counterAvailable: false, attackerStrikes: 1, defenderStrikes: 0, attackerHpAfter: 20 });
    expect(forecast.strikes.map(strike => strike.role)).toEqual(["initial"]);
  });

  test("range-two versus melee can follow up without a counter; range-two bows can counter each other", () => {
    const state = melee({ classId: "archer", loadoutId: "short-bow", minRange: 2, maxRange: 3, attackSpeed: 9 });
    state.units[1].position = { x: 4, y: 5 };
    expect(exchangeForecast(state, "guard", "foe")).toMatchObject({ counterAvailable: false, attackerStrikes: 2, defenderStrikes: 0 });
    Object.assign(state.units[1], { classId: "archer", loadoutId: "patrol-bow", minRange: 2, maxRange: 2 });
    expect(exchangeForecast(state, "guard", "foe")).toMatchObject({ counterAvailable: true, attackerStrikes: 2, defenderStrikes: 1 });
  });

  test("an opening defeat cancels all later strikes; a lethal counter cancels the initiator follow-up", () => {
    const opening = applyBattleAction(melee({ attackSpeed: 20, power: 50 }), { type: "attack", unitId: "guard", targetId: "foe" });
    expect(attacks(opening.events)).toHaveLength(1);
    expect(opening.events.filter(event => event.kind === "kill")).toHaveLength(1);
    const counter = applyBattleAction(melee({ attackSpeed: 20, hp: 2 }), { type: "attack", unitId: "guard", targetId: "foe" });
    expect(attacks(counter.events).map(event => event.strikeRole)).toEqual(["initial", "counter"]);
    expect(counter.state.units[0]).toMatchObject({ hp: 0, acted: true });
    expect(counter.state.units[1]).toMatchObject({ hp: 15, acted: false });
    expect(counter.events.filter(event => event.kind === "kill")).toEqual([expect.objectContaining({ actorId: "foe", targetId: "guard", strikeRole: "counter" })]);
  });

  test("minimum-one deterministic damage remains explicit and invalid exchange commands are atomic", () => {
    const state = melee({ power: 0 }, { guard: 200 });
    expect(exchangeForecast(state, "guard", "foe").strikes[0].damage).toBe(1);
    const before = structuredClone(state);
    expect(() => exchangeForecast(state, "guard", "medic")).toThrow();
    expect(() => applyBattleAction(state, { type: "attack", unitId: "guard", targetId: "medic" })).toThrow();
    expect(state).toEqual(before);
    const illegal = structuredClone(state); illegal.units[1].position = { x: 7, y: 0 };
    expect(() => exchangeForecast(illegal, "guard", "foe")).toThrow(/range/);
  });

  test("enemy-initiated exchanges use the same ordered rules and can end in a player counter victory", () => {
    const state = createBattle("counter-victory", [unit("guard", "player", 2, 5), unit("foe", "enemy", 3, 5, { hp: 3 })], "signal-drill", "exchange");
    state.phase = "enemy"; state.objectiveSecured = true;
    state.units[0].acted = true;
    const result = resolveEnemyPhase(state);
    expect(attacks(result.events).map(event => [event.actorId, event.strikeRole])).toEqual([["foe", "initial"], ["guard", "counter"]]);
    expect(result.state.outcome).toBe("victory");
    expect(result.state.units[0].acted).toBe(true);
    expect(result.events.filter(event => event.kind === "victory")).toHaveLength(1);
    expect(result.events.map(event => event.id)).toEqual([1, 2, 3, 4].map(index => `counter-victory:${index}`));
  });

  test("participation awards once per player per exchange, including counters, and actual kills award once", () => {
    const state = melee({ attackSpeed: 9 }, { hp: 9 });
    const result = applyBattleAction(state, { type: "attack", unitId: "guard", targetId: "foe" });
    const ledger = accrueRewards(createRewardLedger(), result.events);
    expect(ledger.pendingXp.guard).toBe(30); // Initial10 + actualkill20; follow-up adds0.
    expect(accrueRewards(ledger, result.events)).toEqual(ledger);
    const defensive = melee({ attackSpeed: 9 }, { hp: 9 }); defensive.phase = "enemy";
    defensive.units[0].acted = true;
    const reactions = resolveEnemyPhase(defensive);
    expect(accrueRewards(createRewardLedger(), reactions.events).pendingXp.guard).toBe(30);
    const openingOnly = accrueRewards(createRewardLedger(), [reactions.events[0]]);
    const counter = reactions.events.find(event => event.kind === "attack" && event.strikeRole === "counter")!;
    const afterCounter = accrueRewards(openingOnly, [counter]);
    expect(afterCounter.pendingXp.guard).toBe(10);
    expect(accrueRewards(afterCounter, [counter])).toEqual(afterCounter);
    expect(() => accrueRewards(createRewardLedger(), [counter])).toThrow(/opening/);
    expect(() => accrueRewards(afterCounter, [{ ...counter, id: "release-test:99" }])).toThrow(/immediately/);
    const bad = structuredClone(result.events[0]); delete bad.exchangeId;
    expect(() => accrueRewards(createRewardLedger(), [bad])).toThrow(/metadata/);
  });

  test("release loadout/speed fields are mandatory, catalog-consistent and cannot leak into legacy state", () => {
    const state = createPovState("fixed", "exchange");
    for (const mutate of [
      (value: PovState) => { delete value.battle.units[0].attackSpeed; },
      (value: PovState) => { value.battle.units[0].attackSpeed = 99; },
      (value: PovState) => { value.battle.units[0].loadoutId = "field-knife"; },
      (value: PovState) => { value.battle.units[0].minRange = 2; },
      (value: PovState) => { delete value.battle.combatModel; },
      (value: PovState) => { value.contentVersion = POV_CONTENT; }
    ]) {
      const invalid = structuredClone(state); mutate(invalid);
      expect(() => validatePovState(invalid)).toThrow();
    }
    const old = createPovState(); old.battle.units[0].attackSpeed = 4;
    expect(() => validateBattle(old.battle)).toThrow(/Legacy/);
  });

  test("separate release storage cannot read, replace or silently migrate the accepted demo save", () => {
    const store = new MemoryStorage();
    const old = createPovState();
    expect(saveGame(store, old)).toEqual({ ok: true });
    const original = store.getItem(POV_SAVE_KEY);
    const release = createPovState("fixed", "exchange");
    expect(saveGame(store, release)).toMatchObject({ ok: false });
    expect(saveGame(store, release, POV_RELEASE_SAVE_KEY)).toEqual({ ok: true });
    expect(loadSave(store)).toEqual({ status: "valid", state: old });
    expect(loadSave(store, POV_RELEASE_SAVE_KEY)).toEqual({ status: "valid", state: release });
    expect(store.getItem(POV_SAVE_KEY)).toBe(original);
    store.setItem(POV_RELEASE_SAVE_KEY, original!);
    expect(loadSave(store, POV_RELEASE_SAVE_KEY).status).toBe("invalid");
    expect(store.getItem(POV_RELEASE_SAVE_KEY)).toBe(original);
  });

  test("release model and fresh checkpoints survive all three encounters, pending phases, retry and saves", () => {
    const storage = new MemoryStorage();
    let state = createPovState("fixed", "exchange");
    for (let stage = 0; stage < 3; stage++) {
      const pending = endPlayerPhase(startEncounter(state));
      expect(saveGame(storage, pending, POV_RELEASE_SAVE_KEY)).toEqual({ ok: true });
      expect(loadSave(storage, POV_RELEASE_SAVE_KEY)).toEqual({ status: "valid", state: pending });
      const victory = victoryFixture(pending);
      const retried = retryEncounter(victory);
      expect(retried.battle.combatModel).toBe("exchange");
      expect(retried.party).toEqual(state.party);
      expect(retried.battle.units).toEqual(createBattleUnits(state.party, state.growthMode, state.battle.encounterId, "exchange"));
      expect(saveGame(storage, victory, POV_RELEASE_SAVE_KEY)).toEqual({ ok: true });
      expect(loadSave(storage, POV_RELEASE_SAVE_KEY)).toEqual({ status: "valid", state: victory });
      if (stage < 2) {
        state = advanceEncounter(victory);
        expect(state.contentVersion).toBe(POV_RELEASE_CONTENT);
        expect(state.battle.combatModel).toBe("exchange");
        expect(state.party).toEqual(victory.party);
      } else expect(() => advanceEncounter(victory)).toThrow(/complete/);
    }
  });
});
