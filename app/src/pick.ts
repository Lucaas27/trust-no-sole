/** Tapping a player. With two picks, the first is 1. Removing 1 makes 2 the new 1, and a third pick replaces the second. */
export function pickNext(chosen: readonly number[], who: number, max: number) {
  return chosen.includes(who) ? chosen.filter((one) => one !== who) : [...chosen.slice(0, max - 1), who];
}
