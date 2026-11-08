/** Source-derived FE7 US Eliwood Normal calculations. Not connected to actions,
 * saves or RNG. See docs/reference/fe7-progression-policies.md for evidence and
 * the ordinary-battle scope; this is not a complete progression policy. */
export interface Fe7ExperienceUnit {
  level: number;
  promoted: boolean;
  classPower: number;
  /** Power of JInfo.jid_promote's class, required only for promoted units.
   * The caller must resolve the actual table link, not assume its meaning. */
  linkedClassPower: number | null;
}
export interface Fe7NormalCombatExperience {
  mode: "fe7-us-eliwood-normal";
  actor: Fe7ExperienceUnit & { player: boolean; experience: number; alive: boolean; assassin: boolean };
  target: Fe7ExperienceUnit & { player: boolean; alive: boolean; thief: boolean; boss: boolean; finalBoss: boolean };
  /** The resolver's positive-damage flag, set before HP-loss clamping. It is not
   * inferred from animation, weapon durability or number of hits. */
  positiveDamageRecorded: boolean;
  silencerRecorded: boolean;
}
export interface Fe7ExperienceAward {
  amount: number;
  round: number;
  kill: number;
  reason: "ineligible" | "no-positive-damage" | "combat";
}
const bool = (v: unknown): void => { if (typeof v !== "boolean") throw new Error("Expected an explicit boolean"); };
const integer = (v: unknown, min: number, max: number): void => {
  if (!Number.isSafeInteger(v) || Number(v) < min || Number(v) > max) throw new Error("Experience metadata is outside its source bounds");
};
function validateUnit(unit: Fe7ExperienceUnit): void {
  if (!unit || typeof unit !== "object") throw new Error("Missing experience unit metadata");
  integer(unit.level, 1, 20); integer(unit.classPower, 1, 127); bool(unit.promoted);
  if (unit.promoted) integer(unit.linkedClassPower, 1, 127);
  else if (unit.linkedClassPower !== null) throw new Error("Unpromoted units must not invent a linked-class modifier");
}
const effectiveLevel = (unit: Fe7ExperienceUnit) => unit.level + (unit.promoted ? 20 : 0);
const killValue = (unit: Fe7ExperienceUnit) => unit.level * unit.classPower + (unit.promoted ? 20 * unit.linkedClassPower! : 0);

/** GetUnitRoundExp, with division truncated only after the nonnegative numerator. */
export function calculateFe7RoundExperience(actor: Fe7ExperienceUnit, target: Fe7ExperienceUnit): number {
  validateUnit(actor); validateUnit(target);
  return Math.trunc(Math.max(0, 31 + effectiveLevel(target) - effectiveLevel(actor)) / actor.classPower);
}

/** Explicitly excludes staff, arena/link/special contexts, other routes/modes,
 * growth, level application and promotions. Does not mutate any caller data. */
export function calculateFe7EliwoodNormalCombatExperience(facts: Fe7NormalCombatExperience): Fe7ExperienceAward {
  if (!facts || facts.mode !== "fe7-us-eliwood-normal") throw new Error("Unsupported FE7 experience mode");
  validateUnit(facts.actor); validateUnit(facts.target);
  const { actor, target } = facts;
  [actor.player, actor.alive, actor.assassin, target.player, target.alive, target.thief, target.boss,
    target.finalBoss, facts.positiveDamageRecorded, facts.silencerRecorded].forEach(bool);
  integer(actor.experience, 0, 255);
  if (actor.experience > 99 && actor.experience !== 255) throw new Error("Expected a committed EXP value or the disabled sentinel");
  if (!actor.player || !actor.alive || actor.experience === 255 || target.player || target.finalBoss)
    return { amount: 0, round: 0, kill: 0, reason: "ineligible" };
  if (!facts.positiveDamageRecorded) return { amount: 1, round: 0, kill: 0, reason: "no-positive-damage" };
  const round = calculateFe7RoundExperience(actor, target);
  let kill = 0;
  if (!target.alive) {
    const own = killValue(actor), other = killValue(target);
    const deduction = other <= own ? Math.trunc(own / 2) : own;
    const bonus = (target.thief ? 20 : 0) + (target.boss ? 40 : 0);
    const multiplier = actor.assassin && facts.silencerRecorded ? 2 : 1;
    kill = Math.max(0, (20 + other - deduction + bonus) * multiplier);
  }
  return { amount: Math.min(100, Math.max(0, round + kill)), round, kill, reason: "combat" };
}
