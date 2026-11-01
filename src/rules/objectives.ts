import type { GameState } from "./types";
import { isAlive } from "./stats";

export interface ObjectiveResult {
  victory?: string;
  defeat?: string;
}

export function evaluateObjective(state: GameState): ObjectiveResult {
  const playerLordDefeated = state.requiredUnitIds.some((id) => !isAlive(state.units[id]));
  if (playerLordDefeated) {
    return { defeat: "lord-defeated" };
  }

  if (state.victoryAchieved) {
    return { victory: state.victoryAchieved };
  }

  if (state.objective.type === "defeat-boss" && !isAlive(state.units[state.objective.bossId])) {
    return { victory: "defeat-boss" };
  }

  if (state.objective.type === "rout") {
    const enemiesRemain = Object.values(state.units).some((unit) => unit.faction === "enemy" && isAlive(unit));
    if (!enemiesRemain) {
      return { victory: "rout" };
    }
  }

  if (state.objective.type === "defend" && state.turn > state.objective.turns) {
    return { victory: "defend" };
  }

  return {};
}
