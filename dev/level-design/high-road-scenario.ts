import { BattleController } from "../../src/battleController";
import { createReferenceScenario } from "../../src/content/referenceScenario";
import { distance, isAlive } from "../../src/rules/stats";
import type { GameState, Position, Unit } from "../../src/rules/types";

const layout = [
  "####.###",
  "#f.....#",
  ".......>",
  "......f#",
  "#..f...#",
  "########",
];
const legend: Record<string, string> = { "#": "wall", ".": "plains", f: "forest", ">": "plains" };
export const HIGH_ROAD_EXIT: Readonly<Position> = { x: 7, y: 2 };
export const HIGH_ROAD_PARTY = ["traveler", "escort", "axe", "bow"] as const;
type PartyId = typeof HIGH_ROAD_PARTY[number];

export function createHighRoad(): GameState {
  const base = createReferenceScenario();
  const units: Record<string, Unit> = {};
  function place(template: string, id: string, name: string, x: number, y: number) {
    units[id] = { ...structuredClone(base.units[template]), id, name, position: { x, y } };
  }
  place("lord", "traveler", "Catelyn", 1, 2);
  place("knight", "escort", "Bronn", 2, 2);
  place("archer", "bow", "Morrec", 1, 3);
  place("bandit", "axe", "Tyrion", 0, 3);
  // Named graybox only: inherit stock axe stats and class, not final character balance.
  const axe = units.axe;
  axe.faction = "player";
  delete axe.ai;
  const axeId = "high-road-tyrion-iron-axe";
  base.itemInstances[axeId] = { ...base.itemInstances[axe.equippedItemId!], id: axeId };
  axe.inventory = [axeId];
  axe.equippedItemId = axeId;
  place("bandit", "raider-north", "North raider", 5, 1);
  place("armor", "raider-road", "Road raider", 5, 3);
  units["raider-road"].ai = { profile: "attack-in-range" };
  // Fixture-only equipment selection. All definitions, ranks and unit stats are inherited.
  units.escort.inventory = [units.escort.equippedItemId!];
  base.itemInstances = Object.fromEntries(Object.values(units).flatMap(u => u.inventory.map(id => [id, base.itemInstances[id]])));
  base.units = units;
  base.map = { width: layout[0].length, height: layout.length,
    tiles: layout.map(row => Array.from(row, s => ({ terrainId: legend[s] }))) };
  // The shared engine has no escape objective. Reserve an unused seize condition
  // so normal required-unit defeat still applies, without a rout or timer win.
  base.objective = { type: "seize", tile: HIGH_ROAD_EXIT };
  base.seizeUnitId = ""; // No unit or preview control can issue Seize here.
  base.requiredUnitIds = [...HIGH_ROAD_PARTY];
  base.log = [];
  return base;
}

export class HighRoadEscape {
  readonly battle = new BattleController(createHighRoad);
  private readonly departed = new Set<PartyId>();

  escapedIds(): PartyId[] { return [...this.departed]; }

  outcome(): "escaped" | "defeat" | "in-progress" {
    if (this.battle.finished) return "defeat"; // Required unit defeated before escape.
    return this.departed.size === HIGH_ROAD_PARTY.length ? "escaped" : "in-progress";
  }

  canEscape(): boolean {
    const { mode, selectedId, state } = this.battle;
    if (this.outcome() !== "in-progress" || state.phase !== "player" || mode !== "command" ||
        state.activation?.unitId !== selectedId) return false;
    return HIGH_ROAD_PARTY.some(id => id === selectedId && !this.departed.has(id) &&
      isAlive(state.units[id]) && distance(state.units[id].position, HIGH_ROAD_EXIT) === 0);
  }

  escape(): void {
    if (!this.canEscape()) throw new Error("Commit a party member at the marked exit.");
    const id = this.battle.selectedId as PartyId;
    // Confirm existing activation via Wait first. A failed action leaves the
    // objective untouched; AI has not executed when this synchronous call returns.
    this.battle.execute({ type: "wait", unitId: id });
    this.departed.add(id);
    const { state } = this.battle;
    state.requiredUnitIds = state.requiredUnitIds.filter(required => required !== id);
    for (const item of state.units[id].inventory) delete state.itemInstances[item];
    delete state.units[id]; // Preview-local evacuation; no defeat/death or save record.
  }

  reset(): void {
    this.battle.restart();
    this.departed.clear();
  }
}
