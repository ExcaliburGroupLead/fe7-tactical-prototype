import { describe, expect, it } from "vitest";
import { createHighRoad, HIGH_ROAD_EXIT, HIGH_ROAD_PARTY, HighRoadEscape } from "../../dev/level-design/high-road-scenario";
import { createReferenceScenario } from "../../src/content/referenceScenario";
import { evaluateObjective } from "../../src/rules/objectives";

function select(s: HighRoadEscape, id: string) { s.battle.clickTile(s.battle.state.units[id].position); }
function move(s: HighRoadEscape, id: string, x: number, y: number) {
  select(s, id);
  s.battle.clickTile({ x, y });
}
function wait(s: HighRoadEscape, id: string, x: number, y: number) {
  move(s, id, x, y);
  s.battle.execute({ type: "wait", unitId: id });
}
function nextPlayer(s: HighRoadEscape) {
  for (let i = 0; i < 16 && s.battle.state.phase !== "player" && s.outcome() === "in-progress"; i++) s.battle.enemyStep();
}

describe("High Road dev escape preview", () => {
  it("uses stock unit stats, bow rules and a visibly passable exit", () => {
    const s = createHighRoad(), ref = createReferenceScenario();
    expect(s.units.traveler.stats).toEqual(ref.units.lord.stats);
    expect(s.units.bow.stats).toEqual(ref.units.archer.stats);
    expect(s.units.bow.faction).toBe("player");
    expect(s.units.axe.stats).toEqual(ref.units.bandit.stats);
    expect(s.units.axe.equippedItemId).not.toEqual(s.units["raider-north"].equippedItemId);
    expect(HIGH_ROAD_PARTY.map(id => s.units[id].name)).toEqual(["Catelyn", "Bronn", "Tyrion", "Morrec"]);
    expect(s.itemDefinitions.ironBow).toEqual(ref.itemDefinitions.ironBow);
    expect(s.map.tiles[HIGH_ROAD_EXIT.y][HIGH_ROAD_EXIT.x].terrainId).toBe("plains");
    expect(s.requiredUnitIds).toEqual(HIGH_ROAD_PARTY);
  });

  it("refuses invalid, previewed or canceled exits; all four explicit exits win", () => {
    const s = new HighRoadEscape();
    expect(() => s.escape()).toThrow();
    wait(s, "escort", 5, 2);
    wait(s, "traveler", 4, 2);
    wait(s, "bow", 3, 3);
    wait(s, "axe", 2, 2);
    nextPlayer(s);
    move(s, "escort", 7, 2);
    expect(s.canEscape()).toBe(true);
    expect(s.escapedIds()).toEqual([]);
    expect(s.outcome()).toBe("in-progress");
    s.battle.cancel();
    expect(s.canEscape()).toBe(false);
    expect(() => s.escape()).toThrow();
    s.battle.clickTile(HIGH_ROAD_EXIT);
    s.escape();
    expect(s.escapedIds()).toEqual(["escort"]);
    expect(s.battle.state.units.escort).toBeUndefined();
    expect(s.outcome()).toBe("in-progress");
    move(s, "traveler", 7, 2);
    s.escape();
    expect(s.outcome()).toBe("in-progress");
    move(s, "axe", 7, 2);
    s.escape();
    expect(s.escapedIds()).toEqual(["escort", "traveler", "axe"]);
    expect(s.outcome()).toBe("in-progress");
    move(s, "bow", 7, 2);
    expect(s.canEscape()).toBe(true);
    expect(s.outcome()).toBe("in-progress");
    s.escape();
    expect(s.escapedIds()).toEqual(["escort", "traveler", "axe", "bow"]);
    expect(s.outcome()).toBe("escaped");
    expect(() => s.escape()).toThrow();
    expect(s.escapedIds()).toHaveLength(4);
    expect(s.battle.state.units["raider-north"].stats.hp).toBeGreaterThan(0);
    s.reset();
    expect(s.escapedIds()).toEqual([]);
    expect(s.battle.state.units.escort).toBeDefined();
    expect(s.outcome()).toBe("in-progress");
  });

  it("Wait at the marked exit blocks the lane until the same unit escapes next turn", () => {
    const s = new HighRoadEscape();
    for (const unit of Object.values(s.battle.state.units)) if (unit.faction === "enemy") unit.stats.hp = 0;
    wait(s, "escort", 5, 2);
    wait(s, "traveler", 4, 2);
    wait(s, "bow", 3, 3);
    wait(s, "axe", 2, 2);
    nextPlayer(s);
    move(s, "escort", 7, 2);
    expect(s.canEscape()).toBe(true);
    s.battle.execute({ type: "wait", unitId: "escort" });
    expect(s.escapedIds()).toEqual([]);
    expect(s.battle.state.units.escort.position).toEqual(HIGH_ROAD_EXIT);
    select(s, "traveler");
    expect(() => s.battle.clickTile(HIGH_ROAD_EXIT)).toThrow();
    s.battle.cancel();
    s.battle.endPhase();
    nextPlayer(s);
    move(s, "escort", 7, 2);
    expect(s.canEscape()).toBe(true);
    s.escape();
    expect(s.escapedIds()).toEqual(["escort"]);
    move(s, "traveler", 7, 2);
    expect(s.canEscape()).toBe(true);
  });

  it("never treats defeating all enemies as an escape", () => {
    const s = new HighRoadEscape();
    for (const unit of Object.values(s.battle.state.units)) if (unit.faction === "enemy") unit.stats.hp = 0;
    expect(evaluateObjective(s.battle.state)).toEqual({});
    expect(s.outcome()).toBe("in-progress");
  });

  it("commits a named two-sided forecast once and refuses a second confirmation", () => {
    const s = new HighRoadEscape();
    move(s, "escort", 5, 2);
    const itemId = s.battle.state.units.escort.equippedItemId!;
    s.battle.chooseWeapon(itemId);
    s.battle.clickTile({ x: 5, y: 1 });
    const before = JSON.stringify(s.battle.state);
    expect(s.battle.forecast()).toBeDefined();
    expect(JSON.stringify(s.battle.state)).toEqual(before);
    s.battle.cancel();
    expect(JSON.stringify(s.battle.state)).toEqual(before);
    s.battle.clickTile({ x: 5, y: 1 });
    const usesBefore = s.battle.state.itemInstances[itemId].uses;
    s.battle.confirmCombat();
    expect(s.battle.state.itemInstances[itemId].uses).toBeLessThan(usesBefore);
    const committed = JSON.stringify(s.battle.state);
    expect(() => s.battle.confirmCombat()).toThrow();
    expect(JSON.stringify(s.battle.state)).toEqual(committed);
    expect(s.escapedIds()).toEqual([]);
  });

  it.each(HIGH_ROAD_PARTY)("uses the engine defeat condition for %s still on the map", (id) => {
    const s = new HighRoadEscape();
    s.battle.state.units[id].stats.hp = 0;
    expect(evaluateObjective(s.battle.state)).toHaveProperty("defeat");
    expect(s.outcome()).toBe("defeat");
    expect(() => s.escape()).toThrow();
  });
});
