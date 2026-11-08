import { validateRuntimeProgression, type ProgressionContext } from "./progression/runtime";
import type { GameState, Phase } from "./types";
import { performAction, type ActionResult } from "./actions";
import { chooseAiAction } from "./ai";
import { evaluateObjective } from "./objectives";
import { canControl, isOnMap } from "./stats";
import { applyStartOfPhaseEffects } from "./status";

export function availableUnits(state: GameState) {
  return Object.values(state.units).filter((unit) => unit.faction === state.phase && canControl(unit));
}

export function advancePhase(state: GameState, context?: ProgressionContext): void {
  validateRuntimeProgression(state, context);
  if (Object.keys(evaluateObjective(state)).length) throw new Error("The battle is finished");
  if (state.activation) throw new Error("Finish or cancel the active unit first");
  const draft = structuredClone(state);
  const phases: Phase[] = ["player", "enemy", "npc"];
  do {
    draft.phase = phases[(phases.indexOf(draft.phase) + 1) % phases.length];
    if (draft.phase === "player") draft.turn += 1;
  } while (draft.phase !== "player" && !Object.values(draft.units).some((unit) => unit.faction === draft.phase && isOnMap(unit)));
  for (const unit of Object.values(draft.units)) if (unit.faction === draft.phase) unit.hasActed = false;
  applyStartOfPhaseEffects(draft, draft.phase);
  draft.log.push(`Turn ${draft.turn}: ${draft.phase} phase.`);
  validateRuntimeProgression(draft, context);
  Object.assign(state, draft);
}

export function runAiUnit(state: GameState, unitId: string, context?: ProgressionContext): ActionResult[] {
  if (state.phase === "player") throw new Error("Player units require player commands");
  if (!availableUnits(state).some((unit) => unit.id === unitId)) return [];
  const draft = structuredClone(state);
  const first = chooseAiAction(draft, unitId);
  const results = [performAction(draft, first, context)];
  if (first.type === "move") {
    const next = chooseAiAction(draft, unitId);
    results.push(performAction(draft, next.type === "attack" ? next : { type: "wait", unitId }, context));
  }
  Object.assign(state, draft);
  return results;
}
