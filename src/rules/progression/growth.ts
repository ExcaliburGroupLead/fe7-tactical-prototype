/** Pinned FE7 US source-derived level-growth calculation only. No level/profile
 * mutation or default RNG. See docs/reference/fe7-growth-policy.md. */
export const FE7_GROWTH_ORDER = ['hp', 'pow', 'skl', 'spd', 'def', 'res', 'lck'] as const;
export type Fe7GrowthStat = typeof FE7_GROWTH_ORDER[number];
export type Fe7GrowthVector = readonly [number, number, number, number, number, number, number];
export interface Fe7GrowthInput {
  /** Character base growth bytes, in FE7_GROWTH_ORDER. */
  rates: Fe7GrowthVector;
  current: Fe7GrowthVector;
  /** Actual caps; HP60 or120 and LCK30. Other caps must come from class metadata. */
  caps: Fe7GrowthVector;
  growthBoost: boolean;
  /** Advances the caller-owned canonical RNG exactly once and returns0..65535.
   * Every invocation is consumed, even for guaranteed success/failure or caps. */
  nextUint16: () => number;
}
export interface Fe7GrowthDraw {
  index: number;
  stat: Fe7GrowthStat;
  pass: 0 | 1 | 2;
  rate: number;
  random16: number;
  random100: number;
  rawGain: number;
}
export interface Fe7GrowthResult {
  rawGains: number[];
  gains: number[];
  after: number[];
  draws: Fe7GrowthDraw[];
  drawCount: number;
}
function bounded(value: unknown, max: number): void {
  if (!Number.isInteger(value) || Number(value) < 0 || Number(value) > max) throw new Error('Invalid FE7 growth metadata');
}
export function calculateFe7Growth(input: Fe7GrowthInput): Fe7GrowthResult {
  if (!input || typeof input.growthBoost !== 'boolean' || typeof input.nextUint16 !== 'function') throw new Error('Explicit growth metadata and RNG required');
  for (const [vector, max] of [[input.rates, 255], [input.current, 127], [input.caps, 127]] as const) {
    if (!Array.isArray(vector) || vector.length !== 7) throw new Error('Seven ordered growth values required');
    for (let i = 0; i < 7; i++) bounded(vector[i], max);
  }
  if (![60,120].includes(input.caps[0]) || input.caps[6] !== 30) throw new Error('Unsupported FE7 HP/luck caps');
  // Limit this calculator to valid pre-growth state; do not invent repair policy.
  if (input.current.some((value, i) => value > input.caps[i])) throw new Error('Pre-growth stats exceed supplied caps');
  const draws: Fe7GrowthDraw[] = [];
  const rawGains = Array<number>(7).fill(0);
  const roll = (i: number, pass: 0 | 1 | 2): number => {
    const rate = input.rates[i] + (pass === 0 && input.growthBoost ? 5 : 0);
    // GetStatIncrease subtracts100 only while >100, leaving100 (not0)
    // at exact multiples. It still consumes its unconditional RandRoll draw.
    const guaranteed = rate === 0 ? 0 : Math.floor((rate - 1) / 100);
    const remainder = rate - 100 * guaranteed;
    const random16 = input.nextUint16(); bounded(random16, 65535);
    const random100 = Math.floor(random16 * 100 / 65536);
    const rawGain = guaranteed + Number(remainder > random100);
    draws.push({index: draws.length, stat: FE7_GROWTH_ORDER[i], pass, rate, random16, random100, rawGain});
    return rawGain;
  };
  for (let i = 0; i < 7; i++) rawGains[i] = roll(i, 0);
  if (rawGains.reduce((sum, value) => sum + value, 0) === 0) {
    retry: for (const pass of [1, 2] as const) {
      for (let i = 0; i < 7; i++) {
        rawGains[i] = roll(i, pass);
        if (rawGains[i] !== 0) break retry;
      }
    }
  }
  const gains = rawGains.map((value, i) => Math.min(value, input.caps[i] - input.current[i]));
  return {rawGains, gains, after: gains.map((value, i) => input.current[i] + value), draws, drawCount: draws.length};
}
