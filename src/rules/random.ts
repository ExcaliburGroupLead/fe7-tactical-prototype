export interface RandomSource {
  nextInt(maxExclusive: number): number;
}

export function battleRandom(state: { rngState: number }): RandomSource {
  return {
    nextInt(maxExclusive: number): number {
      state.rngState = (state.rngState + 0x6d2b79f5) >>> 0;
      let value = state.rngState;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return Math.floor((((value ^ (value >>> 14)) >>> 0) / 4294967296) * maxExclusive);
    }
  };
}

export function makeSeededRandom(seed: number): RandomSource {
  let state = seed >>> 0;

  return {
    nextInt(maxExclusive: number): number {
      state += 0x6d2b79f5;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      return Math.floor(value * maxExclusive);
    }
  };
}

export function makeFixedRandom(values: number[]): RandomSource {
  let index = 0;

  return {
    nextInt(maxExclusive: number): number {
      if (values.length === 0) {
        return 0;
      }

      const value = values[index % values.length];
      index += 1;
      return Math.max(0, Math.min(maxExclusive - 1, value));
    }
  };
}

export function rollPercent(chance: number, random: RandomSource): boolean {
  if (chance <= 0) {
    return false;
  }
  if (chance >= 100) {
    return true;
  }
  return random.nextInt(100) < chance;
}

export function twoRnSuccessRate(displayedHit: number, random: RandomSource): boolean {
  const hit = Math.max(0, Math.min(100, displayedHit));
  if (hit <= 0) {
    return false;
  }
  if (hit >= 100) {
    return true;
  }

  const first = random.nextInt(100);
  const second = random.nextInt(100);
  return (first + second) / 2 < hit;
}
