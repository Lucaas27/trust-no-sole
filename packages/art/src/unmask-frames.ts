// The unmasking as a drawing of time: the same t always gives the same picture. From design/screens/moments.js.
// Before 10.0 seconds nothing may hint at who the mole is. The light moves with the same timing for everyone, in an order from light-order.ts.
import { back, mix, out, part, smooth } from './curves.ts';
import { seatAt, type Frame, type Place } from './layers.ts';

export const UNMASK_SECONDS = 13.4;
/** What the reduced version shows: [time, seconds held]. */
export const UNMASK_STILLS = [[4.6, 1.8], [9.4, 1.5], [13.4, 0.1]] as const;

/** `order` is every shoe the light visits, from lightOrder(). The last one is the mole. */
export type UnmaskOptions = {
  w: number;
  h: number;
  /** They fell short of Rome. */
  short: boolean;
  order: readonly number[];
  /** Points for each unit of the last picture, the mole in the shoe. */
  art: number;
};

/** When the light arrives at each shoe. The steps get longer, so it slows down. */
export const LIGHT = [5.9, 6.05, 6.2, 6.36, 6.54, 6.74, 6.98, 7.26, 7.6, 8.05];
/** It sits still for this much of each step, then glides on. */
const REST = 0.2;

export function unmaskFrame(t: number, { w, h, short, order, art }: UnmaskOptions): Frame {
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
  // 2. The light glides from shoe to shoe.
  const last = LIGHT.length - 1;
  let k = 0;
  for (let i = 1; i <= last; i++) if (t >= LIGHT[i]) k = i;
  const from = order[k];
  const to = order[Math.min(k + 1, last)];
  const moved = k < last ? part(t, mix(LIGHT[k], LIGHT[k + 1], REST), LIGHT[k + 1]) : 0;
  const go = smooth(moved);
  const [fromX, fromY] = seatAt(from, w, h);
  const [toX, toY] = seatAt(to, w, h);
  const bloom = smooth(part(t, 5.8, LIGHT[0]));
  const alone = t >= 8.6;
  show('dark', part(t, 5.6, 5.85) * (1 - part(t, 8.6, 8.8)));
  f.light = [mix(fromX, toX, go), mix(fromY, toY, go), 0, bloom, bloom, t < 5.8 || alone ? 0 : 1];
  // A shoe looks nervous once the light has arrived, until the light is halfway to the next one.
  const lit = t >= LIGHT[0] && moved < 0.5 ? from : -1;
  for (let i = 0; i < 6; i++) {
    const gone = alone && i === from;
    show(`seat${i}a`, i === lit || gone ? 0 : 1);
    show(`seat${i}b`, i === lit && !gone ? 1 : 0);
  }
  show('hiding', part(t, 5.9, 6.2));
  // 3. The last shoe and its light grow from their seat until they fill the screen. Then it shakes.
  show('alone', alone && t < 10 ? 1 : 0);
  const grown = back(smooth(part(t, 8.6, 9)));
  const [endX, endY] = seatAt(order[last], w, h);
  const [left, up] = [(endX - w / 2) * (1 - grown), (endY - h * 0.41) * (1 - grown)];
  const pool = mix(0.41 / 0.92, 1, grown);
  f.pool = [left, up, 0, pool, pool, 1];
  const shake = part(t, 9, 10);
  const one = mix(0.3 / 0.7, 1, grown);
  f.one = [left, up + w * 0.02 * (1 - grown), Math.sin(t * 66) * 5 * shake, one * (1 + 0.1 * Math.sin(shake * Math.PI) - 0.06 * shake), one * (1 - 0.16 * shake), 1];
  // 4. The mole climbs out.
  show('caught', t >= 10 ? 1 : 0);
  show('orange', t >= 10.3 ? 1 : 0);
  const burst = out(part(t, 10, 10.5));
  f.rays = [0, 0, (1 - burst) * -40 + part(t, 10, 13.4) * 6, burst, burst, 1];
  const pop = 1 + 0.1 * Math.sin(part(t, 10.1, 10.6) * Math.PI);
  f.art = [0, 0, 0, pop, pop, 1];
  const climb = back(part(t, 10.12, 10.62));
  f.rise = [0, (1 - climb) * 20 * art, 0, mix(0.55, 1, climb), climb, 1];
  f.paws = [0, (1 - back(part(t, 10, 10.25))) * 16 * art, 0, 1, 1, 1];
  const name = part(t, 10.5, 10.75);
  const size = mix(1.7, 1, out(name));
  f.name = [0, 0, 0, size, size, name > 0 ? 1 : 0];
  // The clip is drawn with three rows of votes. More of them come with the third, so its length and its cues stay the same.
  for (let i = 0; i < 6; i++) {
    const late = Math.min(i, 2) * 0.2;
    show(`vote${i}`, part(t, 11.3 + late, 11.45 + late));
    f[`bar${i}`] = [0, 0, 0, out(part(t, 11.35 + late, 11.9 + late)), 1, 1];
  }
  show('result', part(t, 12.3, 12.5));
  show('button', part(t, 12.7, 13));
  return f;
}

/** The distance left while they run, in whole tens: from the last Headline's to the end's. */
export function kmLeft(t: number, from: number, to: number) {
  'worklet';
  return Math.round(mix(from, to, smooth(part(t, 0, 3.7))) / 10) * 10;
}
