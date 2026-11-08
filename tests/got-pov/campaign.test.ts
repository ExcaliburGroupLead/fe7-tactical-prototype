import { describe, expect, test } from "vitest";
import { createBattle } from "../../src/got-pov/battle";
import { createBattleUnits, createParty, povProgression } from "../../src/got-pov/catalog";
import { commitActivation, createPovState, endPlayerPhase, promoteMember, retryEncounter, runEnemyTurn, startEncounter, type ActivationCommand } from "../../src/got-pov/campaign";
import { validatePovState } from "../../src/got-pov/persistence";
import { createRewardLedger } from "../../src/got-pov/rewards";
import { getLevel } from "../../src/gameplay-lab/progression";
import type { PlayerId, Point, PovState } from "../../src/got-pov/types";

function waitUntilDefeat(): PovState {
  let state = startEncounter(createPovState());
  for (let transition = 0; transition < 45 && state.screen === "battle"; transition += 1) {
    state = state.battle.phase === "player" ? endPlayerPhase(state) : runEnemyTurn(state);
  }
  expect(state.battle.outcome).toBe("defeat");
  return state;
}

function playToVictory(): PovState {
  let state = startEncounter(createPovState());
  const act = (id: PlayerId, command: ActivationCommand, to?: Point) => {
    const destination = to ?? state.battle.units.find(unit => unit.id === id)!.position;
    state = commitActivation(state, id, destination, command);
    if (state.screen === "battle") for (const member of Object.values(state.party)) expect(member.progression.xp).toBe(300);
  };
  const enemy = () => {
    expect(state.battle.phase).toBe("enemy");
    // A JSON round trip at every phase must not lose pending XP or reward IDs.
    state = runEnemyTurn(JSON.parse(JSON.stringify(state)) as PovState);
  };
  act("medic", { type: "heal", unitId: "medic", targetId: "guard" });
  act("guard", { type: "attack", unitId: "guard", targetId: "foe-scout" }, { x: 4, y: 4 });
  act("bow", { type: "attack", unitId: "bow", targetId: "foe-scout" }, { x: 3, y: 5 });
  enemy();
  act("medic", { type: "heal", unitId: "medic", targetId: "bow" }, { x: 2, y: 5 });
  act("guard", { type: "attack", unitId: "guard", targetId: "foe-bow" }, { x: 4, y: 5 });
  act("bow", { type: "attack", unitId: "bow", targetId: "foe-bow" });
  enemy();
  act("guard", { type: "wait", unitId: "guard" }, { x: 6, y: 3 });
  act("bow", { type: "attack", unitId: "bow", targetId: "foe-leader" }, { x: 4, y: 2 });
  act("medic", { type: "wait", unitId: "medic" }, { x: 4, y: 5 });
  enemy();
  act("guard", { type: "attack", unitId: "guard", targetId: "foe-leader" }, { x: 6, y: 2 });
  act("bow", { type: "attack", unitId: "bow", targetId: "foe-leader" });
  act("medic", { type: "wait", unitId: "medic" });
  enemy();
  act("guard", { type: "attack", unitId: "guard", targetId: "foe-leader" });
  act("bow", { type: "interact", unitId: "bow" }, { x: 5, y: 1 });
  return state;
}

describe("POV atomic campaign transitions", () => {
  test("neutral creation and starting preserve a detached pre-mission checkpoint", () => {
    const initial = createPovState();
    expect(initial.screen).toBe("briefing");
    expect(initial.party).toEqual(createParty());
    expect(initial.battle).toEqual(createBattle("signal-drill:1", createBattleUnits(initial.party, "fixed")));
    expect(initial.checkpoint.party).toEqual(initial.party);
    expect(initial.checkpoint.party).not.toBe(initial.party);
    expect(initial.checkpoint.rewards).toEqual(createRewardLedger());
    expect(() => validatePovState(initial)).not.toThrow();
    const started = startEncounter(initial);
    expect(started.screen).toBe("battle");
    expect(initial.screen).toBe("briefing");
    expect(() => startEncounter(started)).toThrow();
    started.party.guard.name = "Detached test mutation";
    expect(initial.party.guard.name).toBe("Shieldbearer");
    expect(initial.checkpoint.party.guard.name).toBe("Shieldbearer");
    expect(createPovState("seeded-random").growthMode).toBe("seeded-random");
  });

  test("effective care commits a supply and pending XP, not mid-mission progression", () => {
    const initial = startEncounter(createPovState());
    const before = structuredClone(initial);
    const medic = initial.battle.units.find(unit => unit.id === "medic")!;
    const guard = initial.battle.units.find(unit => unit.id === "guard")!;
    const healed = commitActivation(initial, "medic", medic.position, { type: "heal", unitId: "medic", targetId: "guard" });
    expect(healed.battle.units.find(unit => unit.id === "guard")!.hp).toBe(guard.maxHp);
    expect(healed.battle.units.find(unit => unit.id === "medic")!.healingCharges).toBe(medic.healingCharges - 1);
    expect(healed.battle.units.find(unit => unit.id === "medic")!.acted).toBe(true);
    expect(healed.rewards.pendingXp.medic).toBe(15);
    expect(healed.rewards.applied).toBe(false);
    expect(healed.party).toEqual(before.party);
    expect(healed.checkpoint).toEqual(before.checkpoint);
    expect(initial).toEqual(before);
    const restored = JSON.parse(JSON.stringify(healed)) as PovState;
    expect(() => validatePovState(restored)).not.toThrow();
    expect(() => commitActivation(restored, "medic", medic.position, { type: "heal", unitId: "medic", targetId: "guard" })).toThrow();
    expect(restored).toEqual(healed);
  });

  test("an invalid command cannot leave behind its otherwise legal movement or event IDs", () => {
    const initial = startEncounter(createPovState());
    const before = structuredClone(initial);
    expect(() => commitActivation(initial, "guard", { x: 2, y: 5 }, { type: "attack", unitId: "guard", targetId: "foe-leader" })).toThrow();
    expect(initial).toEqual(before);
    expect(() => commitActivation(initial, "guard", { x: 2, y: 5 }, { type: "wait", unitId: "medic" })).toThrow();
    expect(() => commitActivation(initial, "guard", { x: NaN, y: 5 }, { type: "wait", unitId: "guard" })).toThrow();
    expect(initial).toEqual(before);
    const moved = commitActivation(initial, "guard", { x: 2, y: 5 }, { type: "wait", unitId: "guard" });
    expect(moved.battle.units.find(unit => unit.id === "guard")!.position).toEqual({ x: 2, y: 5 });
    expect(moved.battle.units.find(unit => unit.id === "guard")!.acted).toBe(true);
    expect(moved.battle.eventSequence).toBe(2);
    expect(moved.rewards.processedEventIds).toEqual(["signal-drill:1:1", "signal-drill:1:2"]);
    expect(moved.rewards.pendingXp.guard).toBe(0);
  });

  test("manual enemy phases commit once, are reproducible and do not award enemy attacks", () => {
    const initial = startEncounter(createPovState());
    expect(() => runEnemyTurn(initial)).toThrow();
    const ended = endPlayerPhase(initial);
    expect(ended.battle.phase).toBe("enemy");
    expect(ended.battle.units.filter(unit => unit.team === "player").every(unit => unit.acted)).toBe(true);
    expect(() => endPlayerPhase(ended)).toThrow();
    const result = runEnemyTurn(ended);
    expect(result).toEqual(runEnemyTurn(JSON.parse(JSON.stringify(ended)) as PovState));
    expect(result.battle.phase).toBe("player");
    expect(result.battle.turn).toBe(2);
    expect(result.battle.eventSequence).toBeGreaterThan(ended.battle.eventSequence);
    expect(result.party).toEqual(initial.party);
    expect(result.rewards.pendingXp).toEqual({ guard: 0, bow: 0, medic: 0 });
    expect(ended.battle.phase).toBe("enemy");
  });

  test("a real defeat applies no progression and retry restores the original checkpoint", () => {
    const defeated = waitUntilDefeat();
    expect(defeated.screen).toBe("results");
    expect(defeated.rewards.outcome).toBe("defeat");
    expect(defeated.rewards.applied).toBe(false);
    expect(defeated.party).toEqual(defeated.checkpoint.party);
    expect(() => promoteMember(defeated, "guard", "veteran-soldier")).toThrow();
    expect(() => endPlayerPhase(defeated)).toThrow();
    const before = structuredClone(defeated);
    const retried = retryEncounter(defeated);
    expect(retried.screen).toBe("battle");
    expect(retried.battle).toEqual(createPovState().battle);
    expect(retried.party).toEqual(createParty());
    expect(retried.rewards).toEqual(createRewardLedger());
    expect(retried.checkpoint).toEqual(before.checkpoint);
    expect(defeated).toEqual(before);
    expect(() => retryEncounter(retried)).toThrow();
  });

  test("progression changes and promotion requests are gated before victory", () => {
    const initial = createPovState();
    const started = startEncounter(initial);
    const before = structuredClone(started);
    expect(() => commitActivation(initial, "guard", { x: 1, y: 4 }, { type: "wait", unitId: "guard" })).toThrow();
    expect(() => promoteMember(started, "guard", "veteran-soldier")).toThrow();
    expect(() => retryEncounter(started)).toThrow();
    expect(started).toEqual(before);
  });

  test("a legal victory atomically applies real event-earned XP once, including support and completion", () => {
    const won = playToVictory();
    expect(won.screen).toBe("results");
    expect(won.battle.outcome).toBe("victory");
    expect(won.battle.turn).toBe(5);
    expect(won.rewards.outcome).toBe("victory");
    expect(won.rewards.applied).toBe(true);
    expect(won.rewards.pendingXp).toEqual({ guard: 160, bow: 175, medic: 130 });
    expect(won.party.guard.progression.xp).toBe(460);
    expect(won.party.bow.progression.xp).toBe(475);
    expect(won.party.medic.progression.xp).toBe(430);
    for (const member of Object.values(won.party)) expect(getLevel(member.progression, povProgression)).toBe(5);
    expect(won.battle.units.filter(unit => unit.team === "player").every(unit => unit.hp > 0)).toBe(true);
    expect(new Set(won.rewards.processedEventIds).size).toBe(won.rewards.processedEventIds.length);
    expect(won.rewards.processedEventIds).toHaveLength(won.battle.eventSequence);
    const restored = JSON.parse(JSON.stringify(won)) as PovState;
    expect(() => validatePovState(restored)).not.toThrow();
    expect(() => runEnemyTurn(restored)).toThrow();
    expect(() => commitActivation(restored, "bow", { x: 5, y: 1 }, { type: "interact", unitId: "bow" })).toThrow();
    expect(restored).toEqual(won);
  });

  test("post-mission promotion preserves rewards, battle checkpoint and earned XP across reload", () => {
    const won = playToVictory();
    const before = structuredClone(won);
    const promoted = promoteMember(won, "guard", "veteran-soldier");
    expect(promoted.party.guard.progression.classId).toBe("veteran-soldier");
    expect(promoted.party.guard.progression.xp).toBe(460);
    expect(promoted.party.guard.progression.advancementHistory).toEqual(["soldier", "veteran-soldier"]);
    expect(promoted.rewards).toEqual(before.rewards);
    expect(promoted.battle).toEqual(before.battle);
    expect(promoted.checkpoint).toEqual(before.checkpoint);
    expect(won).toEqual(before);
    const restored = JSON.parse(JSON.stringify(promoted)) as PovState;
    expect(() => validatePovState(restored)).not.toThrow();
    expect(() => promoteMember(restored, "guard", "veteran-soldier")).toThrow();
    expect(() => promoteMember(restored, "bow", "veteran-soldier")).toThrow();
    expect(restored).toEqual(promoted);
    const medicPromoted = promoteMember(restored, "medic", "veteran-medic");
    expect(medicPromoted.party.medic.progression.classId).toBe("veteran-medic");
    expect(medicPromoted.party.medic.progression.xp).toBe(430);
  });

  test("replay after victory discards this mission's XP and promotions rather than farming them", () => {
    const promoted = promoteMember(playToVictory(), "guard", "veteran-soldier");
    const before = structuredClone(promoted);
    const replayed = retryEncounter(promoted);
    expect(replayed).toEqual(startEncounter(createPovState()));
    expect(replayed.party.guard.progression.classId).toBe("soldier");
    expect(replayed.party.guard.progression.xp).toBe(300);
    expect(replayed.rewards).toEqual(createRewardLedger());
    expect(promoted).toEqual(before);
  });
});
