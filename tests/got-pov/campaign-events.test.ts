import { describe, expect, test } from "vitest";
import { applyBattleAction, resolveEnemyPhase } from "../../src/got-pov/battle";
import {
  commitActivation, commitActivationWithEvents, createPovState, endPlayerPhase,
  endPlayerPhaseWithEvents, runEnemyTurn, runEnemyTurnWithEvents, startEncounter,
  type ActivationCommand
} from "../../src/got-pov/campaign";
import { loadSave, saveGame, type SaveStorage } from "../../src/got-pov/persistence";
import { POV_SAVE_KEY } from "../../src/got-pov/catalog";
import type { BattleEvent, PlayerId, Point, PovState } from "../../src/got-pov/types";

function expectContiguousEvents(events: BattleEvent[], before: PovState, after: PovState) {
  expect(events.map(event => event.id)).toEqual(Array.from({ length: events.length }, (_, index) =>
    `${before.battle.instanceId}:${before.battle.eventSequence + index + 1}`));
  expect(after.battle.eventSequence).toBe(before.battle.eventSequence + events.length);
  expect(new Set(events.map(event => event.id)).size).toBe(events.length);
}

function readyForLastObjective(): PovState {
  let state = startEncounter(createPovState());
  const act = (id: PlayerId, command: ActivationCommand, to?: Point) => {
    state = commitActivation(state, id, to ?? state.battle.units.find(unit => unit.id === id)!.position, command);
  };
  act("medic", { type: "heal", unitId: "medic", targetId: "guard" });
  act("guard", { type: "attack", unitId: "guard", targetId: "foe-scout" }, { x: 4, y: 4 });
  act("bow", { type: "attack", unitId: "bow", targetId: "foe-scout" }, { x: 3, y: 5 });
  state = runEnemyTurn(state);
  act("bow", { type: "attack", unitId: "bow", targetId: "foe-bow" });
  act("guard", { type: "attack", unitId: "guard", targetId: "foe-bow" }, { x: 5, y: 4 });
  act("medic", { type: "heal", unitId: "medic", targetId: "bow" }, { x: 3, y: 4 });
  state = runEnemyTurn(state);
  act("guard", { type: "attack", unitId: "guard", targetId: "foe-leader" }, { x: 6, y: 2 });
  act("bow", { type: "attack", unitId: "bow", targetId: "foe-leader" }, { x: 4, y: 2 });
  act("medic", { type: "wait", unitId: "medic" }, { x: 5, y: 2 });
  state = runEnemyTurn(state);
  act("guard", { type: "attack", unitId: "guard", targetId: "foe-leader" });
  act("bow", { type: "attack", unitId: "bow", targetId: "foe-leader" });
  return state;
}

describe("committed campaign events for presentation", () => {
  test("movement and attack retain reducer order and exact effective damage", () => {
    const before = startEncounter(createPovState());
    const snapshot = structuredClone(before);
    const to = { x: 4, y: 4 };
    const command = { type: "attack", unitId: "guard", targetId: "foe-scout" } as const;
    const movement = applyBattleAction(before.battle, { type: "move", unitId: "guard", to });
    const attack = applyBattleAction(movement.state, command);
    const result = commitActivationWithEvents(before, "guard", to, command);
    expect(result.state).toEqual(commitActivation(before, "guard", to, command));
    expect(result.events).toEqual([...movement.events, ...attack.events]);
    expect(result.events.map(event => event.kind)).toEqual(["move", "attack"]);
    expect(result.events[1]).toMatchObject({ actorId: "guard", targetId: "foe-scout", amount: 7 });
    expect(result.state.battle.units.find(unit => unit.id === "foe-scout")!.hp).toBe(7);
    expectContiguousEvents(result.events, before, result.state);
    expect(before).toEqual(snapshot);
  });

  test("effective care is reported once while returned events remain detached from saved state", () => {
    const before = startEncounter(createPovState());
    const result = commitActivationWithEvents(before, "medic", { x: 1, y: 5 }, { type: "heal", unitId: "medic", targetId: "guard" });
    expect(result.events).toHaveLength(1);
    expect(result.events[0]).toMatchObject({ kind: "heal", actorId: "medic", targetId: "guard", amount: 4 });
    expect(result.state.rewards.pendingXp.medic).toBe(15);
    const saved = structuredClone(result.state);
    result.events[0].amount = 999;
    result.events[0].text = "Presentation-only mutation";
    result.events.push({ id: "presentation-only", kind: "victory", text: "Not a game event" });
    expect(result.state).toEqual(saved);
    expect(Object.hasOwn(result.state, "events")).toBe(false);
    expect(() => commitActivationWithEvents(result.state, "medic", { x: 1, y: 5 }, { type: "heal", unitId: "medic", targetId: "guard" })).toThrow();
    expect(result.state).toEqual(saved);
  });

  test("a rejected final command leaks neither its movement nor consumed event IDs", () => {
    const before = startEncounter(createPovState());
    const snapshot = structuredClone(before);
    expect(() => commitActivationWithEvents(before, "guard", { x: 2, y: 5 }, { type: "attack", unitId: "guard", targetId: "foe-leader" })).toThrow();
    expect(before).toEqual(snapshot);
    const accepted = commitActivationWithEvents(before, "guard", { x: 2, y: 5 }, { type: "wait", unitId: "guard" });
    expect(accepted.events.map(event => event.kind)).toEqual(["move", "wait"]);
    expectContiguousEvents(accepted.events, before, accepted.state);
    expect(accepted.events[0].id).toBe("signal-drill:1:1");
  });

  test("manual phase endings expose only their newly committed transition", () => {
    const before = startEncounter(createPovState());
    const result = endPlayerPhaseWithEvents(before);
    expect(result.state).toEqual(endPlayerPhase(before));
    expect(result.events).toEqual(applyBattleAction(before.battle, { type: "end-player-phase" }).events);
    expect(result.events).toEqual([{ id: "signal-drill:1:1", kind: "phase", text: "Enemy phase." }]);
    expectContiguousEvents(result.events, before, result.state);
    expect(() => endPlayerPhaseWithEvents(result.state)).toThrow();
  });

  test("a whole enemy phase returns every movement and strike in actual resolver order", () => {
    let before = startEncounter(createPovState());
    before = commitActivation(before, "guard", { x: 4, y: 4 }, { type: "wait", unitId: "guard" });
    before = commitActivation(before, "bow", { x: 3, y: 5 }, { type: "wait", unitId: "bow" });
    before = commitActivation(before, "medic", { x: 3, y: 4 }, { type: "wait", unitId: "medic" });
    const snapshot = structuredClone(before);
    const result = runEnemyTurnWithEvents(before);
    expect(result.state).toEqual(runEnemyTurn(before));
    expect(result.events).toEqual(resolveEnemyPhase(before.battle).events);
    expect(result.events.filter(event => event.kind === "attack").map(event => event.actorId)).toEqual(["foe-bow", "foe-scout"]);
    expect(result.events.at(-1)).toMatchObject({ kind: "phase", text: "Turn 2: player phase." });
    expect(result.state.rewards.pendingXp).toEqual({ guard: 0, bow: 0, medic: 0 });
    expectContiguousEvents(result.events, before, result.state);
    expect(before).toEqual(snapshot);
    expect(() => runEnemyTurnWithEvents(result.state)).toThrow();
  });

  test("natural enemy defeat reports strike, kill and final outcome before any replay", () => {
    let before = startEncounter(createPovState());
    for (let phase = 0; phase < 20; phase++) {
      before = endPlayerPhase(before);
      const result = runEnemyTurnWithEvents(before);
      expectContiguousEvents(result.events, before, result.state);
      if (result.state.screen === "results") {
        expect(result.events.slice(-3).map(event => event.kind)).toEqual(["attack", "kill", "defeat"]);
        expect(result.events.at(-3)!.targetId).toBe(result.events.at(-2)!.targetId);
        expect(result.events.at(-3)!.actorId).toBe(result.events.at(-2)!.actorId);
        expect(result.state.rewards.applied).toBe(false);
        expect(result.state.party).toEqual(result.state.checkpoint.party);
        expect(() => runEnemyTurnWithEvents(result.state)).toThrow();
        return;
      }
      before = result.state;
    }
    throw new Error("The unchanged encounter should reach defeat within its turn limit.");
  });

  test("victory events and rewards commit atomically while save/load never persists a playback queue", () => {
    const before = readyForLastObjective();
    const command = { type: "interact", unitId: "medic" } as const;
    const result = commitActivationWithEvents(before, "medic", { x: 5, y: 1 }, command);
    expect(result.state).toEqual(commitActivation(before, "medic", { x: 5, y: 1 }, command));
    expect(result.events.map(event => event.kind)).toEqual(["move", "objective", "victory"]);
    expect(result.state.screen).toBe("results");
    expect(result.state.rewards.applied).toBe(true);
    expect(result.state.party.guard.progression.xp).toBe(460);
    expect(result.state.party.bow.progression.xp).toBe(475);
    expect(result.state.party.medic.progression.xp).toBe(455);
    expectContiguousEvents(result.events, before, result.state);
    const entries = new Map<string, string>();
    const storage: SaveStorage = {
      getItem: key => entries.get(key) ?? null,
      setItem: (key, value) => { entries.set(key, value); },
      removeItem: key => { entries.delete(key); }
    };
    expect(saveGame(storage, result.state)).toEqual({ ok: true });
    expect(JSON.parse(entries.get(POV_SAVE_KEY)!).events).toBeUndefined();
    const restored = loadSave(storage);
    expect(restored.status).toBe("valid");
    if (restored.status !== "valid") throw new Error("Expected the ordinary v1 campaign save.");
    expect(restored.state).toEqual(result.state);
    expect(() => commitActivationWithEvents(restored.state, "medic", { x: 5, y: 1 }, command)).toThrow();
    expect(() => runEnemyTurnWithEvents(restored.state)).toThrow();
    expect(loadSave(storage)).toEqual(restored);
  });
});
