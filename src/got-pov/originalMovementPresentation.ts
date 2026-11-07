import { reachableTiles } from "../rules/movement";
import { isOnMap, positionKey } from "../rules/stats";
import type { GameState, Position } from "../rules/types";

export type OriginalWalk = { unitId: string; path: Position[] };
const same = (a: Position, b: Position) => a.x === b.x && a.y === b.y;

/** Select presentation only for an actual position change. In particular, Back
 * after Trade can finish an action without undoing committed movement. A known
 * reverse path also permits Canto rollback after its move budget was spent. */
export function originalMovementAnimation(before: GameState, after: GameState, preferred?: OriginalWalk): OriginalWalk | undefined {
  if (preferred && preferred.path.length > 1) {
    const from = before.units[preferred.unitId], to = after.units[preferred.unitId];
    if (from && to && isOnMap(from) && isOnMap(to) && !same(from.position, to.position) &&
      same(preferred.path[0], from.position) && same(preferred.path.at(-1)!, to.position)) return preferred;
  }
  for (const unit of Object.values(after.units)) {
    const origin = before.units[unit.id];
    if (!origin || !isOnMap(origin) || !isOnMap(unit) || same(origin.position, unit.position)) continue;
    const route = reachableTiles(before, unit.id).get(positionKey(unit.position));
    if (route) return { unitId: unit.id, path: [{ ...origin.position }, ...route.path.map(point => ({ ...point }))] };
  }
}
