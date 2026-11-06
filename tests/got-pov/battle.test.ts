import { describe, expect, test, vi } from "vitest";
import { applyBattleAction, attackForecast, createBattle, reachableTiles, resolveEnemyPhase, validateBattle } from "../../src/got-pov/battle";
import { createBattleUnits, createParty, encounter } from "../../src/got-pov/catalog";
import type { BattleAction, BattleEvent, BattleState, BattleUnit } from "../../src/got-pov/types";

function unit(id: string, team: "player" | "enemy", x: number, y: number, overrides: Partial<BattleUnit> = {}): BattleUnit {
  return {
    id, name: id, classId: "soldier", team, position: { x, y }, hp: 20, maxHp: 20,
    power: 9, guard: 3, movement: 4, minRange: 1, maxRange: 1,
    healingPower: 0, healingCharges: 0, moved: false, acted: false, ...overrides
  };
}

function initial() { return createBattle("drill-1", createBattleUnits(createParty(), "fixed")); }
const includes = (state: BattleState, unitId: string, x: number, y: number) => reachableTiles(state, unitId).some(point => point.x === x && point.y === y);

describe("separate proof-of-value battle", () => {
  test("creates a detached neutral encounter with no imported reference-game metadata", () => {
    const units = createBattleUnits(createParty(), "fixed");
    const state = createBattle("drill", units);
    state.units[0].hp -= 1;
    state.units[0].position.x = 0;
    expect(units[0].hp).not.toBe(state.units[0].hp);
    expect(units[0].position).toEqual({ x: 1, y: 4 });
    expect(state).not.toHaveProperty("reference");
    expect(() => validateBattle(initial())).not.toThrow();
  });

  test("movement honors forest costs, blocked tiles, enemy occupancy and passage through allies", () => {
    const state = createBattle("routes", [unit("guard", "player", 1, 4, { movement: 1 }), unit("bow", "player", 1, 5), unit("foe", "enemy", 0, 4)]);
    expect(includes(state, "guard", 2, 4)).toBe(false); // Forest costs two.
    expect(includes(state, "guard", 1, 3)).toBe(true);
    expect(includes(state, "guard", 1, 5)).toBe(false); // Ally is traversable, not a stop.
    expect(includes(state, "guard", 0, 4)).toBe(false);
    state.units[0].movement = 2;
    expect(includes(state, "guard", 2, 4)).toBe(true);
    expect(includes(state, "guard", 2, 5)).toBe(true); // Through the adjacent ally.
    expect(includes(state, "guard", 3, 2)).toBe(false); // Wall.
    expect(reachableTiles(state, "missing")).toEqual([]);
  });

  test("a unit may move once then act once; rejected moves and reused activations are atomic", () => {
    const source = initial();
    const before = structuredClone(source);
    const transition = applyBattleAction(source, { type: "move", unitId: "guard", to: { x: 3, y: 4 } });
    expect(source).toEqual(before);
    expect(transition.state.units.find(candidate => candidate.id === "guard")).toMatchObject({ moved: true, acted: false, position: { x: 3, y: 4 } });
    const moved = structuredClone(transition.state);
    expect(() => applyBattleAction(transition.state, { type: "move", unitId: "guard", to: { x: 4, y: 4 } })).toThrow(/already moved/);
    expect(transition.state).toEqual(moved);
    const waited = applyBattleAction(transition.state, { type: "wait", unitId: "guard" });
    expect(() => applyBattleAction(waited.state, { type: "wait", unitId: "guard" })).toThrow();
    expect(reachableTiles(waited.state, "guard")).toEqual([]);
    expect(() => applyBattleAction(source, { type: "move", unitId: "guard", to: { x: 3, y: 2 } })).toThrow();
    expect(source).toEqual(before);
  });

  test("range-two bows reject adjacency and forecasts match capped resolved damage exactly", () => {
    const state = createBattle("range", [
      unit("bow", "player", 2, 5, { classId: "archer", minRange: 2, maxRange: 3, power: 50 }),
      unit("foe", "enemy", 4, 5, { hp: 4 })
    ]);
    expect(attackForecast(state, "bow", "foe")).toEqual({ damage: 4, targetHpAfter: 0 });
    const resolved = applyBattleAction(state, { type: "attack", unitId: "bow", targetId: "foe" });
    expect(resolved.events.filter(event => event.kind === "attack")).toEqual([expect.objectContaining({ actorId: "bow", targetId: "foe", amount: 4 })]);
    expect(resolved.events.filter(event => event.kind === "kill")).toHaveLength(1);
    expect(resolved.state.units[1].hp).toBe(0);
    expect(resolved.state.outcome).toBeUndefined(); // Signal still needs securing.
    state.units[1].position = { x: 3, y: 5 };
    expect(() => attackForecast(state, "bow", "foe")).toThrow(/range/);
    state.units[1].position = { x: 7, y: 5 };
    expect(() => applyBattleAction(state, { type: "attack", unitId: "bow", targetId: "foe" })).toThrow(/range/);
  });

  test("positive damage has a one-point floor but friendly and already-fallen targets are invalid", () => {
    const state = createBattle("damage", [
      unit("guard", "player", 2, 5, { power: 0 }), unit("medic", "player", 2, 6),
      unit("foe", "enemy", 3, 5, { guard: 200 })
    ]);
    expect(attackForecast(state, "guard", "foe").damage).toBe(1);
    const before = structuredClone(state);
    expect(() => applyBattleAction(state, { type: "attack", unitId: "guard", targetId: "medic" })).toThrow();
    state.units[2].hp = 0;
    expect(() => attackForecast(state, "guard", "foe")).toThrow();
    state.units[2].hp = before.units[2].hp;
    expect(state).toEqual(before);
  });

  test("effective adjacent care caps healing, spends one supply and ends the medic activation", () => {
    const state = createBattle("care", [
      unit("guard", "player", 2, 5, { hp: 17 }),
      unit("medic", "player", 2, 6, { classId: "field-medic", healingPower: 8, healingCharges: 3 }),
      unit("foe", "enemy", 7, 0)
    ]);
    const before = structuredClone(state);
    const result = applyBattleAction(state, { type: "heal", unitId: "medic", targetId: "guard" });
    expect(result.state.units[0].hp).toBe(20);
    expect(result.state.units[1]).toMatchObject({ healingCharges: 2, acted: true });
    expect(result.events.find(event => event.kind === "heal")).toMatchObject({ amount: 3, actorId: "medic", targetId: "guard" });
    expect(state).toEqual(before);
    const full = structuredClone(state); full.units[0].hp = 20;
    expect(() => applyBattleAction(full, { type: "heal", unitId: "medic", targetId: "guard" })).toThrow(/full health/);
    const empty = structuredClone(state); empty.units[1].healingCharges = 0;
    expect(() => applyBattleAction(empty, { type: "heal", unitId: "medic", targetId: "guard" })).toThrow(/supplies/);
    const distant = structuredClone(state); distant.units[0].position = { x: 4, y: 5 };
    expect(() => applyBattleAction(distant, { type: "heal", unitId: "medic", targetId: "guard" })).toThrow(/adjacent/);
    expect(() => applyBattleAction(state, { type: "heal", unitId: "medic", targetId: "medic" })).toThrow();
  });

  test("manual or last-unit phase ending prevents player commands until deterministic enemy resolution", () => {
    const source = initial();
    let state = source;
    for (const id of ["guard", "bow", "medic"]) state = applyBattleAction(state, { type: "wait", unitId: id }).state;
    expect(state.phase).toBe("enemy");
    expect(() => applyBattleAction(state, { type: "wait", unitId: "guard" })).toThrow();
    const before = structuredClone(state);
    const random = vi.spyOn(Math, "random").mockImplementation(() => { throw new Error("No global random"); });
    try {
      const first = resolveEnemyPhase(state);
      expect(first).toEqual(resolveEnemyPhase(state));
      expect(first.state.phase).toBe("player");
      expect(first.state.turn).toBe(2);
      expect(first.state.units.filter(candidate => candidate.team === "player").every(candidate => !candidate.acted && !candidate.moved)).toBe(true);
      expect(first.state.units.find(candidate => candidate.id === "foe-leader")!.position).toEqual({ x: 6, y: 1 });
      expect(first.events.some(event => event.kind === "move")).toBe(true);
      expect(random).not.toHaveBeenCalled();
    } finally { random.mockRestore(); }
    expect(state).toEqual(before);
    const manual = applyBattleAction(source, { type: "end-player-phase" }).state;
    expect(manual.phase).toBe("enemy");
    expect(manual.units.filter(candidate => candidate.team === "player").every(candidate => candidate.acted)).toBe(true);
    expect(() => resolveEnemyPhase(source)).toThrow();
  });

  test("aggressive AI chooses an eligible low-HP target and cannot overlap another living unit", () => {
    let state = createBattle("ai", [
      unit("guard", "player", 2, 5, { hp: 15 }), unit("medic", "player", 2, 6, { hp: 3 }),
      unit("foe-scout", "enemy", 4, 5, { power: 9, movement: 3 })
    ]);
    state = applyBattleAction(state, { type: "end-player-phase" }).state;
    const result = resolveEnemyPhase(state);
    expect(result.events.find(event => event.kind === "attack")).toMatchObject({ actorId: "foe-scout", targetId: "medic", amount: 3 });
    expect(result.state.units.find(candidate => candidate.id === "medic")!.hp).toBe(0);
    expect(result.state.outcome).toBeUndefined();
    expect(() => validateBattle(result.state)).not.toThrow();
  });

  test("a real kill and signal action satisfy both victory requirements exactly once", () => {
    let state = createBattle("victory", [
      unit("guard", "player", 5, 1, { power: 40 }), unit("bow", "player", 6, 2),
      unit("foe-leader", "enemy", 6, 1, { hp: 6 })
    ]);
    const kill = applyBattleAction(state, { type: "attack", unitId: "guard", targetId: "foe-leader" });
    expect(kill.state.outcome).toBeUndefined();
    expect(kill.state.objectiveSecured).toBe(false);
    state = kill.state;
    const secured = applyBattleAction(state, { type: "interact", unitId: "bow" });
    expect(secured.state.outcome).toBe("victory");
    expect(secured.events.map(event => event.kind)).toEqual(["objective", "victory"]);
    const allEvents = [...kill.events, ...secured.events];
    expect(new Set(allEvents.map(event => event.id)).size).toBe(allEvents.length);
    expect(allEvents.map(event => event.id)).toEqual(["victory:1", "victory:2", "victory:3", "victory:4"]);
    const before = structuredClone(secured.state);
    expect(() => applyBattleAction(secured.state, { type: "interact", unitId: "bow" })).toThrow(/unavailable/);
    expect(() => resolveEnemyPhase(secured.state)).toThrow();
    expect(secured.state).toEqual(before);
  });

  test("securing the signal early does not bypass surviving enemies", () => {
    const state = createBattle("early", [unit("guard", "player", 5, 1), unit("foe-leader", "enemy", 6, 1)]);
    const result = applyBattleAction(state, { type: "interact", unitId: "guard" });
    expect(result.state.objectiveSecured).toBe(true);
    expect(result.state.outcome).toBeUndefined();
    expect(result.events.filter(event => event.kind === "victory")).toEqual([]);
  });

  test("the unmodified training encounter is winnable through legal care, combat, enemy turns and the objective", () => {
    let state = initial();
    const events: BattleEvent[] = [];
    const act = (action: BattleAction) => {
      const result = applyBattleAction(state, action);
      state = result.state; events.push(...result.events);
    };
    const enemy = () => {
      expect(state.phase).toBe("enemy");
      const result = resolveEnemyPhase(state);
      state = result.state; events.push(...result.events);
    };
    act({ type: "heal", unitId: "medic", targetId: "guard" });
    act({ type: "move", unitId: "guard", to: { x: 4, y: 4 } });
    act({ type: "attack", unitId: "guard", targetId: "foe-scout" });
    act({ type: "move", unitId: "bow", to: { x: 3, y: 5 } });
    act({ type: "attack", unitId: "bow", targetId: "foe-scout" });
    enemy();
    act({ type: "move", unitId: "medic", to: { x: 2, y: 5 } });
    act({ type: "heal", unitId: "medic", targetId: "bow" });
    act({ type: "move", unitId: "guard", to: { x: 4, y: 5 } });
    act({ type: "attack", unitId: "guard", targetId: "foe-bow" });
    act({ type: "attack", unitId: "bow", targetId: "foe-bow" });
    enemy();
    act({ type: "move", unitId: "guard", to: { x: 6, y: 3 } });
    act({ type: "wait", unitId: "guard" });
    act({ type: "move", unitId: "bow", to: { x: 4, y: 2 } });
    act({ type: "attack", unitId: "bow", targetId: "foe-leader" });
    act({ type: "move", unitId: "medic", to: { x: 4, y: 5 } });
    act({ type: "wait", unitId: "medic" });
    enemy();
    act({ type: "move", unitId: "guard", to: { x: 6, y: 2 } });
    act({ type: "attack", unitId: "guard", targetId: "foe-leader" });
    act({ type: "attack", unitId: "bow", targetId: "foe-leader" });
    act({ type: "wait", unitId: "medic" });
    enemy();
    act({ type: "attack", unitId: "guard", targetId: "foe-leader" });
    act({ type: "move", unitId: "bow", to: { x: 5, y: 1 } });
    act({ type: "interact", unitId: "bow" });
    expect(state.outcome).toBe("victory");
    expect(state.turn).toBe(5);
    expect(state.units.filter(candidate => candidate.team === "player").every(candidate => candidate.hp > 0)).toBe(true);
    expect(events.filter(event => event.kind === "heal").map(event => event.amount)).toEqual([4, 8]);
    expect(events.filter(event => event.kind === "kill" && event.actorId && ["guard", "bow"].includes(event.actorId))).toHaveLength(3);
    expect(events.filter(event => event.kind === "victory")).toHaveLength(1);
    expect(new Set(events.map(event => event.id)).size).toBe(events.length);
  });

  test("all-party defeat and the encounter turn limit produce a final non-repeatable outcome", () => {
    let state = createBattle("loss", [unit("guard", "player", 5, 1, { hp: 1 }), unit("foe-leader", "enemy", 6, 1, { power: 200 })]);
    state = applyBattleAction(state, { type: "end-player-phase" }).state;
    const loss = resolveEnemyPhase(state);
    expect(loss.state.outcome).toBe("defeat");
    expect(loss.events.filter(event => event.kind === "defeat")).toHaveLength(1);
    expect(() => resolveEnemyPhase(loss.state)).toThrow();
    const limited = initial(); limited.turn = encounter.maxTurns;
    const limit = resolveEnemyPhase(applyBattleAction(limited, { type: "end-player-phase" }).state);
    expect(limit.state.outcome).toBe("defeat");
    expect(limit.state.turn).toBe(encounter.maxTurns);
    expect(limit.events.at(-1)?.text).toMatch(/turn limit/);
  });

  test("validation rejects corrupt maps, ranges, HP, IDs, metadata and unsupported outcomes", () => {
    const mutations: Array<(state: BattleState) => void> = [
      state => { state.encounterId = "unknown"; },
      state => { state.phase = "unknown" as never; },
      state => { state.turn = 0; },
      state => { state.eventSequence = -1; },
      state => { state.units[0].position = { x: 3, y: 2 }; },
      state => { state.units[0].position.x = NaN; },
      state => { state.units[0].hp = state.units[0].maxHp + 1; },
      state => { state.units[0].movement = 0.5; },
      state => { state.units[0].healingCharges = -1; },
      state => { state.units[0].maxRange = 0; },
      state => { state.units[0].classId = "unimplemented-class"; },
      state => { state.units[1].id = state.units[0].id; },
      state => { state.units[1].position = { ...state.units[0].position }; },
      state => { state.outcome = "victory"; },
      state => { state.outcome = "defeat"; }
    ];
    for (const mutate of mutations) {
      const state = initial(); mutate(state);
      const before = structuredClone(state);
      expect(() => validateBattle(state)).toThrow();
      expect(() => applyBattleAction(state, { type: "wait", unitId: "guard" })).toThrow();
      expect(state).toEqual(before);
    }
  });
});
