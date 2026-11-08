/** Explicit single-unit FE7 condition stages, NOT a phase scheduler or RNG policy.
 * See docs/reference/fe7-conditions-phase-steps.md. Live status guards remain.
 * The caller supplies effective max HP including equipped-item bonuses and the
 * already resolved poison amount. No global terrain/poison ordering is inferred. */
export interface Fe7ConditionUnit {
  hp: number;
  effectiveMaxHp: number;
  condition: "none" | "poison";
  remainingTurns: number;
}
export type Fe7ConditionStep =
  | { kind: "countdown" }
  | { kind: "terrain-heal"; healPercent: number }
  | { kind: "terrain-cure"; curesStatus: boolean }
  | { kind: "poison-damage"; resolvedAmount: number };
function integer(value: unknown, min: number, max: number): void {
  if (!Number.isSafeInteger(value) || Number(value) < min || Number(value) > max)
    throw new Error("Condition input is outside the supported bounds");
}
function validate(unit: Fe7ConditionUnit): void {
  if (!unit || typeof unit !== "object") throw new Error("Missing condition unit");
  // Pinned HP accessors use signed bytes. Larger values are not generalized.
  integer(unit.effectiveMaxHp, 1, 127); integer(unit.hp, 1, unit.effectiveMaxHp);
  if (unit.condition !== "none" && unit.condition !== "poison") throw new Error("Unsupported condition");
  integer(unit.remainingTurns, unit.condition === "none" ? 0 : 1, unit.condition === "none" ? 0 : 15);
}
/** Applies one explicitly selected operation to a copy. Caller remains responsible
 * for faction, map eligibility, phase boundaries, stage ordering and RNG. Rejects
 * lethal poison rather than inventing death, one-HP-floor or game-over semantics. */
export function applyFe7ConditionStep(unit: Fe7ConditionUnit, step: Fe7ConditionStep): Fe7ConditionUnit {
  validate(unit);
  if (!step || typeof step !== "object") throw new Error("Missing condition step");
  const result = { ...unit };
  switch (step.kind) {
    case "countdown":
      if (result.condition === "poison") {
        result.remainingTurns--;
        if (result.remainingTurns === 0) result.condition = "none";
      }
      return result;
    case "terrain-heal":
      integer(step.healPercent, 0, 100);
      result.hp = Math.min(result.effectiveMaxHp, result.hp + Math.floor(result.effectiveMaxHp * step.healPercent / 100));
      return result;
    case "terrain-cure":
      if (typeof step.curesStatus !== "boolean") throw new Error("Missing explicit terrain cure flag");
      if (step.curesStatus) { result.condition = "none"; result.remainingTurns = 0; }
      return result;
    case "poison-damage":
      integer(step.resolvedAmount, 1, 3);
      if (result.condition !== "poison") throw new Error("Poison damage requires an active poison condition");
      if (step.resolvedAmount >= result.hp) throw new Error("Lethal poison requires an unverified death policy");
      result.hp -= step.resolvedAmount;
      return result;
    default: throw new Error("Unsupported condition step");
  }
}
