import type { TowerInput } from "../../src/got-secrets/tower";

export type TowerControl = keyof TowerInput;
export type TowerRouteGoal = { kind: "balcony"; number: number } | { kind: "x"; minimum?: number; maximum?: number };
export interface TowerRouteStep { controls: TowerControl[]; goal: TowerRouteGoal }
export interface TowerRouteObservation { x: number; checkpoint: number }

/**
 * Player input, not state setup. Hold Climb during each jump so the next grip
 * catches as soon as Bran reaches it. Release each chord on a safe balcony.
 * Observe the painted position before leaving the first balcony, rather than
 * assuming a wall-clock delay contains a particular number of physics frames.
 */
export const TOWER_CLIMB_ROUTE: readonly TowerRouteStep[] = [
  { controls: ["climb"], goal: { kind: "balcony", number: 1 } },
  { controls: ["right"], goal: { kind: "x", minimum: 275 } },
  { controls: ["right", "jump", "climb"], goal: { kind: "balcony", number: 2 } },
  { controls: ["left", "climb"], goal: { kind: "balcony", number: 3 } },
  { controls: ["right", "jump", "climb"], goal: { kind: "balcony", number: 4 } },
  { controls: ["right", "climb"], goal: { kind: "balcony", number: 5 } },
  { controls: ["left"], goal: { kind: "x", maximum: 480 } },
];

export function towerRouteReached(goal: TowerRouteGoal, observation: TowerRouteObservation): boolean {
  return goal.kind === "balcony" ? observation.checkpoint >= goal.number
    : (goal.minimum === undefined || observation.x >= goal.minimum) && (goal.maximum === undefined || observation.x <= goal.maximum);
}
