import { describe, expect, it } from "vitest";
import { BattleController } from "../../src/battleController";
import { createPlayableScenario } from "../../src/content/playableScenario";
import { performAction } from "../../src/rules/actions";
import { reachableTiles } from "../../src/rules/movement";
import { EXCHANGES } from "../../src/got-secrets/story";
import { acknowledgeTacticalTowerExchange, createTacticalTowerScenario, tacticalTowerHistory, tacticalTowerMode, validateTacticalTowerEvents } from "../../src/got-secrets/tacticalTower";

function arrive() {
  const control = new BattleController(createTacticalTowerScenario);
  for (const to of [{x: 5, y: 5}, {x: 4, y: 3}, {x: 1, y: 1}, {x: 6, y: 1}, {x: 6, y: 0}]) {
    control.clickTile(control.state.units.bran.position); control.clickTile(to);
    if (to.y !== 0) control.execute({type: "wait", unitId: "bran"});
  }
  return control;
}

describe("canonical tower content and authored events", () => {
  it("borrows an unchanged original foot profile and only authors scenario content", () => {
    const tower = createTacticalTowerScenario(), source = createPlayableScenario();
    expect(tower.units.bran.stats).toEqual(source.units.lord.stats);
    expect({...tower.classes.lord, name: source.classes.lord.name}).toEqual(source.classes.lord);
    expect(tower.terrain).toEqual(source.terrain);
    expect(Object.keys(tower.units)).toEqual(["bran"]);
    expect(tower.units.bran.inventory).toEqual([]);
    expect(tower.itemInstances).toEqual({});
    expect(tower.classes.lord.name).toMatch(/Provisional/);
    expect(tower.log.join(" ")).toMatch(/not an approved Bran class/);
  });

  it("finishes the entire 21-step route through original public commands in five turns", () => {
    const control = arrive();
    expect(control.state.turn).toBe(5);
    expect(control.state.units.bran.position).toEqual({x: 6, y: 0});
    expect(control.finished).toBe(false);
    expect(tacticalTowerMode(control.state, {heard: 0})).toBe("climb");
    expect(control.execute({type: "seize", unitId: "bran"})).toEqual({kind: "objective", victory: "seize"});
    expect(control.finished).toBe(true);
    expect(tacticalTowerMode(control.state, {heard: 0})).toBe("listening");
  });

  it("retains blocked terrain, movement budget, cancellation and exact-tile objective rules", () => {
    const control = new BattleController(createTacticalTowerScenario);
    control.clickTile({x: 1, y: 6});
    expect(reachableTiles(control.state, "bran").has("0,6")).toBe(false);
    expect(reachableTiles(control.state, "bran").has("6,5")).toBe(false);
    const before = structuredClone(control.state);
    expect(() => performAction(control.state, {type: "move", unitId: "bran", to: {x: 6, y: 5}})).toThrow();
    expect(control.state).toEqual(before);
    control.clickTile({x: 3, y: 5}); control.cancel();
    expect(control.state.units.bran.position).toEqual({x: 1, y: 6});
    control.clickTile({x: 3, y: 5});
    expect(() => control.execute({type: "seize", unitId: "bran"})).toThrow();
    control.execute({type: "wait", unitId: "bran"});
    expect(control.state.units.bran.position).toEqual({x: 3, y: 5});
    expect(control.state.turn).toBe(2);
  });

  it("requires actual Seize before any exchange and rejects forged event shape", () => {
    const state = createTacticalTowerScenario();
    expect(() => acknowledgeTacticalTowerExchange(state, {heard: 0}, 0)).toThrow();
    for (const events of [{heard: 1}, {heard: 3}, {heard: -1}, {heard: .5}, {heard: 0, completed: true}, null, []])
      expect(() => validateTacticalTowerEvents(events, state)).toThrow();
    expect(() => validateTacticalTowerEvents({heard: 0}, state)).not.toThrow();
  });

  it("acknowledges exactly three authored exchanges without changing battle, RNG or text", () => {
    const control = arrive(); control.execute({type: "seize", unitId: "bran"});
    const before = structuredClone(control.state), text = structuredClone(EXCHANGES);
    let events = {heard: 0};
    for (let index = 0; index < 3; index++) {
      events = acknowledgeTacticalTowerExchange(control.state, events, index);
      expect(tacticalTowerHistory(events)).toEqual(EXCHANGES.slice(0, index + 1));
      expect(() => acknowledgeTacticalTowerExchange(control.state, events, index)).toThrow();
    }
    expect(tacticalTowerMode(control.state, events)).toBe("complete");
    expect(control.state).toEqual(before); expect(EXCHANGES).toEqual(text);
    expect(() => acknowledgeTacticalTowerExchange(control.state, events, 3)).toThrow();
  });
});
