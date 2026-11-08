/** Source-derived numeric rank and award arithmetic, not live rank eligibility.
 * Categories remain numeric because the reference catalog mapping is separate. */
export type Fe7NumericWeaponRank = null | "E" | "D" | "C" | "B" | "A" | "S";
const byte = (value: unknown): void => {
  if (!Number.isInteger(value) || Number(value) < 0 || Number(value) > 255) throw new Error("Weapon experience metadata must be an unsigned byte");
};
export function fe7WeaponRank(experience: number): Fe7NumericWeaponRank {
  byte(experience);
  if (experience === 0) return null;
  if (experience < 31) return "E";
  if (experience < 71) return "D";
  if (experience < 121) return "C";
  if (experience < 181) return "B";
  if (experience < 251) return "A";
  return "S";
}
export interface Fe7WeaponExperienceInput {
  current: readonly number[];
  classBase: readonly number[];
  categoryIndex: number;
  /** Exact post-resolution item-table value. A broken/changed item must not
   * silently reuse its old identity; current reference handling is separate. */
  experiencePerCount: number;
  /** Recorded battle counter, including misses and the extra terminal count.
   * It is not the number of rendered hits or the number of uses spent. */
  countedAttempts: number;
  promoted: boolean;
  /** Eligibility must be established by the canonical source adapter. This
   * calculator does not infer exceptional contexts/weapon flags from rank. */
  eligible: boolean;
}
export interface Fe7WeaponExperienceAward {
  before: number;
  after: number;
  delta: number;
  rankBefore: Fe7NumericWeaponRank;
  rankAfter: Fe7NumericWeaponRank;
  cap: 181 | 250 | 251;
  eligible: boolean;
}
export function calculateFe7WeaponExperience(input: Fe7WeaponExperienceInput): Fe7WeaponExperienceAward {
  if (!input || !Array.isArray(input.current) || !Array.isArray(input.classBase) || input.current.length !== 8 || input.classBase.length !== 8)
    throw new Error("Eight explicit current and class-base WEXP slots are required");
  for (let index = 0; index < 8; index++) { byte(input.current[index]); byte(input.classBase[index]); }
  byte(input.experiencePerCount);
  if (!Number.isInteger(input.categoryIndex) || input.categoryIndex < 0 || input.categoryIndex > 7 ||
      !Number.isInteger(input.countedAttempts) || input.countedAttempts < 0 || input.countedAttempts > 127)
    throw new Error("Unknown weapon category or invalid signed battle counter");
  if (typeof input.promoted !== "boolean" || typeof input.eligible !== "boolean") throw new Error("Explicit promotion and eligibility metadata is required");
  const before = input.current[input.categoryIndex];
  const anotherEarnedS = input.current.some((value, index) => index !== input.categoryIndex && value > 250 && input.classBase[index] !== 251);
  const cap = !input.promoted ? 181 : anotherEarnedS ? 250 : 251;
  const after = input.eligible ? Math.min(cap, before + input.experiencePerCount * input.countedAttempts) : before;
  return { before, after, delta: after - before, rankBefore: fe7WeaponRank(before), rankAfter: fe7WeaponRank(after), cap, eligible: input.eligible };
}
