// A trial: the unmasking with a light that glides from shoe to shoe. The approved clip is in unmask-frames.ts and stays as it is.
// The light arrives when the approved one jumps, and the timing never depends on the mole.
import { back, mix, part, smooth } from './curves.ts';
import type { ShoeId } from './data.ts';
import { LIGHT, unmaskFrame, type Frame, type Place, type UnmaskOptions } from './unmask-frames.ts';
import { unmaskScene, type Layer } from './unmask-scene.ts';

/** The light sits still for this much of each step, then moves. The steps get longer, so it slows down. */
const REST = 0.2;
const APPEARS = 5.8;
/** The last shoe grows until it fills the screen. */
const GROWS = [8.6, 9] as const;

export function glideFrame(t: number, options: UnmaskOptions): Frame {
  'worklet';
  const f = unmaskFrame(t, options) as Record<string, Place>;
  if (t < APPEARS || t >= 10) return f;
  const { w, h, mole } = options;
  const last = LIGHT.length - 1;
  const seat = (k: number) => (((mole - (last - k) * 5) % 6) + 60) % 6;
  const x = (i: number) => w * (0.2 + 0.3 * (i % 3));
  const y = (i: number) => h * (i > 2 ? 0.6 : 0.4);
  // The step it is on, and how far it is towards the next shoe.
  let k = 0;
  for (let i = 1; i <= last; i++) if (t >= LIGHT[i]) k = i;
  const moved = k < last ? part(t, mix(LIGHT[k], LIGHT[k + 1], REST), LIGHT[k + 1]) : 0;
  const go = smooth(moved);
  const from = seat(k);
  const to = k < last ? seat(k + 1) : from;
  const size = smooth(part(t, APPEARS, LIGHT[0]));
  const alone = t >= GROWS[0];
  f.light = [mix(x(from), x(to), go), mix(y(from), y(to), go), 0, size, size, alone ? 0 : 1];
  // A shoe looks nervous once the light has arrived, until the light is halfway to the next one.
  const lit = t >= LIGHT[0] && moved < 0.5 ? from : -1;
  for (let i = 0; i < 6; i++) {
    const gone = alone && i === from;
    f[`seat${i}a`] = [0, 0, 0, 1, 1, i === lit || gone ? 0 : 1];
    f[`seat${i}b`] = [0, 0, 0, 1, 1, i === lit && !gone ? 1 : 0];
  }
  if (!alone) return f;
  // The light and its shoe grow from their seat, while the other shoes fade away.
  f.dark = [0, 0, 0, 1, 1, 1 - part(t, GROWS[0], 8.8)];
  const grown = back(smooth(part(t, GROWS[0], GROWS[1])));
  const pool = mix(0.41 / 0.92, 1, grown);
  f.pool = [(x(from) - w / 2) * (1 - grown), (y(from) - h * 0.41) * (1 - grown), 0, pool, pool, 1];
  const one = mix(0.3 / 0.7, 1, grown);
  const [, , turn, sx, sy] = f.one;
  f.one = [(x(from) - w / 2) * (1 - grown), (y(from) + w * 0.02 - h * 0.41) * (1 - grown), turn, sx * one, sy * one, 1];
  return f;
}

/** The same scene, but the last shoe's background sits behind the other shoes, so they show while they fade. */
export function glideScene(w: number, h: number, seats: readonly ShoeId[], short: boolean): Layer[] {
  return unmaskScene(w, h, seats, short).flatMap((layer) => {
    if (layer.id === 'dark') return [{ id: 'floor', key: 'alone', x: 0, y: 0, w, h, colour: layer.colour }, layer];
    return [layer.id === 'alone' ? { ...layer, colour: undefined } : layer];
  });
}
