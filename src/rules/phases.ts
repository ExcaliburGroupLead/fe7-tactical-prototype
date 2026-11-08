import { validateRuntimeProgression, type ProgressionContext } from "./progression/runtime";
import type { PhaseEffectFact, PhaseReceiptV1 } from "./phaseReceipt";
import type { GameState, Phase } from "./types";
import { performAction, type ActionResult } from "./actions";
import { chooseAiAction } from "./ai";
import { evaluateObjective } from "./objectives";
import { canControl, isOnMap } from "./stats";
import { applyStartOfPhaseEffects } from "./status";

export function availableUnits(state: GameState) {
  return Object.values(state.units).filter((unit) => unit.faction === state.phase && canControl(unit));
}

/** Compatibility wrapper: phase completion still returns void. */
export function advancePhase(state: GameState, context?: ProgressionContext): void {
  advancePhaseDetailed(state, context);
}

/** Resolve once on the existing draft, validate, then publish detached facts.
 * Presentation may display this receipt but must never replay it into state. */
export function advancePhaseDetailed(state: GameState, context?: ProgressionContext): PhaseReceiptV1 {
  validateRuntimeProgression(state, context);
  if (Object.keys(evaluateObjective(state)).length) throw new Error("The battle is finished");
  if (state.activation) throw new Error("Finish or cancel the active unit first");
  const draft = structuredClone(state);
  const phases: Phase[] = ["player", "enemy", "npc"];
  const skippedPhases: Phase[] = [];
  const effects: PhaseEffectFact[] = [];
  do {
    draft.phase = phases[(phases.indexOf(draft.phase) + 1) % phases.length];
    if (draft.phase === "player") draft.turn += 1;
    if (draft.phase === "player" || Object.values(draft.units).some((unit) => unit.faction === draft.phase && isOnMap(unit))) break;
    skippedPhases.push(draft.phase);
  } while (true);
  for (const unit of Object.values(draft.units)) if (unit.faction === draft.phase) {
    const hasActedBefore = unit.hasActed;
    unit.hasActed = false;
    effects.push({kind: "refresh", unitId: unit.id, hasActedBefore, hasActedAfter: false});
  }
  applyStartOfPhaseEffects(draft, draft.phase, effects);
  draft.log.push(`Turn ${draft.turn}: ${draft.phase} phase.`);
  validateRuntimeProgression(draft, context);
  const changedIds = new Set(effects.filter(effect => effect.kind === "refresh"
    ? effect.hasActedBefore !== effect.hasActedAfter : effect.hpBefore !== effect.hpAfter).map(effect => effect.unitId));
  const receipt: PhaseReceiptV1 = structuredClone({
    schemaVersion: 1, exiting: {phase: state.phase, turn: state.turn}, entering: {phase: draft.phase, turn: draft.turn},
    skippedPhases, randomSource: "none", rngBefore: state.rngState, rngAfter: draft.rngState,
    units: Object.fromEntries([...changedIds].map(id => [id, {before: state.units[id], after: draft.units[id]}])),
    effects, outcomeBefore: evaluateObjective(state), outcomeAfter: evaluateObjective(draft),
    logEntries: draft.log.slice(state.log.length)
  });
  Object.assign(state, draft);
  return receipt;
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
