// Experimental comparison only: neither growth method is an approved game rule.
// Inputs are starting/base stats; class bonuses and movement budgets stay separate.
export interface GrowthProfile {
  startingStats: Record<string, number>;
  rates: Record<string, number>;
  caps: Record<string, number>;
}

export type GrowthMode = "fixed" | "seeded-random";
export const MAX_GROWTH_LEVELS = 1000;

export interface GrowthStep {
  /** One-based count of levels gained since the supplied starting origin. */
  level: number;
  stats: Record<string, number>;
  /** Actual gains during this level, after applying caps. */
  gains: Record<string, number>;
}

export interface GrowthSimulation {
  stats: Record<string, number>;
  gains: Record<string, number>;
  levelsGained: number;
  mode: GrowthMode;
  seed: number;
  steps: GrowthStep[];
}

function requireRule(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function recordKeys(value: Record<string, number>): string[] {
  requireRule(value && typeof value === "object" && !Array.isArray(value), "Growth inputs must be numeric records");
  return Object.keys(value).sort();
}

function validateProfile(profile: GrowthProfile): string[] {
  requireRule(profile && typeof profile === "object", "A growth profile is required");
  const stats = recordKeys(profile.startingStats);
  const rates = recordKeys(profile.rates);
  const caps = recordKeys(profile.caps);
  requireRule(stats.length > 0 && stats.every((key) => key.trim().length > 0), "Growth stat keys must be nonempty");
  requireRule(JSON.stringify(stats) === JSON.stringify(rates) && JSON.stringify(stats) === JSON.stringify(caps), "Starting stats, rates and caps must have matching keys");
  for (const stat of stats) {
    requireRule(!["mov", "movement", "mobility"].includes(stat.toLowerCase()), "Movement budgets are excluded from stat growth");
    const base = profile.startingStats[stat];
    const cap = profile.caps[stat];
    const rate = profile.rates[stat];
    requireRule(Number.isSafeInteger(base) && base >= 0, "Starting stats must be nonnegative safe integers");
    requireRule(Number.isSafeInteger(cap) && cap >= base, "Stat caps must be safe integers at least equal to starting stats");
    requireRule(Number.isInteger(rate) && rate >= 0 && rate <= 100, "Growth rates must be integer percentages from zero to 100");
  }
  return stats;
}

// Key-derived local streams keep each stat stable when unrelated stats are added
// or object properties are reordered. This is a prototype PRNG, not combat RNG.
function statStream(seed: number, stat: string): () => number {
  let state = (seed ^ 2166136261) >>> 0;
  for (let index = 0; index < stat.length; index += 1) state = Math.imul(state ^ stat.charCodeAt(index), 16777619) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 0x100000000;
  };
}

/**
 * Always simulate from the same starting origin. Fixed gains use cumulative
 * floor(rate * levels / 100); reseeding/rebasing partial awards is not supported.
 */
export function simulateGrowth(profile: GrowthProfile, levelsGained: number, mode: GrowthMode, seed: number): GrowthSimulation {
  const keys = validateProfile(profile);
  requireRule(Number.isInteger(levelsGained) && levelsGained >= 0 && levelsGained <= MAX_GROWTH_LEVELS, `Levels gained must be an integer from zero to ${MAX_GROWTH_LEVELS}`);
  requireRule(mode === "fixed" || mode === "seeded-random", "Unknown experimental growth mode");
  requireRule(Number.isSafeInteger(seed) && seed >= 0 && seed <= 0xffffffff, "Seed must be an unsigned 32-bit integer");
  const stats = Object.fromEntries(keys.map((key) => [key, profile.startingStats[key]]));
  const streams = Object.fromEntries(keys.map((key) => [key, statStream(seed, key)]));
  const steps: GrowthStep[] = [];
  for (let level = 1; level <= levelsGained; level += 1) {
    const gains = Object.fromEntries(keys.map((key) => [key, 0]));
    for (const stat of keys) {
      const before = stats[stat];
      if (mode === "fixed") {
        // Clamp the gain before adding it to a potentially large base stat.
        const expected = Math.floor(profile.rates[stat] * level / 100);
        stats[stat] = profile.startingStats[stat] + Math.min(expected, profile.caps[stat] - profile.startingStats[stat]);
      } else {
        const gained = Math.floor(streams[stat]() * 100) < profile.rates[stat] ? 1 : 0;
        stats[stat] += Math.min(gained, profile.caps[stat] - stats[stat]);
      }
      gains[stat] = stats[stat] - before;
    }
    steps.push({ level, stats: { ...stats }, gains });
  }
  return {
    stats: { ...stats },
    gains: Object.fromEntries(keys.map((key) => [key, stats[key] - profile.startingStats[key]])),
    levelsGained, mode, seed, steps
  };
}
