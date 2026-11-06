import { describe, expect, test } from "vitest";
import { applyBattleAction, createBattle, resolveEnemyPhase } from "../../src/got-pov/battle";
import { encounter } from "../../src/got-pov/catalog";
import { buildCombatClips, combatFrame, combatQueueLabel, combatStrikeLabel } from "../../src/got-pov/combatPresentation";
import type { BattleEvent, BattleState, BattleUnit } from "../../src/got-pov/types";

/** Neutral fixtures isolate committed presentation facts, not final class tuning. */
function fighter(id: string, team: "player" | "enemy", x: number, y: number, overrides: Partial<BattleUnit> = {}): BattleUnit {
  return {
    id, name: id, team, classId: "soldier", position: { x, y }, hp: 20, maxHp: 20,
    power: team === "player" ? 9 : 7, guard: 3, movement: 4, minRange: 1, maxRange: 1,
    healingPower: 0, healingCharges: 0, moved: false, acted: false,
    attackSpeed: team === "player" ? 8 : 4,
    loadoutId: team === "player" ? "training-sword" : "raider-blade", ...overrides
  };
}

function battle(overrides: Partial<BattleUnit> = {}, defender: Partial<BattleUnit> = {}): BattleState {
  return createBattle("release-visual", [
    fighter("guard", "player", 2, 5, overrides), fighter("foe", "enemy", 3, 5, defender)
  ], encounter.id, "exchange");
}

function attack(before: BattleState) {
  return applyBattleAction(before, { type: "attack", unitId: "guard", targetId: "foe" });
}

describe("release exchange presentation", () => {
  test("uses each participant's actual intermediate HP through opening, counter and follow-up", () => {
    const before = battle();
    const resolved = attack(before);
    const original = { before: structuredClone(before), after: structuredClone(resolved.state), events: structuredClone(resolved.events) };
    const clips = buildCombatClips(before, resolved.state, resolved.events);
    expect(clips.map(clip => [clip.strikeRole, clip.actor.id, clip.actor.hp, clip.target.hp, clip.hpAfter])).toEqual([
      ["initial", "guard", 20, 20, 14],
      ["counter", "foe", 14, 20, 16],
      ["followup", "guard", 16, 14, 8]
    ]);
    expect(new Set(clips.map(clip => clip.exchangeId))).toEqual(new Set([clips[0].id]));
    expect(clips[1].actor.acted).toBe(false);
    expect(clips.map(combatStrikeLabel)).toEqual(["Opening attack", "Counterattack", "Follow-up"]);
    expect(combatQueueLabel(clips, 0)).toBe("Exchange 1 of 1 · Strike 1 of 3");
    expect(combatQueueLabel(clips, 2)).toBe("Exchange 1 of 1 · Strike 3 of 3");
    clips[1].actor.hp = 1; clips[2].target.position.x = 0;
    expect(before).toEqual(original.before);
    expect(resolved.state).toEqual(original.after);
    expect(resolved.events).toEqual(original.events);
  });

  test("a faster defender follows its own counter with the correct updated attacker HP", () => {
    const before = battle({ attackSpeed: 4 }, { attackSpeed: 8 });
    const resolved = attack(before);
    const clips = buildCombatClips(before, resolved.state, resolved.events);
    expect(clips.map(clip => [clip.strikeRole, clip.actor.id, clip.actor.hp, clip.hpBefore, clip.hpAfter])).toEqual([
      ["initial", "guard", 20, 20, 14],
      ["counter", "foe", 14, 20, 16],
      ["followup", "foe", 14, 16, 12]
    ]);
    expect(clips[2].actor.acted).toBe(false);
    expect(resolved.state.units.find(unit => unit.id === "foe")!.acted).toBe(false);
  });

  test("a lethal counter ends the visual exchange with the original initiator defeated", () => {
    const before = battle({ hp: 3 }, { power: 12 });
    const resolved = attack(before);
    const clips = buildCombatClips(before, resolved.state, resolved.events);
    expect(clips).toHaveLength(2);
    expect(clips[1]).toMatchObject({ strikeRole: "counter", actor: { id: "foe", hp: 14 }, target: { id: "guard", hp: 3 }, hpAfter: 0, amount: 3, defeated: true });
    expect(combatFrame(clips[1], Infinity)).toMatchObject({ stage: "complete", targetAction: "defeat", displayTargetHp: 0 });
    expect(resolved.state.outcome).toBe("defeat");
  });

  test("a lethal follow-up belongs to that strike and leaves the same resolved HP after skip", () => {
    const before = battle({}, { hp: 11 });
    const resolved = attack(before);
    const canonical = structuredClone(resolved.state);
    const clips = buildCombatClips(before, resolved.state, resolved.events);
    const final = clips.at(-1)!;
    expect(final).toMatchObject({ strikeRole: "followup", hpBefore: 5, hpAfter: 0, amount: 5, defeated: true });
    expect(final.actor.hp).toBe(canonical.units.find(unit => unit.id === final.actor.id)!.hp);
    expect(final.hpAfter).toBe(canonical.units.find(unit => unit.id === final.target.id)!.hp);
    expect(combatFrame(final, Infinity, true)).toMatchObject({ stage: "complete", displayTargetHp: 0, targetAction: "defeat" });
    expect(resolved.state).toEqual(canonical);
  });

  test("range prevents a counter without suppressing a real ranged follow-up", () => {
    const before = createBattle("release-bow", [
      fighter("guard", "player", 1, 5, { classId: "archer", loadoutId: "short-bow", minRange: 2, maxRange: 3, attackSpeed: 8 }),
      fighter("foe", "enemy", 3, 5)
    ], encounter.id, "exchange");
    const resolved = attack(before);
    const clips = buildCombatClips(before, resolved.state, resolved.events);
    expect(clips.map(clip => clip.strikeRole)).toEqual(["initial", "followup"]);
    expect(clips.every(clip => clip.ranged)).toBe(true);
    expect(clips[1].actor.hp).toBe(20);
    expect(combatFrame(clips[1], 305).projectileProgress).toBeCloseTo(.5);
  });

  test("multiple enemy exchanges retain separate group labels and sequential reaction HP", () => {
    const source = createBattle("release-enemies", [
      fighter("guard", "player", 2, 5, { hp: 30, maxHp: 30, power: 8, attackSpeed: 2 }),
      fighter("foe-a", "enemy", 3, 5, { guard: 2, attackSpeed: 6 }),
      fighter("foe-b", "enemy", 2, 6, { guard: 2, attackSpeed: 6 })
    ], encounter.id, "exchange");
    const before = applyBattleAction(source, { type: "end-player-phase" }).state;
    const resolved = resolveEnemyPhase(before);
    const clips = buildCombatClips(before, resolved.state, resolved.events);
    expect(clips.map(clip => [clip.actor.id, clip.actor.hp, clip.hpBefore, clip.hpAfter])).toEqual([
      ["foe-a", 20, 30, 26], ["guard", 26, 20, 14], ["foe-a", 14, 26, 22],
      ["foe-b", 20, 22, 18], ["guard", 18, 20, 14], ["foe-b", 14, 18, 14]
    ]);
    expect(combatQueueLabel(clips, 4)).toBe("Exchange 2 of 2 · Strike 2 of 3");
    expect(combatFrame(clips.at(-1)!, Infinity).displayTargetHp).toBe(14);
    expect(resolved.state.units[0].hp).toBe(14);
  });

  test.each([
    ["missing exchange", (events: BattleEvent[]) => { delete events[0].exchangeId; }],
    ["missing role", (events: BattleEvent[]) => { delete events[0].strikeRole; }],
    ["reaction before opening", (events: BattleEvent[]) => { events[0].strikeRole = "counter"; }],
    ["another group's counter", (events: BattleEvent[]) => { events[1].exchangeId = "release-visual:999"; }],
    ["repeated counter", (events: BattleEvent[]) => { events[2].strikeRole = "counter"; }]
  ] as const)("rejects %s instead of labeling false combat facts", (_name, mutate) => {
    const before = battle();
    const resolved = attack(before);
    const events = structuredClone(resolved.events);
    mutate(events);
    expect(() => buildCombatClips(before, resolved.state, events)).toThrow(/exchange|counter|initial/i);
  });

  test("rejects a kill relabeled as a different strike", () => {
    const before = battle({ hp: 3 }, { power: 12 });
    const resolved = attack(before);
    const events = structuredClone(resolved.events);
    events.find(event => event.kind === "kill")!.strikeRole = "followup";
    expect(() => buildCombatClips(before, resolved.state, events)).toThrow(/kill/i);
  });

  test("fixed loadout/speed cannot change inside an otherwise matching visual transition", () => {
    const before = battle();
    const resolved = attack(before);
    const after = structuredClone(resolved.state);
    after.units[0].attackSpeed! += 1;
    expect(() => buildCombatClips(before, after, resolved.events)).toThrow(/identity/i);
  });

  test("the accepted single-strike demo retains ungrouped clips and labels", () => {
    const units = [fighter("guard", "player", 2, 5), fighter("foe", "enemy", 3, 5)];
    for (const unit of units) { delete unit.attackSpeed; delete unit.loadoutId; }
    const before = createBattle("legacy-visual", units);
    const resolved = attack(before);
    const clips = buildCombatClips(before, resolved.state, resolved.events);
    expect(clips).toHaveLength(1);
    expect(clips[0]).not.toHaveProperty("strikeRole");
    expect(clips[0]).not.toHaveProperty("exchangeId");
    expect(combatQueueLabel(clips, 0)).toBe("Action 1 of 1");
  });
});
