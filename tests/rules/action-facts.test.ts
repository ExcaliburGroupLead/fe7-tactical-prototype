import { describe, expect, test } from "vitest";
import { createReferenceScenario } from "../../src/content/referenceScenario";
import { createPlayableScenario } from "../../src/content/playableScenario";
import { actionError, performAction, performActionDetailed, type GameAction } from "../../src/rules/actions";
import { forecastCombat, resolveCombat, resolveCombatDetailed, type CombatStrikeFact } from "../../src/rules/combat";
import { battleRandom } from "../../src/rules/random";
import type { ActionFactsV1 } from "../../src/rules/actionFacts";
import type { GameState, WeaponDefinition } from "../../src/rules/types";

function combatFixture(): GameState {
  const state = createReferenceScenario();
  for (const row of state.map.tiles) for (const tile of row) tile.terrainId = "plains";
  for (const id of ["knight", "bandit"]) Object.assign(state.units[id].stats, { maxHp: 100, hp: 100, skl: 0, lck: 0 });
  (state.itemDefinitions.ironSword as WeaponDefinition).hit = 200;
  (state.itemDefinitions.ironAxe as WeaponDefinition).hit = 200;
  return state;
}
function strikes(facts: ActionFactsV1): CombatStrikeFact[] {
  return facts.effects.flatMap(effect => effect.kind === "combat-strike" ? [effect.strike] : []);
}
function compare(state: GameState, action: GameAction) {
  const legacy = structuredClone(state), before = structuredClone(state);
  const expected = performAction(legacy, action);
  const detailed = performActionDetailed(state, action);
  expect(detailed.result).toEqual(expected); expect(state).toEqual(legacy);
  expect(detailed.facts.rngBefore).toBe(before.rngState); expect(detailed.facts.rngAfter).toBe(state.rngState);
  expect(Object.keys(state).sort()).toEqual(Object.keys(legacy).sort());
  expect(JSON.stringify(state)).toBe(JSON.stringify(legacy));
  return detailed;
}

describe("additive canonical action facts", () => {
  test("combat detailed and legacy paths draw the same recorded random stream once", () => {
    const legacy = combatFixture(), detailed = structuredClone(legacy);
    (legacy.itemDefinitions.ironSword as WeaponDefinition).hit = 65;
    detailed.itemDefinitions = structuredClone(legacy.itemDefinitions);
    const draws: number[][] = [[], []];
    const random = (state: GameState, index: number) => {
      const source = battleRandom(state);
      return { nextInt: (max: number) => { const value = source.nextInt(max); draws[index].push(value); return value; } };
    };
    const old = resolveCombat(legacy, "knight", "bandit", random(legacy, 0));
    const next = resolveCombatDetailed(detailed, "knight", "bandit", random(detailed, 1));
    expect({ forecast: next.forecast, rounds: next.rounds }).toEqual(old);
    expect(detailed).toEqual(legacy); expect(draws[0].length).toBeGreaterThan(0); expect(draws[1]).toEqual(draws[0]);
    expect(Object.keys(old).sort()).toEqual(["forecast", "rounds"]);
  });

  test("counter and follow-up retain ordered exact identity and sequential HP", () => {
    const state = combatFixture(); state.units.knight.stats.spd = 16;
    const { result, facts } = compare(state, { type: "attack", attackerId: "knight", defenderId: "bandit" });
    expect(Object.keys(result).sort()).toEqual(["kind", "rounds"]);
    const rounds = strikes(facts); expect(rounds.map(round => round.actorId)).toEqual(["knight", "bandit", "knight"]);
    expect(rounds.map(round => round.weaponInstanceId)).toEqual(["knight-iron-sword", "bandit-iron-axe", "knight-iron-sword"]);
    expect(rounds[2].targetHpBefore).toBe(rounds[0].targetHpAfter);
    for (const round of rounds) {
      expect(round.effectiveDamage).toBe(round.targetHpBefore - round.targetHpAfter);
      expect(round.usesAfter).toBe(round.usesBefore - 1);
    }
    expect(facts).toMatchObject({ schemaVersion: 1, actorId: "knight", stage: "action", phase: "player", turn: 1, randomSource: "saved-stream" });
    expect(facts.units.knight.after).toEqual(state.units.knight);
  });

  test.each(["physical", "magical"] as const)("%s miss records actual uses rather than inferring a hit", damageKind => {
    const state = combatFixture(), weapon = state.itemDefinitions.ironSword as WeaponDefinition;
    weapon.hit = 0; weapon.damageKind = damageKind;
    const { facts } = compare(state, { type: "attack", attackerId: "knight", defenderId: "bandit", randomNumbers: [99] });
    const first = strikes(facts)[0];
    expect(first).toMatchObject({ hit: false, critical: false, damage: 0, effectiveDamage: 0, usesBefore: 46, usesAfter: damageKind === "physical" ? 46 : 45 });
    expect(first.targetHpBefore).toBe(first.targetHpAfter);
    expect(facts.randomSource).toBe("fixed-test-values"); expect(facts.rngAfter).toBe(facts.rngBefore);
  });

  test("a successful zero-damage strike is distinct from a miss", () => {
    const state = combatFixture(); state.units.bandit.stats.def = 100;
    const { facts } = compare(state, { type: "attack", attackerId: "knight", defenderId: "bandit" });
    expect(strikes(facts)[0]).toMatchObject({ hit: true, damage: 0, effectiveDamage: 0, usesBefore: 46, usesAfter: 45 });
  });

  test("critical overkill records actual HP loss and objective outcome without a repeated kill", () => {
    const state = combatFixture(); state.units.bandit.stats.hp = 1; state.objective = { type: "defeat-boss", bossId: "bandit" };
    (state.itemDefinitions.ironSword as WeaponDefinition).crit = 100;
    const { facts } = compare(state, { type: "attack", attackerId: "knight", defenderId: "bandit" });
    const rounds = strikes(facts); expect(rounds).toHaveLength(1);
    expect(rounds[0]).toMatchObject({ critical: true, targetHpBefore: 1, targetHpAfter: 0, effectiveDamage: 1 });
    expect(rounds[0].damage).toBe(rounds[0].baseDamage * 3); expect(rounds[0].damage).toBeGreaterThan(1);
    expect(facts.outcomeBefore).toEqual({}); expect(facts.outcomeAfter).toEqual({ victory: "defeat-boss" });
  });

  test("last-use Brave pair retains the broken weapon identity after the equipped pointer disappears", () => {
    const state = combatFixture(); (state.itemDefinitions.ironSword as WeaponDefinition).brave = true;
    state.units.knight.stats.spd = 16; state.itemInstances["knight-iron-sword"].uses = 1;
    const { facts } = compare(state, { type: "attack", attackerId: "knight", defenderId: "bandit" });
    const own = strikes(facts).filter(round => round.actorId === "knight");
    expect(own).toHaveLength(2);
    expect(own.map(round => [round.weaponInstanceId, round.weaponDefinitionId, round.usesBefore, round.usesAfter])).toEqual([
      ["knight-iron-sword", "ironSword", 1, 0], ["knight-iron-sword", "ironSword", 0, 0]
    ]);
    expect(state.units.knight.equippedItemId).toBe("knight-steel-sword");
    expect(own.every(round => round.weaponInstanceId !== state.units.knight.equippedItemId)).toBe(true);
  });

  test("staff records effective healing and exhausted instance even after inventory removal", () => {
    const state = createReferenceScenario(); state.units.knight.stats.hp--; state.itemInstances["cleric-heal"].uses = 1;
    const { facts } = compare(state, { type: "staff", unitId: "cleric", targetId: "knight", itemInstanceId: "cleric-heal" });
    expect(facts.effects).toEqual([{ kind: "staff", actorId: "cleric", targetId: "knight", itemInstanceId: "cleric-heal", itemDefinitionId: "heal", effect: "heal", hpBefore: 23, hpAfter: 24, effectiveHealing: 1, usesBefore: 1, usesAfter: 0 }]);
    expect(state.units.cleric.inventory).not.toContain("cleric-heal"); expect(facts.randomSource).toBe("none");
  });

  test("healing item records actual self-heal and finite use without inventing staff rewards", () => {
    const state = createReferenceScenario(); state.units.knight.stats.hp = 22; state.itemInstances["knight-vulnerary"].uses = 1;
    const { facts } = compare(state, { type: "useItem", unitId: "knight", itemInstanceId: "knight-vulnerary" });
    expect(facts.effects).toEqual([{ kind: "item", actorId: "knight", targetId: "knight", itemInstanceId: "knight-vulnerary", itemDefinitionId: "vulnerary", effect: "heal", hpBefore: 22, hpAfter: 24, effectiveHealing: 2, usesBefore: 1, usesAfter: 0 }]);
    expect(facts.units.knight.before.hasActed).toBe(false); expect(facts.units.knight.after.hasActed).toBe(true);
  });

  test("returned facts detach action, units, inventory, activation and strikes from live state and legacy result", () => {
    const state = combatFixture(), action: GameAction = { type: "attack", attackerId: "knight", defenderId: "bandit", randomNumbers: [99] };
    const { facts, result } = performActionDetailed(state, action), saved = structuredClone(state), oldResult = structuredClone(result);
    facts.units.knight.after.stats.hp = 0; facts.units.knight.before.inventory.length = 0;
    strikes(facts)[0].targetHpAfter = -1;
    if (facts.action.type === "attack") facts.action.randomNumbers!.push(1);
    expect(state).toEqual(saved); expect(result).toEqual(oldResult);
    expect(action.randomNumbers).toEqual([99]);
    const movement = createPlayableScenario();
    const moved = performActionDetailed(movement, { type: "move", unitId: "lord", to: { x: 1, y: 4 } });
    const anchor = structuredClone(movement.activation); moved.facts.activationAfter!.origin.x = 999;
    expect(movement.activation).toEqual(anchor);
  });

  test("Take facts retain all three before/after links without a second support reducer", () => {
    const state = createReferenceScenario(); state.units.cavalier.position = { x: 1, y: 0 };
    state.units.knight.position = { x: 1, y: 1 }; state.units.knight.rescuedUnitId = "lord"; state.units.lord.carriedBy = "knight";
    const { facts } = compare(state, { type: "take", unitId: "cavalier", targetId: "knight" });
    expect(Object.keys(facts.units).sort()).toEqual(["cavalier", "knight", "lord"]);
    expect(facts.units.lord.before.carriedBy).toBe("knight"); expect(facts.units.lord.after.carriedBy).toBe("cavalier");
    expect(facts.effects).toEqual([]); expect(facts.activationAfter?.committed).toBe(true);
  });

  test("movement and cancellation facts are labeled reversible and have no effect awards", () => {
    const state = createPlayableScenario(), origin = structuredClone(state.units.lord.position);
    const moved = compare(state, { type: "move", unitId: "lord", to: { x: 1, y: 4 } });
    expect(moved.facts.stage).toBe("movement-preview"); expect(moved.facts.effects).toEqual([]);
    const canceled = compare(state, { type: "cancel", unitId: "lord" });
    expect(canceled.facts.stage).toBe("movement-rollback"); expect(state.units.lord.position).toEqual(origin);
    expect(canceled.facts.activationAfter).toBeUndefined();
  });

  test("enemy-phase detailed action retains exact actor/phase metadata", () => {
    const state = combatFixture(); state.phase = "enemy";
    const { facts } = compare(state, { type: "attack", attackerId: "bandit", defenderId: "knight" });
    expect(facts.phase).toBe("enemy"); expect(facts.actorId).toBe("bandit");
  });

  test("failed/stale actions throw without facts or partial state and repeated queries are pure", () => {
    const state = createReferenceScenario(); state.units.knight.stats.hp--;
    const staff: GameAction = { type: "staff", unitId: "cleric", targetId: "knight", itemInstanceId: "cleric-heal" };
    expect(actionError(state, staff)).toBeUndefined(); state.units.knight.stats.hp++;
    const before = structuredClone(state);
    for (let i = 0; i < 4; i++) {
      expect(actionError(state, staff)).toMatch(/No eligible/);
      expect(() => performActionDetailed(state, staff)).toThrow(/No eligible/);
      forecastCombat(state, "knight", "bandit");
    }
    expect(state).toEqual(before);
    const active = combatFixture(); performActionDetailed(active, { type: "wait", unitId: "knight" });
    const ended = structuredClone(active);
    expect(() => performActionDetailed(active, { type: "attack", attackerId: "knight", defenderId: "bandit" })).toThrow(/cannot act/);
    expect(active).toEqual(ended);
  });
});
