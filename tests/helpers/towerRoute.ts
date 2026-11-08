import { GRIPS, PLATFORMS, type TowerInput } from "../../src/got-secrets/tower";

export type TowerControl = keyof TowerInput;
export type TowerRouteGoal = { kind: "balcony"; number: number } | { kind: "grip"; number: number } | { kind: "x"; minimum?: number; maximum?: number };
export interface TowerRouteStep { controls: TowerControl[]; goal: TowerRouteGoal }
export interface TowerRouteObservation { x: number; y: number; checkpoint: number }

/**
 * Player input, not state setup. Catch each grip, then release horizontal
 * movement while keeping Climb held until landing. Continuing to walk until
 * a delayed checkpoint label changes can walk straight off the new balcony.
 */
export const TOWER_CLIMB_ROUTE: readonly TowerRouteStep[] = [
  { controls: ["climb"], goal: { kind: "balcony", number: 1 } },
  // Start the jump approach early enough to remain on balcony 1 through a
  // delayed observation/release, while still reaching grip 2 at full speed.
  { controls: ["right", "climb"], goal: { kind: "x", minimum: 225 } },
  { controls: ["right", "jump", "climb"], goal: { kind: "grip", number: 2 } },
  { controls: ["climb"], goal: { kind: "balcony", number: 2 } },
  { controls: ["left", "climb"], goal: { kind: "grip", number: 3 } },
  { controls: ["climb"], goal: { kind: "balcony", number: 3 } },
  { controls: ["right", "jump", "climb"], goal: { kind: "grip", number: 4 } },
  { controls: ["climb"], goal: { kind: "balcony", number: 4 } },
  { controls: ["right", "climb"], goal: { kind: "grip", number: 5 } },
  { controls: ["climb"], goal: { kind: "balcony", number: 5 } },
];

export function towerRouteReached(goal: TowerRouteGoal, observation: TowerRouteObservation): boolean {
  if (goal.kind === "grip") {
    const grip = GRIPS[goal.number - 1];
    return Math.abs(observation.x - grip.x) <= 2 && observation.y <= grip.bottom - 40 && observation.y >= grip.top;
  }
  if (goal.kind === "balcony") {
    const platform = PLATFORMS[goal.number];
    return observation.checkpoint >= goal.number && Math.abs(observation.y - platform.y) <= 1
      && observation.x >= platform.x && observation.x <= platform.x + platform.width;
  }
  return (goal.minimum === undefined || observation.x >= goal.minimum)
    && (goal.maximum === undefined || observation.x <= goal.maximum);
}
