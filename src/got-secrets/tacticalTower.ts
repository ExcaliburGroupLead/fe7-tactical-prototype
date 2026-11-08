import { createPlayableScenario } from "../content/playableScenario";
import { evaluateObjective } from "../rules/objectives";
import type { GameState } from "../rules/types";
import { EXCHANGES, type Line } from "./story";

export const TACTICAL_TOWER_CONTENT_ID = "winterfell-tower-original-grid-v1";
export const TACTICAL_TOWER_UNIT_ID = "bran";
export const TACTICAL_TOWER_WINDOW = { x: 6, y: 0 } as const;
export const TACTICAL_TOWER_PROFILE_NOTE = "Bran uses a provisional scenario profile borrowed unchanged from the original prototype's foot unit. This is not an approved Bran class or final stat assignment. No weapon or combat is assigned.";
export const TACTICAL_TOWER_ROWS = ["######.#", "#......#", "#.######", "#......#", "######.#", "#......#", "#.######"] as const;
export interface TacticalTowerEvents { heard: number }

/** Authored content only. Every movement, activation and objective action uses
 * the existing original controller and rules without a special tower reducer. */
export function createTacticalTowerScenario(): GameState {
  const state = createPlayableScenario();
  const bran = structuredClone(state.units.lord);
  bran.id = TACTICAL_TOWER_UNIT_ID; bran.name = "Bran";
  bran.position = { x: 1, y: 6 }; bran.inventory = [];
  delete bran.equippedItemId;
  state.units = { [bran.id]: bran }; state.itemInstances = {};
  state.classes.lord.name = "Provisional foot profile";
  state.map = { width: 8, height: 7, tiles: TACTICAL_TOWER_ROWS.map(row => [...row].map(tile => ({ terrainId: tile === "." ? "plains" : "wall" }))) };
  state.objective = { type: "seize", tile: { ...TACTICAL_TOWER_WINDOW } };
  state.requiredUnitIds = [bran.id]; state.seizeUnitId = bran.id;
  state.log = ["Bran begins the tower route. Move to the upper window, then Listen at window.", TACTICAL_TOWER_PROFILE_NOTE];
  return state;
}

export function tacticalTowerMode(battle: GameState, events: TacticalTowerEvents): "climb" | "listening" | "complete" {
  if (evaluateObjective(battle).victory !== "seize") return "climb";
  return events.heard === EXCHANGES.length ? "complete" : "listening";
}

export function validateTacticalTowerEvents(value: unknown, battle: GameState): asserts value is TacticalTowerEvents {
  if (!value || typeof value !== "object" || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value)) ||
    Reflect.ownKeys(value).length !== 1 || !Object.hasOwn(value, "heard")) throw new Error("Invalid tower event record.");
  const heard = (value as TacticalTowerEvents).heard;
  if (!Number.isInteger(heard) || heard < 0 || heard > EXCHANGES.length) throw new Error("Invalid tower exchange count.");
  if (heard > 0 && evaluateObjective(battle).victory !== "seize") throw new Error("Reach and commit the upper-window objective before hearing exchanges.");
}

/** The expected index makes an already-handled dialog acknowledgment inert to
 * stale callbacks. Neither this event nor rendering can change battle state. */
export function acknowledgeTacticalTowerExchange(battle: GameState, events: TacticalTowerEvents, expectedIndex: number): TacticalTowerEvents {
  validateTacticalTowerEvents(events, battle);
  if (tacticalTowerMode(battle, events) !== "listening") throw new Error("No tower exchange is awaiting acknowledgment.");
  if (expectedIndex !== events.heard) throw new Error("This tower exchange has already changed.");
  return { heard: events.heard + 1 };
}

export function tacticalTowerHistory(events: TacticalTowerEvents): Line[] {
  return EXCHANGES.slice(0, events.heard).map(line => ({ ...line }));
}
