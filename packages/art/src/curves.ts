// The curves of design/screens/moments.js. They run on the phone's drawing thread, so each one is a worklet.

/** How far t is from a to b, from 0 to 1. */
export function part(t: number, a: number, b: number) {
  'worklet';
  return Math.max(0, Math.min(1, (t - a) / (b - a)));
}
export function mix(a: number, b: number, t: number) {
  'worklet';
  return a + (b - a) * t;
}
export function smooth(x: number) {
  'worklet';
  return x * x * (3 - 2 * x);
}
export function out(x: number) {
  'worklet';
  return 1 - (1 - x) ** 3;
}
/** Goes a little too far, then settles. */
export function back(x: number) {
  'worklet';
  return x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2;
}
/** CSS cubic-bezier(). */
export function bezier(x: number, [x1, y1, x2, y2]: readonly number[]) {
  'worklet';
  if (x <= 0 || x >= 1) return x <= 0 ? 0 : 1;
  let low = 0;
  let high = 1;
  let u = x;
  for (let i = 0; i < 18; i++) {
    const at = 3 * (1 - u) ** 2 * u * x1 + 3 * (1 - u) * u * u * x2 + u ** 3;
    if (at < x) low = u;
    else high = u;
    u = (low + high) / 2;
  }
  return 3 * (1 - u) ** 2 * u * y1 + 3 * (1 - u) * u * u * y2 + u ** 3;
}
