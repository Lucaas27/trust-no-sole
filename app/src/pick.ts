/** Pick up to two. The first pick is 1. Removing 1 makes 2 the new 1, and a third pick replaces the second. */
export function pickNext(chosen: readonly string[], name: string) {
  return chosen.includes(name) ? chosen.filter((one) => one !== name) : [...chosen.slice(0, 1), name];
}
