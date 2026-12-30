/** Mixes numbers into one, so each player and each moment gets luck of its own. */
export function mix(...numbers: number[]): number {
  let hash = 0x9e3779b9;
  for (const n of numbers) {
    hash = Math.imul(hash ^ n, 0x85ebca6b);
    hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
    hash ^= hash >>> 16;
  }
  return hash >>> 0;
}

export type Random = {
  /** A whole number from 0 up to, but not including, n. */
  below(n: number): number;
  /** True this many times in a hundred. */
  chance(percent: number): boolean;
  pick<T>(from: readonly T[]): T;
  shuffle<T>(list: readonly T[]): T[];
};

/** Mulberry32: whole numbers only, so every phone gets the same answers from the same seed. */
export function randomFrom(seed: number): Random {
  let state = seed | 0;
  const below = (n: number) => {
    state = (state + 0x6d2b79f5) | 0;
    let x = Math.imul(state ^ (state >>> 15), 1 | state);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return Math.floor((((x ^ (x >>> 14)) >>> 0) * n) / 4294967296);
  };
  return {
    below,
    chance: (percent) => below(100) < percent,
    pick: (from) => from[below(from.length)]!,
    shuffle: (list) => {
      const left = [...list];
      return list.map(() => left.splice(below(left.length), 1)[0]!);
    },
  };
}
