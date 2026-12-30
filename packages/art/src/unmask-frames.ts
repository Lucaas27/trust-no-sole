// The unmasking as a drawing of time: the same t always gives the same picture. From design/screens/moments.js.
// Before 10.0 seconds nothing may hint at who the mole is. The light slows down the same way for everyone.
import { back, mix, out, part, smooth } from './curves.ts';

export const UNMASK_SECONDS = 13.4;
/** What the reduced version shows: [time, seconds held]. */
export const UNMASK_STILLS = [[4.6, 1.8], [9.4, 1.5], [13.4, 0.1]] as const;

/** Moved by x and y points, turned by degrees, stretched, then faded. */
export type Place = readonly [x: number, y: number, turn: number, sx: number, sy: number, opacity: number];
export type Frame = Record<string, Place>;
export type UnmaskOptions = { w: number; h: number; short: boolean; mole: number };

export const LIGHT = [5.9, 6.05, 6.2, 6.36, 6.54, 6.74, 6.98, 7.26, 7.6, 8.05];

export function unmaskFrame(t: number, { w, h, short, mole }: UnmaskOptions): Frame {
  'worklet';
  const f: Record<string, Place> = {};
  const show = (key: string, opacity: number) => {
    f[key] = [0, 0, 0, 1, 1, opacity];
  };
  // 1. Everyone runs to Rome. The landscape is drawn 400 wide and covers the screen.
  const unit = Math.max(w / 400, h / 420);
  const run = smooth(part(t, 0, 3.7)) * (short ? 0.62 : 1);
  show('road', 1 - part(t, 5.4, 5.75));
  f.far = [-run * 430 * unit, 0, 0, 1, 1, 1];
  f.middle = [-run * 862 * unit, 0, 0, 1, 1, 1];
  f.near = [-run * 1040 * unit, 0, 0, 1, 1, 1];
  const clear = smooth(part(t, 0.5, 1.9));
  f.fog = [-clear * 170 * unit, clear * 40 * unit, 0, 1 + clear * 0.5, 1 + clear * 0.5, 1 - part(t, 0.8, 1.8)];
  const running = t < 3.7;
  for (let i = 0; i < 6; i++) {
    const wave = t * 1.35 * 8.5 + i * 1.1;
    const jump = short ? 0 : -Math.abs(Math.sin((t - 3.7) * 7 + i * 0.5)) * 34 * (1 - part(t, 4.6, 5.3));
    f[`run${i}`] = running ? [0, -Math.abs(Math.sin(wave)) * 11.7, Math.sin(wave) * 6.5, 1, 1, 1] : [0, jump, 0, 1, 1, 1];
    show(`run${i}a`, running ? 1 : 0);
    show(`run${i}b`, running ? 0 : 1);
  }
  show('count', running ? 1 : 0);
  const arrive = back(part(t, 3.7, 4));
  f.arrive = [0, 0, 0, arrive, arrive, running ? 0 : 1];
  // 2. The light visits everyone.
  show('dark', t < 8.6 ? part(t, 5.6, 5.85) : 0);
  let k = -1;
  for (const at of LIGHT) if (t >= at) k++;
  const lit = k < 0 ? -1 : (((mole - (9 - k) * 5) % 6) + 60) % 6;
  f.light = [w * (0.2 + 0.3 * (Math.max(0, lit) % 3)), h * (0.4 + 0.2 * (lit > 2 ? 1 : 0)), 0, 1, 1, lit < 0 ? 0 : 1];
  for (let i = 0; i < 6; i++) {
    show(`seat${i}a`, i === lit ? 0 : 1);
    show(`seat${i}b`, i === lit ? 1 : 0);
  }
  show('hiding', part(t, 5.9, 6.2));
  // 3. One shoe alone. It shakes.
  show('alone', t >= 8.6 && t < 10 ? 1 : 0);
  const pool = back(part(t, 8.6, 8.9));
  f.pool = [0, 0, 0, pool, pool, 1];
  const shake = part(t, 9, 10);
  f.one = [0, 0, Math.sin(t * 66) * 5 * shake, 1 + 0.1 * Math.sin(shake * Math.PI) - 0.06 * shake, 1 - 0.16 * shake, 1];
  // 4. The mole climbs out.
  show('caught', t >= 10 ? 1 : 0);
  show('orange', t >= 10.3 ? 1 : 0);
  const burst = out(part(t, 10, 10.5));
  f.rays = [0, 0, (1 - burst) * -40 + part(t, 10, 13.4) * 6, burst, burst, 1];
  const pop = 1 + 0.1 * Math.sin(part(t, 10.1, 10.6) * Math.PI);
  f.art = [0, 0, 0, pop, pop, 1];
  const climb = back(part(t, 10.12, 10.62));
  const art = Math.min(w / 288, (h * 0.42) / 356);
  f.rise = [0, (1 - climb) * 20 * art, 0, mix(0.55, 1, climb), climb, 1];
  f.paws = [0, (1 - back(part(t, 10, 10.25))) * 16 * art, 0, 1, 1, 1];
  const name = part(t, 10.5, 10.75);
  const size = mix(1.7, 1, out(name));
  f.name = [0, 0, 0, size, size, name > 0 ? 1 : 0];
  for (let i = 0; i < 3; i++) {
    show(`vote${i}`, part(t, 11.3 + i * 0.2, 11.45 + i * 0.2));
    f[`bar${i}`] = [0, 0, 0, out(part(t, 11.35 + i * 0.2, 11.9 + i * 0.2)), 1, 1];
  }
  show('result', part(t, 12.3, 12.5));
  show('button', part(t, 12.7, 13));
  return f;
}

/** The distance left while they run, in whole tens. */
export function kmLeft(t: number, short: boolean) {
  'worklet';
  return Math.round(mix(290, short ? 20 : 0, smooth(part(t, 0, 3.7))) / 10) * 10;
}
