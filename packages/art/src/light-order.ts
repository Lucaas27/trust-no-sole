// Which shoe the light visits at each step of the unmasking. The design has the same function, in design/screens/moments.js.

/** How many shoes the light stops at. The last one is the mole. */
export const LIGHT_STEPS = 10;

/**
 * The seed is the trip's own number for this clip, so everyone sees the same order, and the replay shows it again.
 * Pick it by chance, never from the mole or from the game's own seed: a phone may have it early, and it mustn't tell it anything.
 *
 * The first eight steps don't use the mole at all: every shoe once, then any shoe but the one just lit.
 * Only the ninth must also avoid the mole, because the light never visits a shoe twice in a row.
 */
export function lightOrder(seed: number, mole: number, travellers: number): number[] {
  let state = seed | 0;
  // Mulberry32: whole numbers only, so every phone gets the same answer.
  const pick = (from: readonly number[]) => {
    state = (state + 0x6d2b79f5) | 0;
    let x = Math.imul(state ^ (state >>> 15), 1 | state);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return from[Math.floor((((x ^ (x >>> 14)) >>> 0) / 4294967296) * from.length)]!;
  };
  const everyone = Array.from({ length: travellers }, (_, i) => i);
  const order: number[] = [];
  while (order.length < LIGHT_STEPS - 1) {
    const before = order[order.length - 1];
    const ninth = order.length === LIGHT_STEPS - 2;
    order.push(pick(everyone.filter((i) => (order.length < travellers ? !order.includes(i) : i !== before) && !(ninth && i === mole))));
  }
  return [...order, mole];
}
