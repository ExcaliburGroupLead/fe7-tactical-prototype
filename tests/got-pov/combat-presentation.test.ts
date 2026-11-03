import { describe, expect, test } from "vitest";
import { applyBattleAction, createBattle, resolveEnemyPhase } from "../../src/got-pov/battle";
import { createBattleUnits, createParty } from "../../src/got-pov/catalog";
import { buildCombatClips, combatDuration, combatFrame } from "../../src/got-pov/combatPresentation";
import type { BattleEvent, BattleState, BattleUnit } from "../../src/got-pov/types";

function unit(id: string, team: "player" | "enemy", x: number, y: number, overrides: Partial<BattleUnit> = {}): BattleUnit {
  return { id, name: id, classId: "soldier", team, position: { x, y }, hp: 20, maxHp: 20,
    power: 9, guard: 3, movement: 4, minRange: 1, maxRange: 1, healingPower: 0,
    healingCharges: 0, moved: false, acted: false, ...overrides };
}

function strike(lethal = false) {
  const before = createBattle("animation", [
    unit("guard", "player", 2, 5, { power: lethal ? 100 : 9 }),
    unit("foe", "enemy", 3, 5, { hp: lethal ? 4 : 20 })
  ]);
  return { before, transition: applyBattleAction(before, { type: "attack", unitId: "guard", targetId: "foe" }) };
}

describe("resolved combat presentation", () => {
  test("builds a detached strike without changing the already resolved battle", () => {
    const { before, transition } = strike();
    const originalBefore = structuredClone(before), originalAfter = structuredClone(transition.state), originalEvents = structuredClone(transition.events);
    const clips = buildCombatClips(before, transition.state, transition.events);
    expect(clips).toHaveLength(1);
    expect(clips[0]).toMatchObject({ id: "animation:1", type: "attack", hpBefore: 20, hpAfter: 14, amount: 6, defeated: false, ranged: false, durationMs: 900 });
    expect(clips[0].actor.id).toBe("guard");
    expect(clips[0].target).toMatchObject({ id: "foe", hp: 20 });
    clips[0].actor.position.x = 7;
    clips[0].target.hp = 1;
    expect(before).toEqual(originalBefore);
    expect(transition.state).toEqual(originalAfter);
    expect(transition.events).toEqual(originalEvents);
  });

  test("attaches defeat to the capped killing strike instead of replaying damage", () => {
    const { before, transition } = strike(true);
    expect(transition.events.map(event => event.kind)).toContain("kill");
    const clips = buildCombatClips(before, transition.state, transition.events);
    expect(clips).toHaveLength(1);
    expect(clips[0]).toMatchObject({ amount: 4, hpBefore: 4, hpAfter: 0, defeated: true });
    expect(combatFrame(clips[0], 429).targetAction).toBe("ready");
    expect(combatFrame(clips[0], 430)).toMatchObject({ targetAction: "defeat", displayTargetHp: 0 });
    expect(combatFrame(clips[0], 900)).toMatchObject({ stage: "complete", targetAction: "defeat", displayTargetHp: 0 });
  });

  test("reconstructs intermediate target HP in the reducer's actual enemy attack order", () => {
    const source = createBattle("enemy-queue", [
      unit("guard", "player", 2, 5, { guard: 0 }),
      unit("foe-a", "enemy", 3, 5, { power: 5 }),
      unit("foe-b", "enemy", 2, 6, { power: 8 })
    ]);
    const before = applyBattleAction(source, { type: "end-player-phase" }).state;
    const after = resolveEnemyPhase(before);
    const clips = buildCombatClips(before, after.state, after.events);
    expect(clips.map(clip => [clip.actor.id, clip.hpBefore, clip.hpAfter, clip.target.hp])).toEqual([
      ["foe-a", 20, 15, 20], ["foe-b", 15, 7, 15]
    ]);
    expect(after.state.units.find(entry => entry.id === "guard")!.hp).toBe(7);
  });

  test("presents the real encounter's two attacks and final defeat against the same target in order", () => {
    let state = createBattle("natural-queue", createBattleUnits(createParty(), "fixed"));
    for (let turn = 0; turn < 2; turn++) {
      state = resolveEnemyPhase(applyBattleAction(state, { type: "end-player-phase" }).state).state;
    }
    const before = applyBattleAction(state, { type: "end-player-phase" }).state;
    const resolved = resolveEnemyPhase(before);
    const clips = buildCombatClips(before, resolved.state, resolved.events);
    expect(clips.map(clip => [clip.actor.id, clip.target.id, clip.hpBefore, clip.hpAfter, clip.defeated])).toEqual([
      ["foe-bow", "bow", 11, 3, false], ["foe-scout", "bow", 3, 0, true]
    ]);
    expect(clips[1].actor.position).toEqual(resolved.state.units.find(unit => unit.id === "foe-scout")!.position);
    expect(clips[0].target.hp).toBe(11);
    expect(clips[1].target.hp).toBe(3);
  });

  test("uses the committed movement endpoint for a moving attacker", () => {
    const before = createBattle("move-attack", [unit("guard", "player", 0, 5), unit("foe", "enemy", 3, 5)]);
    const move = applyBattleAction(before, { type: "move", unitId: "guard", to: { x: 2, y: 5 } });
    const attack = applyBattleAction(move.state, { type: "attack", unitId: "guard", targetId: "foe" });
    const clips = buildCombatClips(before, attack.state, [...move.events, ...attack.events]);
    expect(clips[0].actor.position).toEqual({ x: 2, y: 5 });
    expect(before.units[0].position).toEqual({ x: 0, y: 5 });
  });

  test("uses a projectile presentation for a resolved ranged attack", () => {
    const before = createBattle("bow", [
      unit("bow", "player", 1, 5, { classId: "archer", minRange: 2, maxRange: 3 }), unit("foe", "enemy", 3, 5)
    ]);
    const result = applyBattleAction(before, { type: "attack", unitId: "bow", targetId: "foe" });
    const clip = buildCombatClips(before, result.state, result.events)[0];
    expect(clip.ranged).toBe(true);
    expect(combatFrame(clip, 179).projectileProgress).toBeNull();
    expect(combatFrame(clip, 180).projectileProgress).toBe(0);
    expect(combatFrame(clip, 305).projectileProgress).toBeCloseTo(0.5);
    expect(combatFrame(clip, 430).projectileProgress).toBe(1);
    expect(combatFrame(clip, 620).projectileProgress).toBeNull();
  });

  test("presents effective care capped to missing HP without inventing extra healing", () => {
    const before = createBattle("care", [
      unit("guard", "player", 2, 5, { hp: 17 }),
      unit("medic", "player", 2, 6, { classId: "field-medic", healingPower: 10, healingCharges: 3 }),
      unit("foe", "enemy", 7, 0)
    ]);
    const result = applyBattleAction(before, { type: "heal", unitId: "medic", targetId: "guard" });
    const [clip] = buildCombatClips(before, result.state, result.events);
    expect(clip).toMatchObject({ type: "heal", amount: 3, hpBefore: 17, hpAfter: 20, defeated: false, ranged: false, durationMs: 650 });
    expect(combatFrame(clip, 279).displayTargetHp).toBe(17);
    expect(combatFrame(clip, 280)).toMatchObject({ displayTargetHp: 20, targetAction: "healed" });
  });

  test("HP changes only at the normal impact boundary and remains final after skip", () => {
    const { before, transition } = strike();
    const [clip] = buildCombatClips(before, transition.state, transition.events);
    expect([0, 179, 180, 429].map(time => combatFrame(clip, time).displayTargetHp)).toEqual([20, 20, 20, 20]);
    expect(combatFrame(clip, 430)).toMatchObject({ stage: "impact", displayTargetHp: 14 });
    expect(combatFrame(clip, 620)).toMatchObject({ stage: "recover", displayTargetHp: 14 });
    expect(combatFrame(clip, Infinity)).toMatchObject({ stage: "complete", displayTargetHp: 14, progress: 1, actorAction: "ready" });
    expect(transition.state.units[1].hp).toBe(14);
  });

  test("reduced motion keeps readable final feedback without a projectile or actor motion", () => {
    const { before, transition } = strike();
    const [clip] = buildCombatClips(before, transition.state, transition.events);
    expect(combatDuration(clip)).toBe(900);
    expect(combatDuration(clip, true)).toBe(180);
    expect(combatFrame(clip, 0, true)).toMatchObject({ stage: "impact", displayTargetHp: 14, actorAction: "ready", targetAction: "hurt", projectileProgress: null });
    expect(combatFrame(clip, 179, true).stage).toBe("impact");
    expect(combatFrame(clip, 180, true)).toMatchObject({ stage: "complete", displayTargetHp: 14 });
  });

  test("wait/phase/outcome events and a loaded unchanged save do not manufacture a combat replay", () => {
    const before = createBattle("quiet", [unit("guard", "player", 0, 5), unit("foe", "enemy", 7, 0)]);
    const result = applyBattleAction(before, { type: "wait", unitId: "guard" });
    expect(buildCombatClips(before, result.state, result.events)).toEqual([]);
    const loaded = JSON.parse(JSON.stringify(result.state)) as BattleState;
    expect(buildCombatClips(loaded, loaded, [])).toEqual([]);
  });

  test.each([
    ["a changed damage amount", (events: BattleEvent[]) => { events[0].amount = 19; }],
    ["a missing actor", (events: BattleEvent[]) => { events[0].actorId = "missing"; }],
    ["an out-of-order ID", (events: BattleEvent[]) => { events[0].id = "animation:999"; }],
    ["a duplicate event", (events: BattleEvent[]) => { events.push(structuredClone(events[0])); }]
  ] as const)("rejects %s instead of presenting a false resolved result", (_label, mutate) => {
    const { before, transition } = strike();
    const events = structuredClone(transition.events);
    mutate(events);
    const canonical = structuredClone(transition.state);
    expect(() => buildCombatClips(before, transition.state, events)).toThrow();
    expect(transition.state).toEqual(canonical);
  });

  test("rejects an orphaned or missing kill record", () => {
    const { before, transition } = strike(true);
    const missing = transition.events.filter(event => event.kind !== "kill");
    const missingAfter = structuredClone(transition.state); missingAfter.eventSequence = before.eventSequence + missing.length;
    missing.forEach((event, index) => { event.id = `${before.instanceId}:${before.eventSequence + index + 1}`; });
    expect(() => buildCombatClips(before, missingAfter, missing)).toThrow(/kill/i);
    const ordinary = strike();
    const orphan: BattleEvent = { id: `animation:${ordinary.transition.state.eventSequence + 1}`, kind: "kill", actorId: "guard", targetId: "foe", text: "false death" };
    const after = structuredClone(ordinary.transition.state); after.eventSequence += 1;
    expect(() => buildCombatClips(ordinary.before, after, [...ordinary.transition.events, orphan])).toThrow(/kill/i);
  });

  test("rejects nonfinite elapsed values but clamps negative time to preparation", () => {
    const { before, transition } = strike();
    const [clip] = buildCombatClips(before, transition.state, transition.events);
    expect(combatFrame(clip, -10)).toMatchObject({ stage: "prepare", progress: 0, displayTargetHp: 20 });
    expect(() => combatFrame(clip, NaN)).toThrow();
    expect(() => combatFrame(clip, -Infinity)).toThrow();
  });
});
