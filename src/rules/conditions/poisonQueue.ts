/** Source-derived, explicit-input poison policies, not a live phase scheduler.
 * See docs/reference/fe7-poison-queue-policy.md. No RNG or game-state mutation. */
export type Fe7ConditionFaction = 0 | 0x40 | 0x80;

export interface Fe7PoisonUnitMetadata {
  readonly characterPresent: boolean;
  /** Full unsigned 32-bit source state flags, not inferred campaign flags. */
  readonly flags: number;
  /** Source unit+0x30: duration in the high nibble, status in the low nibble. */
  readonly statusByte: number;
}

export interface Fe7PoisonQueueInput {
  readonly faction: Fe7ConditionFaction;
  /** Exactly 63 positions. Index 0 is faction+1; index 62 is faction+0x3f.
   * Null explicitly represents no unit; holes or omitted slots are invalid. */
  readonly slots: readonly (Fe7PoisonUnitMetadata | null)[];
  /** Already resolved NextRN return values, one per eligible poison target.
   * Supplying values does NOT advance or identify the caller's RNG stream. */
  readonly random16: readonly number[];
}

export interface Fe7PoisonQueueEntry {
  slot: number;
  random16: number;
  resolvedAmount: number;
}

export interface Fe7PoisonQueue {
  entries: Fe7PoisonQueueEntry[];
  /** Values allocated by this plan, not RNG state advanced by this helper. */
  drawCount: number;
}

export interface Fe7PoisonHpInput {
  readonly hp: number;
  /** Already includes equipped-item HP bonuses. */
  readonly effectiveMaxHp: number;
}

export interface Fe7PoisonHpResult {
  hpBefore: number;
  hpAfter: number;
  damageApplied: number;
  /** Intent only. No DEAD/HIDDEN flags, character deletion or Game Over. */
  deathRequired: boolean;
}

function integer(value: unknown, min: number, max: number): void {
  if (!Number.isSafeInteger(value) || Number(value) < min || Number(value) > max)
    throw new Error("Invalid FE7 poison metadata or supplied random value");
}

/** Resolves the complete local poison queue before separate HP calculations.
 * Source 080243BC filters by character, 0x1002c flags and status nibble ONLY.
 * Does not decrement duration, clear expiry, inspect terrain/HP, or schedule
 * effects. The source's pre-commit death bookkeeping is not performed here. */
export function planFe7PoisonQueue(input: Fe7PoisonQueueInput): Fe7PoisonQueue {
  if (!input || ![0, 0x40, 0x80].includes(input.faction))
    throw new Error("Explicit FE7 condition faction required");
  if (!Array.isArray(input.slots) || input.slots.length !== 0x3f)
    throw new Error("All 63 faction slot positions must be explicit");
  const eligibleSlots: number[] = [];
  for (let index = 0; index < input.slots.length; index++) {
    const unit = input.slots[index];
    if (unit === null) continue;
    if (!unit || typeof unit !== "object" || Array.isArray(unit) || typeof unit.characterPresent !== "boolean")
      throw new Error("Explicit poison unit metadata or null required");
    integer(unit.flags, 0, 0xffffffff);
    integer(unit.statusByte, 0, 0xff);
    if (unit.characterPresent && (unit.flags & 0x0001002c) === 0 && (unit.statusByte & 0xf) === 1)
      eligibleSlots.push(input.faction + index + 1);
  }
  if (!Array.isArray(input.random16) || input.random16.length !== eligibleSlots.length)
    throw new Error("Exactly one supplied random value per eligible poison target required");
  const entries = eligibleSlots.map((slot, index) => {
    const random16 = input.random16[index];
    integer(random16, 0, 0xffff);
    return { slot, random16, resolvedAmount: Math.floor(random16 * 3 / 0x10000) + 1 };
  });
  return { entries, drawCount: entries.length };
}

/** Pure numerical result for one previously resolved poison target. Caller
 * supplies current living HP at the chosen commit boundary; this result alone
 * cannot implement death, support/rescue/events, SRAM writes or Game Over. */
export function resolveFe7PoisonHp(input: Fe7PoisonHpInput, resolvedAmount: number): Fe7PoisonHpResult {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new Error("Explicit poison HP metadata required");
  // Pinned HP accessors use signed bytes. Restrict to valid living inputs.
  integer(input.effectiveMaxHp, 1, 127);
  integer(input.hp, 1, input.effectiveMaxHp);
  integer(resolvedAmount, 1, 3);
  const hpAfter = Math.max(0, input.hp - resolvedAmount);
  return { hpBefore: input.hp, hpAfter, damageApplied: input.hp - hpAfter, deathRequired: hpAfter === 0 };
}
