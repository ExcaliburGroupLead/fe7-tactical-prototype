import { describe, expect, it } from 'vitest';
import { calculateFe7Growth, type Fe7GrowthVector } from '../../src/rules/progression/growth';

// Actual isolated ROM execution, not a normal-input growth trace or prototype
// RNG identity. Run42432309864/job128583682222/artifact13598091186.
// Target branch head:6b4463260e231ac5f3a0e9f51c2dd4edc755229f.
// GitHub synthetic PR merge executed:0fdf9479fcf46bdda9df8e910d83e65f200cfe79.
// Sanitized JSON SHA256:5897ff7976ffeb17c7f38d27d7dbe3d0bcdf4a8dffb83cf8a46a3d393e14e9c2.
// Only derived numeric fields are transcribed. No ROM/state/source bytes.
const seed = [1, 9029, 43981] as const;
const recordedRawDraws = [32666, 19830, 53865, 18855, 53408, 39511, 38813, 7677, 56384, 49624, 15861, 31086, 10363, 2729, 10889, 6562, 23967, 18430, 51579, 19829, 21910];
const caps: Fe7GrowthVector = [60, 20, 20, 20, 20, 20, 30];
const stats: Fe7GrowthVector = [23, 7, 5, 7, 7, 0, 3];
const fill = (n: number): Fe7GrowthVector => [n, n, n, n, n, n, n];
const cases = [
  { id: 'zero', rate: 0, boosted: false, capped: false, count: 21, gains: fill(0), afterRng: [21910, 19829, 51579] },
  { id: 'hundred', rate: 100, boosted: false, capped: false, count: 7, gains: fill(1), afterRng: [38813, 39511, 53408] },
  { id: 'capped-hundred', rate: 100, boosted: false, capped: true, count: 7, gains: fill(0), afterRng: [38813, 39511, 53408] },
  { id: 'retry-first-success', rate: 20, boosted: false, capped: false, count: 8, gains: [1, 0, 0, 0, 0, 0, 0], afterRng: [7677, 38813, 39511] },
  { id: 'boosted-zero', rate: 0, boosted: true, capped: false, count: 21, gains: fill(0), afterRng: [21910, 19829, 51579] },
];
// Test-only exact NextRN recurrence from pinned asm/code_1.s blob
// 5967caa0d4a332d30ff0f5daa096c95fc452fb00. No uint32 engine conversion.
function referenceStream() {
  let state: number[] = [...seed];
  return {
    next() {
      const [a, b, c] = state;
      const raw = ((((b << 11) + (a >>> 5)) & 65535) ^ (((c << 1) + (b >>> 15)) & 65535));
      state = [raw, a, b];
      return raw;
    },
    state: () => [...state],
  };
}
describe('recorded isolated FE7 growth comparisons', () => {
  it('reproduces all21 separately observed ROM NextRN returns from exact three-word seed', () => {
    const stream = referenceStream();
    expect(Array.from({ length: 21 }, () => stream.next())).toEqual(recordedRawDraws);
    expect(stream.state()).toEqual([21910, 19829, 51579]);
  });
  it.each(cases)('$id matches recorded gains, draw consumption and exact after RNG', c => {
    const stream = referenceStream();
    const result = calculateFe7Growth({ rates: fill(c.rate), current: c.capped ? caps : stats, caps, growthBoost: c.boosted, nextUint16: () => stream.next() });
    expect(result.gains).toEqual(c.gains);
    expect(result.drawCount).toBe(c.count);
    expect(result.draws.map(draw => draw.random16)).toEqual(recordedRawDraws.slice(0, c.count));
    expect(result.draws.map(draw => draw.random100)).toEqual(recordedRawDraws.slice(0, c.count).map(raw => Math.floor(raw * 100 / 65536)));
    expect(stream.state()).toEqual(c.afterRng);
  });
});
