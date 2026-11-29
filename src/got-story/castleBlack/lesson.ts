import { BattleController } from "../../battleController";
import { createReferenceScenario } from "../../content/referenceScenario";
import { reachableTiles } from "../../rules/movement";
import type { Position } from "../../rules/types";

export const CASTLE_BLACK_KEY = "got-story:castle-black-tutorial:save:v1";
export const CASTLE_BLACK_CONTENT = "castle-black-tutorial-v1";
export const LESSONS = ["Move and Wait", "Read a forecast and spar", "End Turn"] as const;
export const PRACTICE_TILE = {x: 2, y: 1};

export function createCastleBlackLesson(index: number) {
  if (!Number.isInteger(index) || index < 0 || index >= LESSONS.length) throw new Error("Unknown lesson");
  return new BattleController(() => {
    const state = createReferenceScenario();
    const jon = state.units.lord, partner = state.units.bandit;
    jon.name = "Jon"; jon.position = {x: index === 1 ? 2 : 1, y: 1};
    partner.name = "Watch recruit"; partner.position = {x: 3, y: 1};
    state.units = { [jon.id]: jon, [partner.id]: partner };
    state.itemInstances = Object.fromEntries(Object.entries(state.itemInstances).filter(([id]) =>
      jon.inventory.includes(id) || partner.inventory.includes(id)));
    state.map = {width: 5, height: 3, tiles: Array.from({length: 3}, () => Array.from({length: 5}, () => ({terrainId: "plains"})))};
    state.objective = { type: "defeat-boss", bossId: partner.id };
    state.log = [];
    return state;
  });
}

export function isPracticeDestination(controller: BattleController, position: Position) {
  return position.x === PRACTICE_TILE.x && position.y === PRACTICE_TILE.y &&
    [...reachableTiles(controller.state, "lord").values()].some(tile => tile.position.x === position.x && tile.position.y === position.y);
}
