import { reachableTiles } from "./battle";
import type { BattleState, BattleUnit, EncounterDefinition, Point } from "./types";

const distance = (a: Point, b: Point) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const key = (point: Point) => `${point.x},${point.y}`;

/** Inspection is detached from the live unit, including its position. */
export function inspectUnit(state: BattleState, unitId: string): BattleUnit | undefined {
  const unit = state.units.find(candidate => candidate.id === unitId);
  return unit ? structuredClone(unit) : undefined;
}

function requireMap(state: BattleState, encounter: EncounterDefinition) {
  if (state.encounterId !== encounter.id) throw new Error("Inspection map does not match the active encounter");
}

/**
 * Possible next-activation endpoints on the current board. Inspection ignores
 * phase and spent activation flags; gameplay eligibility remains in battle.ts.
 * Reuse the actual movement rules rather than approximating forest/occupancy.
 */
export function movementRangeTiles(state: BattleState, encounter: EncounterDefinition, unitId: string): Point[] {
  requireMap(state, encounter);
  const unit = state.units.find(candidate => candidate.id === unitId);
  if (!unit || unit.hp <= 0 || state.outcome) return [];
  const projected = structuredClone(state);
  projected.phase = unit.team;
  const inspected = projected.units.find(candidate => candidate.id === unitId)!;
  inspected.moved = false;
  inspected.acted = false;
  return reachableTiles(projected, unitId);
}

export interface AttackRangeOptions {
  /** Include valid movement endpoints; false shows only the current tile's range. */
  includeMovement?: boolean;
  /** A stationary enemy can attack from its existing position only. */
  stationary?: boolean;
}

/**
 * Possible weapon reach, not an attack forecast or AI prediction. Geometry uses
 * this prototype's Manhattan min/max range: walls are not targetable terrain,
 * but do not block attacks beyond them because line of sight is not implemented.
 * Current board occupancy is used; earlier actions can change later reach.
 */
export function attackRangeTiles(
  state: BattleState, encounter: EncounterDefinition, unitId: string, options: AttackRangeOptions = {}
): Point[] {
  requireMap(state, encounter);
  const unit = state.units.find(candidate => candidate.id === unitId);
  if (!unit || unit.hp <= 0 || state.outcome) return [];
  const origins = options.includeMovement === false || options.stationary
    ? [{ ...unit.position }]
    : movementRangeTiles(state, encounter, unitId);
  const result: Point[] = [];
  for (let y = 0; y < encounter.height; y++) for (let x = 0; x < encounter.width; x++) {
    if (encounter.tiles[y][x] === "wall") continue;
    const point = { x, y };
    if (origins.some(origin => {
      const range = distance(origin, point);
      return range >= unit.minRange && range <= unit.maxRange;
    })) result.push(point);
  }
  return result;
}

/**
 * Union of living enemies' possible reach from this board. The current captain
 * policy in battle.ts keeps foe-leader stationary in every mechanics encounter.
 * This display does not promise which target the deterministic AI will choose.
 */
export function enemyThreatTiles(state: BattleState, encounter: EncounterDefinition, enemyId?: string): Point[] {
  requireMap(state, encounter);
  const points = new Map<string, Point>();
  for (const unit of state.units) {
    if (unit.team !== "enemy" || (enemyId !== undefined && unit.id !== enemyId)) continue;
    for (const point of attackRangeTiles(state, encounter, unit.id, { stationary: unit.id === "foe-leader" })) {
      points.set(key(point), point);
    }
  }
  return [...points.values()].sort((a, b) => a.y - b.y || a.x - b.x);
}
