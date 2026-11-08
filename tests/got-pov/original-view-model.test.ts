import { describe, expect, it } from "vitest";
import { BattleController } from "../../src/battleController";
import { createPlayableScenario } from "../../src/content/playableScenario";
import { createReferenceScenario } from "../../src/content/referenceScenario";
import { originalCommands, originalCommandNote, originalObjectiveText, originalUnitDetails } from "../../src/got-pov/originalViewModel";

function invoke(control: BattleController, id: string) {
  const command = originalCommands(control).find(command => command.id === id);
  expect(command, `Expected visible command ${id} in ${control.mode}`).toBeDefined();
  expect(command!.disabled, `Expected usable command ${id}`).not.toBe(true);
  return command!.invoke();
}
function enter(control: BattleController, id: string) {
  invoke(control, `select-${id}`);
  control.clickTile(control.state.units[id].position);
  expect(control.mode).toBe("command");
}

describe("original controller command presentation", () => {
  it("inspects every menu without changing canonical state, inventory, RNG or activation", () => {
    const control = new BattleController(createPlayableScenario);
    const before = structuredClone(control.state);
    for (let i = 0; i < 3; i++) {
      expect(originalCommands(control)).toHaveLength(5);
      expect(originalObjectiveText(control.state)).toBe("Defeat Garron · Protect Rowan");
      for (const unit of Object.values(control.state.units)) originalUnitDetails(control.state, unit);
      originalCommandNote(control);
    }
    expect(control.state).toEqual(before);
    enter(control, "knight");
    const moved = structuredClone(control.state);
    expect(originalCommands(control).map(command => command.id)).toEqual(expect.arrayContaining(["attack", "inventory", "trade", "rescue", "wait", "back"]));
    expect(control.state).toEqual(moved);
  });

  it("exposes original inventory weapon selection and returns the exact committed combat rounds", () => {
    const ui = new BattleController(createReferenceScenario), direct = new BattleController(createReferenceScenario);
    invoke(ui, "select-knight"); ui.clickTile({ x: 1, y: 1 });
    direct.clickTile({ x: 1, y: 1 }); direct.clickTile({ x: 1, y: 1 });
    invoke(ui, "attack");
    const beforeChoice = structuredClone(ui.state);
    invoke(ui, "weapon-knight-steel-sword");
    expect(ui.state).toEqual(beforeChoice);
    invoke(ui, "target-bandit");
    direct.chooseWeapon("knight-steel-sword"); direct.clickTile({ x: 2, y: 1 });
    expect(ui.forecast()).toEqual(direct.forecast());
    expect(ui.confirmCombat()).toEqual(direct.confirmCombat());
    expect(ui.state).toEqual(direct.state);
  });

  it("shows free equipment and consumable rules without a separate item reducer", () => {
    const ui = new BattleController(createPlayableScenario), direct = new BattleController(createPlayableScenario);
    enter(ui, "knight"); direct.clickTile(direct.state.units.knight.position); direct.clickTile(direct.state.units.knight.position);
    invoke(ui, "inventory");
    invoke(ui, "item-knight-steel-sword"); direct.execute({ type: "equip", unitId: "knight", itemInstanceId: "knight-steel-sword" });
    expect(ui.state).toEqual(direct.state);
    expect(ui.state.units.knight.hasActed).toBe(false);
    invoke(ui, "item-knight-vulnerary"); direct.execute({ type: "useItem", unitId: "knight", itemInstanceId: "knight-vulnerary" });
    expect(ui.state).toEqual(direct.state);
    expect(ui.state.units.knight.stats.hp).toBe(24);
    expect(ui.state.itemInstances["knight-vulnerary"].uses).toBe(2);
  });

  it("routes Heal through the original staff action and exact use/HP changes", () => {
    const ui = new BattleController(createPlayableScenario), direct = new BattleController(createPlayableScenario);
    invoke(ui, "select-cleric"); ui.clickTile({ x: 1, y: 4 });
    direct.clickTile(direct.state.units.cleric.position); direct.clickTile({ x: 1, y: 4 });
    invoke(ui, "staff-cleric-heal");
    const result = invoke(ui, "target-knight");
    direct.chooseWeapon("cleric-heal"); const expected = direct.clickTile(direct.state.units.knight.position);
    expect(result).toEqual(expected); expect(ui.state).toEqual(direct.state);
    expect(ui.state.itemInstances["cleric-heal"].uses).toBe(29);
  });

  it("preserves mounted Rescue, Canto-only commands, cancel anchor and Wait", () => {
    const control = new BattleController(createPlayableScenario);
    enter(control, "cavalier");
    invoke(control, "rescue"); invoke(control, "rescue-archer");
    const beforeConfirm = structuredClone(control.state);
    expect(originalCommandNote(control)).toContain("Nia");
    expect(control.state).toEqual(beforeConfirm);
    invoke(control, "confirm-rescue");
    expect(control.mode).toBe("canto");
    expect(control.state.units.archer.carriedBy).toBe("cavalier");
    expect(originalCommands(control).map(command => command.id)).toEqual(["back"]);
    control.clickTile({ x: 4, y: 6 });
    expect(originalCommands(control).map(command => command.id)).toEqual(["back", "wait"]);
    invoke(control, "back");
    expect(control.state.units.cavalier.position).toEqual({ x: 3, y: 6 });
    expect(control.state.units.archer.carriedBy).toBe("cavalier");
    control.clickTile({ x: 4, y: 6 }); invoke(control, "wait");
    expect(control.state.activation).toBeUndefined();
    expect(control.state.units.cavalier.hasActed).toBe(true);
  });

  it("retains committed Trade on Back and never offers a second exchange", () => {
    const control = new BattleController(createPlayableScenario);
    enter(control, "cavalier"); invoke(control, "trade"); invoke(control, "trade-archer");
    invoke(control, "trade-slot-0"); invoke(control, "trade-slot-1");
    const before = structuredClone(control.state);
    expect(originalCommandNote(control)).toContain("Iron Sword");
    expect(control.state).toEqual(before);
    invoke(control, "confirm-trade");
    expect(control.state.units.archer.inventory).toContain("cavalier-iron-sword");
    expect(originalCommands(control).find(command => command.id === "trade")?.disabled).toBe(true);
    invoke(control, "back");
    expect(control.mode).toBe("canto");
    expect(control.state.units.archer.inventory).toContain("cavalier-iron-sword");
  });

  it("exposes Drop only at original legal passenger destinations and requires confirmation", () => {
    const control = new BattleController(createReferenceScenario);
    // Original supported setup, no alternative drop or carrying rules.
    control.state.units.cavalier.position = { x: 1, y: 1 };
    control.state.units.knight.position = { x: 3, y: 3 };
    control.state.units.cavalier.rescuedUnitId = "cleric";
    control.state.units.cleric.carriedBy = "cavalier";
    enter(control, "cavalier"); invoke(control, "drop");
    const choices = originalCommands(control).filter(command => command.id.startsWith("drop-"));
    expect(choices.map(command => command.id)).toEqual(control.dropTargets().map(to => `drop-${to.x}-${to.y}`));
    const before = structuredClone(control.state); choices[0].invoke();
    expect(control.state).toEqual(before);
    invoke(control, "confirm-drop");
    expect(control.state.units.cleric.carriedBy).toBeUndefined();
    expect(control.state.units.cleric.hasActed).toBe(true);
    expect(control.mode).toBe("canto");
  });

  it("presents Take selection and confirmation without an independent transfer rule", () => {
    const setup = () => {
      const state = createPlayableScenario();
      state.units.knight.position = { x: 3, y: 5 };
      state.units.knight.rescuedUnitId = "lord";
      state.units.lord.carriedBy = "knight";
      return state;
    };
    const ui = new BattleController(setup), direct = new BattleController(setup);
    enter(ui, "cavalier");
    direct.clickTile(direct.state.units.cavalier.position); direct.clickTile(direct.state.units.cavalier.position);
    const before = structuredClone(ui.state);
    invoke(ui, "take");
    expect(ui.mode).toBe("take-target");
    expect(originalCommands(ui).filter(command => command.unitId).map(command => command.unitId)).toEqual(ui.alliedTargets("take"));
    invoke(ui, "take-knight");
    expect(originalCommandNote(ui)).toContain("Take Rowan from Mara?");
    expect(ui.state).toEqual(before);
    invoke(ui, "back"); expect(ui.mode).toBe("take-target");
    invoke(ui, "take-knight");
    const result = invoke(ui, "confirm-take");
    direct.beginSupport("take"); direct.clickTile(direct.state.units.knight.position);
    expect(result).toEqual(direct.confirmSupport()); expect(ui.state).toEqual(direct.state);
    expect(ui.mode).toBe("command");
    expect(originalCommandNote(ui)).toContain("Take committed. One first Trade is available");
    expect(originalCommandNote(ui)).not.toContain("Trade is committed");
    invoke(ui, "back"); expect(ui.mode).toBe("canto");
    expect(ui.state.units.lord.carriedBy).toBe("cavalier");
  });

  it("shows unavailable Take disabled when no eligible carrier is adjacent", () => {
    const control = new BattleController(createPlayableScenario);
    enter(control, "knight");
    expect(originalCommands(control).find(command => command.id === "take")?.disabled).toBe(true);
  });

  it("exposes engine-authorized Seize without inventing adjacent interaction", () => {
    const control = new BattleController(createReferenceScenario);
    control.state.objective = { type: "seize", tile: { x: 1, y: 0 } };
    control.state.units.cavalier.position = { x: 7, y: 6 };
    enter(control, "lord");
    expect(originalCommands(control).some(command => command.id === "seize")).toBe(false);
    invoke(control, "back"); control.clickTile({ x: 1, y: 0 });
    invoke(control, "seize");
    expect(control.finished).toBe(true);
    expect(control.state.victoryAchieved).toBe("seize");
  });
});
