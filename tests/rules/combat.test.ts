import { describe, expect, test } from "vitest";
import { createReferenceScenario } from "../../src/content/referenceScenario";
import { forecastCombat, resolveCombat } from "../../src/rules/combat";
import { makeFixedRandom, makeSeededRandom, twoRnSuccessRate } from "../../src/rules/random";

describe("combat formulas", () => {
  test("attack speed only loses weight above constitution and doubles at a four point gap", () => {
    const state = createReferenceScenario();
    const attacker = state.units.knight;
    attacker.stats.spd = 14;
    attacker.stats.con = 8;

    attacker.equippedItemId = "knight-steel-sword";
    let forecast = forecastCombat(state, "knight", "bandit");
    expect(forecast.attacker.attackSpeed).toBe(12);
    expect(forecast.attacker.followUp).toBe(false);

    attacker.equippedItemId = "knight-iron-sword";
    forecast = forecastCombat(state, "knight", "bandit");
    expect(forecast.attacker.attackSpeed).toBe(14);
    expect(forecast.attacker.followUp).toBe(true);
  });

  test("weapon triangle adjusts hit and damage and English effectiveness uses a double coefficient", () => {
    const state = createReferenceScenario();
    state.units.knight.stats.str = 10;
    state.units.knight.stats.skl = 10;
    state.units.knight.stats.lck = 0;
    state.units.armor.stats.def = 7;
    state.units.armor.stats.spd = 0;
    state.units.armor.stats.lck = 0;

    state.units.knight.equippedItemId = "knight-armorslayer";
    const forecast = forecastCombat(state, "knight", "armor");

    expect(forecast.attacker.triangle.damage).toBe(1);
    expect(forecast.attacker.triangle.hit).toBe(15);
    expect(forecast.attacker.effectiveMultiplier).toBe(2);
    expect(forecast.attacker.damage).toBe(21);
    expect(forecast.attacker.hit).toBe(100);
  });

  test("counterattacks only happen when defender range reaches the attacker", () => {
    const state = createReferenceScenario();
    state.units.archer.position = { x: 3, y: 1 };
    state.units.knight.position = { x: 1, y: 1 };
    state.units.archer.equippedItemId = "archer-iron-bow";
    state.units.knight.equippedItemId = "knight-iron-sword";

    const forecast = forecastCombat(state, "archer", "knight");

    expect(forecast.range).toBe(2);
    expect(forecast.defender.canCounter).toBe(false);
  });

  test("critical hits triple final damage after hit success", () => {
    const state = createReferenceScenario();
    state.units.knight.stats.skl = 40;
    state.units.knight.equippedItemId = "knight-iron-sword";

    const result = resolveCombat(state, "knight", "bandit", makeFixedRandom([0, 0, 0]));
    const strike = result.rounds[0];

    expect(strike.hit).toBe(true);
    expect(strike.critical).toBe(true);
    expect(strike.damage).toBe(strike.baseDamage * 3);
  });

  test("displayed 70 hit converges near the documented two random number probability", () => {
    const random = makeSeededRandom(7);
    let hits = 0;

    for (let i = 0; i < 20000; i += 1) {
      if (twoRnSuccessRate(70, random)) {
        hits += 1;
      }
    }

    const rate = hits / 20000;
    expect(rate).toBeGreaterThan(0.81);
    expect(rate).toBeLessThan(0.835);
  });
});
