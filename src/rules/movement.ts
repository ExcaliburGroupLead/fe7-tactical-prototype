import type { GameState, Position, Unit } from "./types";
import { canControl, canUseItem, distance, isEnemy, positionKey, terrainAt, unitAt } from "./stats";

export interface ReachableTile {
  position: Position;
  cost: number;
  canStop: boolean;
  path: Position[];
}

const ORTHOGONAL_STEPS: Position[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 }
];

function inBounds(state: GameState, position: Position): boolean {
  return position.x >= 0 && position.y >= 0 && position.x < state.map.width && position.y < state.map.height;
}

export function movementCost(state: GameState, unit: Unit, position: Position): number | undefined {
  const unitClass = state.classes[unit.classId];
  const terrain = terrainAt(state, position);
  if (terrain.blocksMovement) {
    return undefined;
  }

  const baseCost = terrain.costs[unitClass.movementType];
  if (baseCost === undefined) {
    return undefined;
  }

  if (state.weather === "rain" || state.weather === "snow") {
    const costs = terrain.weatherCosts?.[state.weather];
    if (!costs) throw new Error("Weather movement tables have not been validated");
    return costs[unitClass.movementType];
  }
  return baseCost;
}

/** Source 0801865C spatial Canto gate. The verified direction set is orthogonal.
 * A traversable allied occupied neighbor qualifies, even when it is not a legal
 * stopping tile. This does not replace movement/path destination validation. */
export function hasAffordableCantoStep(state: GameState, unitId: string, movementSpent: number): boolean {
  const unit = state.units[unitId];
  if (!unit || !canControl(unit) || !Number.isInteger(movementSpent) || movementSpent < 0 || movementSpent >= unit.stats.mov) return false;
  const remaining = unit.stats.mov - movementSpent;
  return ORTHOGONAL_STEPS.some(step => {
    const next = {x: unit.position.x + step.x, y: unit.position.y + step.y};
    if (!inBounds(state, next) || unitAt(state, next, unitId)?.faction === "enemy") return false;
    const cost = movementCost(state, unit, next);
    return cost !== undefined && cost >= 0 && cost <= remaining;
  });
}

export function reachableTiles(state: GameState, unitId: string): Map<string, ReachableTile> {
  const unit = state.units[unitId];
  if (!unit || !canControl(unit)) {
    return new Map();
  }

  const result = new Map<string, ReachableTile>();
  const bestCost = new Map<string, number>();
  const activation = state.activation?.unitId === unitId ? state.activation : undefined;
  const budget = activation?.committed && !activation.canto ? 0 : unit.stats.mov - (activation?.movementSpent ?? 0);
  const queue: ReachableTile[] = [{ position: unit.position, cost: 0, canStop: true, path: [] }];
  result.set(positionKey(unit.position), queue[0]);
  bestCost.set(positionKey(unit.position), 0);

  for (let queueIndex = 0; queueIndex < queue.length; queueIndex += 1) {
    const current = queue[queueIndex];

    for (const step of ORTHOGONAL_STEPS) {
      const next = { x: current.position.x + step.x, y: current.position.y + step.y };
      if (!inBounds(state, next)) {
        continue;
      }

      const cost = movementCost(state, unit, next);
      if (cost === undefined) {
        continue;
      }

      const occupant = unitAt(state, next, unitId);
      if (occupant && isEnemy(unit, occupant) && !(state.fogOfWar && occupant.hidden)) {
        continue;
      }

      const nextCost = current.cost + cost;
      if (nextCost > budget) {
        continue;
      }

      const key = positionKey(next);
      const priorCost = bestCost.get(key);
      if (priorCost !== undefined && priorCost <= nextCost) {
        continue;
      }

      bestCost.set(key, nextCost);
      const canStop = occupant === undefined || Boolean(state.fogOfWar && occupant.hidden);
      const reachable = { position: next, cost: nextCost, canStop, path: [...current.path, next] };
      queue.push(reachable);
      if (canStop) {
        result.set(key, reachable);
      }
    }
  }

  return result;
}

export function attackableTilesFromReach(state: GameState, unitId: string): Set<string> {
  const unit = state.units[unitId];
  const attackTiles = new Set<string>();
  if (!unit) {
    return attackTiles;
  }
  if (state.activation?.unitId === unitId && state.activation.canto) return attackTiles;
  const ranges = new Set(unit.inventory.filter((id) => canUseItem(state, unitId, id)).flatMap((id) => {
    const item = state.itemDefinitions[state.itemInstances[id].definitionId];
    return item.itemType === "weapon" ? item.range : [];
  }));

  const origins = [...reachableTiles(state, unitId).values()].map((tile) => tile.position);
  origins.push(unit.position);

  for (const origin of origins) {
    for (let y = 0; y < state.map.height; y += 1) {
      for (let x = 0; x < state.map.width; x += 1) {
        const target = { x, y };
        const range = distance(origin, target);
        if (ranges.has(range) && range > 0 && positionKey(target) !== positionKey(unit.position)) {
          attackTiles.add(positionKey(target));
        }
      }
    }
  }

  return attackTiles;
}

export interface MovementPathResult {
  finalPosition: Position;
  stoppedByHiddenEnemyId?: string;
}

export function resolveMovementPath(state: GameState, unitId: string, path: Position[]): MovementPathResult {
  let current = { ...state.units[unitId].position };

  for (const step of path) {
    const occupant = unitAt(state, step, unitId);
    if (state.fogOfWar && occupant?.hidden && isEnemy(state.units[unitId], occupant)) {
      return { finalPosition: current, stoppedByHiddenEnemyId: occupant.id };
    }
    current = { ...step };
  }

  return { finalPosition: current };
}
