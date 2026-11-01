import { describe, expect, test } from "vitest";
import { createReferenceScenario } from "../../src/content/referenceScenario";
import { performAction } from "../../src/rules/actions";
import { getEffectiveStats } from "../../src/rules/stats";

describe("action and inventory rules", () => {
  test("equipping is free but waiting ends a unit turn", () => {
    const state = createReferenceScenario();

    performAction(state, { type: "equip", unitId: "knight", itemInstanceId: "knight-steel-sword" });
    expect(state.units.knight.equippedItemId).toBe("knight-steel-sword");
    expect(state.units.knight.hasActed).toBe(false);

    performAction(state, { type: "wait", unitId: "knight" });
    expect(state.units.knight.hasActed).toBe(true);
  });

  test("attacking consumes durability, awards damage, and ends the attacker turn", () => {
    const state = createReferenceScenario();
    state.units.knight.equippedItemId = "knight-iron-sword";

    const beforeUses = state.itemInstances["knight-iron-sword"].uses;
    const result = performAction(state, {
      type: "attack",
      attackerId: "knight",
      defenderId: "bandit",
      randomNumbers: [0, 99]
    });

    expect(result.kind).toBe("combat");
    expect(state.itemInstances["knight-iron-sword"].uses).toBe(beforeUses - 1);
    expect(state.units.knight.hasActed).toBe(true);
    expect(state.units.bandit.stats.hp).toBeLessThan(state.units.bandit.stats.maxHp);
  });

  test("trade swaps adjacent inventory entries without ending the active unit turn", () => {
    const state = createReferenceScenario();

    performAction(state, {
      type: "trade",
      unitId: "knight",
      targetId: "cleric",
      unitSlot: 0,
      targetSlot: 0
    });

    expect(state.units.knight.inventory[0]).toBe("cleric-heal");
    expect(state.units.cleric.inventory[0]).toBe("knight-iron-sword");
    expect(state.units.knight.hasActed).toBe(false);
  });

  test("rescue uses aid at least constitution and halves carrier speed and skill", () => {
    const state = createReferenceScenario();
    state.units.cavalier.position = { x: 1, y: 1 };

    performAction(state, { type: "rescue", unitId: "cavalier", targetId: "cleric" });

    expect(state.units.cavalier.rescuedUnitId).toBe("cleric");
    expect(state.units.cleric.carriedBy).toBe("cavalier");
    expect(getEffectiveStats(state, "cavalier").spd).toBe(Math.floor(state.units.cavalier.stats.spd / 2));
    expect(getEffectiveStats(state, "cavalier").skl).toBe(Math.floor(state.units.cavalier.stats.skl / 2));
  });

  test("vulneraries heal and consuming one ends the unit turn", () => {
    const state = createReferenceScenario();
    state.units.knight.stats.hp = 7;

    performAction(state, { type: "useItem", unitId: "knight", itemInstanceId: "knight-vulnerary" });

    expect(state.units.knight.stats.hp).toBe(17);
    expect(state.itemInstances["knight-vulnerary"].uses).toBe(2);
    expect(state.units.knight.hasActed).toBe(true);
  });
});
