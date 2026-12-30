// The start of the role reveal as a drawing of time, up to the moment it waits for a finger. From design/screens/moments.js.
// It isn't given a role: nothing here can depend on it.
import { back, mix, part, smooth } from './curves.ts';
import type { ShoeId } from './data.ts';
import { darkSeats, seatAt, SEATS, type Frame, type Layer, type Place } from './layers.ts';

/** The clip waits here until the shoe is turned over. */
export const ROLE_WAITS_AT = 3.2;

export function roleFrame(t: number, w: number, h: number): Frame {
  'worklet';
  const f: Record<string, Place> = {};
  const show = (key: string, opacity: number) => {
    f[key] = [0, 0, 0, 1, 1, opacity];
  };
  // The light visits everyone in seating order.
  const i = Math.min(SEATS - 1, Math.max(0, (t - 0.3) / 0.3));
  const n = Math.floor(i);
  const go = smooth(part(i - n, 0.55, 1));
  const [fromX, fromY] = seatAt(n, w, h);
  const [toX, toY] = seatAt(Math.min(SEATS - 1, n + 1), w, h);
  const off = part(t, 2.1, 2.3);
  const size = mix(part(t, 0.1, 0.3), 0, off);
  f.spot = [mix(fromX, toX, go), mix(fromY, toY, go), 0, size, size, 1];
  for (let k = 0; k < SEATS; k++) {
    const lit = t > 0.3 && t < 2.1 && Math.round(n + go) === k;
    show(`one${k}a`, lit ? 0 : 1);
    show(`one${k}b`, lit ? 1 : 0);
  }
  show('opening', 1 - off);
  show('become', part(t, 0.1, 0.4) * (1 - part(t, 2, 2.2)));
  // Your own shoe hops in.
  const pool = back(part(t, 2.3, 2.75));
  f.pool = [0, 0, 0, pool, pool, t > 2.3 ? 1 : 0];
  const hop = part(t, 2.4, 2.9);
  f.hop = [0, (1 - hop) * h * 0.62 - Math.sin(hop * Math.PI) * 46, 0, 1, 1, t > 2.3 ? 1 : 0];
  show('wait', part(t, 2.8, 3.05));
  return f;
}

export function roleLayers(w: number, h: number, seats: readonly ShoeId[]): Layer[] {
  return [{ id: 'opening', key: 'opening', fades: true, x: 0, y: 0, w, h, children: darkSeats('one', 'spot', w, h, seats) }];
}
