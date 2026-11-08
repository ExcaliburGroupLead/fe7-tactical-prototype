import type { GameAction } from "./actions";
import type { CombatStrikeFact, WeaponAvailabilityFact } from "./combat";
import { evaluateObjective } from "./objectives";
import type { GameState, Unit } from "./types";

export interface ItemEffectFact {
  kind: "staff" | "item";
  actorId: string;
  targetId: string;
  itemInstanceId: string;
  itemDefinitionId: string;
  effect: "heal";
  hpBefore: number;
  hpAfter: number;
  effectiveHealing: number;
  usesBefore: number;
  usesAfter: number;
}

export type ActionEffectFact = { kind: "combat-strike"; strike: CombatStrikeFact } | ItemEffectFact;

/** Observations from one successful canonical transaction, not reward policy.
 * Moves/cancellation and equipment changes are included for exact replay tooling;
 * their existence does not imply an EXP award or an irreversible activation. */
export interface ActionFactsV1 {
  schemaVersion: 1;
  action: GameAction;
  actorId: string;
  stage: "movement-preview" | "movement-rollback" | "equipment-change" | "action";
  turn: number;
  phase: GameState["phase"];
  randomSource: "none" | "saved-stream" | "fixed-test-values";
  rngBefore: number;
  rngAfter: number;
  activationBefore: GameState["activation"];
  activationAfter: GameState["activation"];
  units: Record<string, { before: Unit; after: Unit }>;
  effects: ActionEffectFact[];
  weaponAvailability?: WeaponAvailabilityFact[];
  outcomeBefore: ReturnType<typeof evaluateObjective>;
  outcomeAfter: ReturnType<typeof evaluateObjective>;
}

/** Called only inside the original successful draft transaction. Detached facts
 * never become fields on GameState, and there are no subscriber callbacks. */
export function captureActionFacts(before: GameState, after: GameState, action: GameAction, effects: ActionEffectFact[], weaponAvailability: WeaponAvailabilityFact[] = []): ActionFactsV1 {
  const actorId = action.type === "attack" ? action.attackerId : action.unitId;
  const participants = new Set([actorId]);
  if ("targetId" in action) participants.add(action.targetId);
  if (action.type === "attack") participants.add(action.defenderId);
  for (const id of [...participants]) {
    for (const unit of [before.units[id], after.units[id]]) {
      if (unit?.rescuedUnitId) participants.add(unit.rescuedUnitId);
      if (unit?.carriedBy) participants.add(unit.carriedBy);
    }
  }
  return structuredClone({
    schemaVersion: 1,
    action,
    actorId,
    stage: action.type === "move" ? "movement-preview" : action.type === "cancel" ? "movement-rollback" : action.type === "equip" ? "equipment-change" : "action",
    turn: before.turn,
    phase: before.phase,
    randomSource: action.type === "attack" ? action.randomNumbers ? "fixed-test-values" : "saved-stream" : "none",
    rngBefore: before.rngState,
    rngAfter: after.rngState,
    activationBefore: before.activation,
    activationAfter: after.activation,
    units: Object.fromEntries([...participants].map(id => [id, { before: before.units[id], after: after.units[id] }])),
    effects,
    ...(weaponAvailability.length ? {weaponAvailability} : {}),
    outcomeBefore: evaluateObjective(before),
    outcomeAfter: evaluateObjective(after)
  });
}
