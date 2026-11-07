import { applyBattleAction } from "./battle";
import { getEncounter } from "./catalog";
import type { BattleState, Point } from "./types";

const key = (point: Point) => `${point.x},${point.y}`;
const equal = (a: Point, b: Point) => a.x === b.x && a.y === b.y;

/** Presentation only: the existing reducer remains the movement authority.
 * Include both endpoints so Back can play the same path in reverse, without
 * changing the committed state, rewards, log or save. */
export function previewWalkPath(state: BattleState, unitId: string, to: Point): Point[] {
  const unit = state.units.find(candidate => candidate.id === unitId);
  if (!unit) return [];
  // Validate first with the real rules, including active/spent/occupied checks.
  applyBattleAction(state, { type: "move", unitId, to });
  const encounter = getEncounter(state.encounterId);
  const queue = [{ point: { ...unit.position }, cost: 0, path: [{ ...unit.position }] }];
  const costs = new Map([[key(unit.position), 0]]);
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost || a.point.y - b.point.y || a.point.x - b.point.x);
    const current = queue.shift()!;
    if (current.cost !== costs.get(key(current.point))) continue;
    if (equal(current.point, to)) return current.path;
    for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) {
      const point = { x: current.point.x + dx, y: current.point.y + dy };
      const terrain = encounter.tiles[point.y]?.[point.x];
      if (!terrain || terrain === "wall") continue;
      if (state.units.some(other => other.id !== unitId && other.hp > 0 && other.team !== unit.team && equal(other.position, point))) continue;
      const cost = current.cost + (terrain === "forest" ? 2 : 1);
      if (cost > unit.movement || cost >= (costs.get(key(point)) ?? Infinity)) continue;
      costs.set(key(point), cost);
      queue.push({ point, cost, path: [...current.path, point] });
    }
  }
  // A presentation failure cannot invent a route or alter a committed outcome.
  return [];
}

/** A five-square move takes 350ms, never the long story walking cadence. */
export function previewWalkDuration(path: readonly Point[]): number {
  return Math.min(420, Math.max(0, path.length - 1) * 70);
}
