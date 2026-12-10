import { describe, expect, test } from "vitest";
import { createReferenceScenario } from "../../src/content/referenceScenario";
import {
  forecastBindingBladeCandidate, forecastCombat, resolveBindingBladeCandidate, resolveCombat, resolveCombatDetailed
} from "../../src/rules/combat";
import { makeFixedRandom, twoRnSuccessRate } from "../../src/rules/random";

// These test legacy behavior during the FE6 evaluation, not a live FE6 mode.
// Source-derived targets and scope: docs/reference/fe6-mechanics-parity.md.
function fixture() {
  const state = createReferenceScenario();
  for (const row of state.map.tiles) for (const tile of row) tile.terrainId = "plains";
  state.units.knight.position = { x: 1, y: 1 };
  state.units.armor.position = { x: 2, y: 1 };
  Object.assign(state.units.knight.stats, { str: 10, skl: 10, lck: 0 });
  Object.assign(state.units.armor.stats, { hp: 40, maxHp: 40, def: 7, spd: 0, lck: 0 });
  return state;
}

describe("legacy rules while evaluating Binding Blade parity", () => {
  test("regular physical advantage uses legacy ±15 hit, not FE6 ±10", () => {
    const result = forecastCombat(fixture(), "knight", "armor");
    expect(result.attacker.triangle).toEqual({ hit: 15, damage: 1 });
    expect(result.defender.triangle).toEqual({ hit: -15, damage: -1 });
  });

  test("one reaver multiplies reversed legacy bonuses instead of FE6 sign reversal only", () => {
    const state = fixture();
    const sword = state.itemDefinitions.ironSword;
    if (sword.itemType !== "weapon") throw new Error("expected sword fixture");
    state.itemDefinitions.ironSword = { ...sword, reaver: true };
    const result = forecastCombat(state, "knight", "armor");
    expect(result.attacker.triangle).toEqual({ hit: -30, damage: -2 });
    expect(result.defender.triangle).toEqual({ hit: 30, damage: 2 });
  });

  test("legacy effective damage is unchanged and first strike uses the forecast", () => {
    const state = fixture();
    state.units.knight.equippedItemId = "knight-armorslayer";
    const before = structuredClone(state);
    const forecast = forecastCombat(state, "knight", "armor");
    expect(state).toEqual(before);
    expect(forecast.attacker.effectiveMultiplier).toBe(2);
    expect(forecast.attacker.damage).toBe(21);
    const result = resolveCombat(state, "knight", "armor", makeFixedRandom([99]));
    expect(result.forecast).toEqual(forecast);
    expect(result.rounds[0]).toMatchObject({
      actorId: "knight", hit: true, critical: false, baseDamage: 21, damage: 21, targetHpAfter: 19
    });
  });

  test("legacy 100 displayed hit has no RNG draw and does not inherit the cartridge endpoint", () => {
    let draws = 0;
    const random = { nextInt: () => { draws++; return 99; } };
    expect(twoRnSuccessRate(100, random)).toBe(true);
    expect(draws).toBe(0);
  });
});

describe("isolated Binding Blade arithmetic candidate", () => {
  test("uses ±10 in both standard triangles and reverses without doubling", () => {
    const state = fixture();
    const sword = state.itemDefinitions.ironSword;
    const axe = state.itemDefinitions.ironAxe;
    if (sword.itemType !== "weapon" || axe.itemType !== "weapon") throw new Error("expected weapons");
    const check = (hit: number, damage: number) => {
      const forecast = forecastBindingBladeCandidate(state, "knight", "armor");
      expect(forecast.attacker.triangle).toEqual({ hit, damage });
      expect(forecast.defender.triangle).toEqual({ hit: -hit, damage: -damage });
    };
    check(10, 1);
    state.itemDefinitions.ironSword = { ...sword, reaver: true };
    check(-10, -1);
    state.itemDefinitions.ironAxe = { ...axe, reaver: true };
    check(10, 1);
    state.itemDefinitions.ironSword = { ...sword, weaponType: "anima", damageKind: "magical" };
    state.itemDefinitions.ironAxe = { ...axe, weaponType: "light", damageKind: "magical" };
    // Equip use remains subject to existing generic rank restrictions.
    state.classes[state.units.knight.classId].weaponRanks = { anima: "C" };
    state.classes[state.units.armor.classId].weaponRanks = { light: "C" };
    check(10, 1);
  });

  test("uses 30 effective damage for both forecast and resolution without mutating inputs", () => {
    const state = fixture();
    state.units.knight.equippedItemId = "knight-armorslayer";
    const before = structuredClone(state);
    const forecast = forecastBindingBladeCandidate(state, "knight", "armor");
    expect(forecast.attacker.effectiveMultiplier).toBe(3);
    expect(forecast.attacker.damage).toBe(30);
    const result = resolveBindingBladeCandidate(state, "knight", "armor", makeFixedRandom([99]));
    expect(result.forecast).toEqual(forecast);
    expect(result.rounds[0]).toMatchObject({
      actorId: "knight", hit: true, critical: false, baseDamage: 30, damage: 30, targetHpAfter: 10
    });
    expect(state).toEqual(before);
    expect(forecastCombat(state, "knight", "armor").attacker.damage).toBe(21);
  });

  test("legacy ordinary and detailed entry points still produce the same state and random stream", () => {
    const base = fixture();
    const ordinary = structuredClone(base);
    const detailed = structuredClone(base);
    const first = resolveCombat(ordinary, "knight", "armor");
    const second = resolveCombatDetailed(detailed, "knight", "armor");
    expect({ forecast: second.forecast, rounds: second.rounds }).toEqual(first);
    expect(detailed).toEqual(ordinary);
    expect(detailed.rngState).not.toBe(base.rngState);
  });
});
