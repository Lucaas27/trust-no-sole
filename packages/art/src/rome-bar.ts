// The road to Rome: a slim bar that says how far is left. It's given only what a Headline told everyone.
import { mix, out, part } from './curves.ts';
import { pictures } from './data.ts';
import type { Frame, Layer, Place } from './layers.ts';
import type { Drawing } from './shapes.ts';

/** The room beside the bar for Rome, the space above it for Rome's top, and how high the whole is. */
const [ROOM, TOP] = [40, 7];
export const barTall = (high: number) => Math.ceil(TOP + high + 5);
/** A broken piece is at least this wide, so that it can be seen. */
const PIECE = 26;

export type BarOptions = {
  w: number;
  /** How thick the bar is. */
  high: number;
  rome: number;
  /** What's left now. After a sabotage, that's with the loss already taken off. */
  left: number;
  /** What the mole took today. Only on that day's own Headline. */
  lost?: number;
  /** The last day, until the vote is over. */
  fog?: boolean;
};
export type BarColours = { on: string; soft: string; fog: string; orange: string };
/** What the Headline's clip counts: from last night's place, up by the whole day, then back by what was lost. `covered` is null on the last day, when nothing may move. */
export type DayMoved = { from: number; covered: number | null; lost: number };

/** Where the bar's full part ends. It never looks finished before Rome. */
export function barEnd(left: number, { w, high, rome }: Pick<BarOptions, 'w' | 'high' | 'rome'>) {
  'worklet';
  const long = w - ROOM;
  return left > 0 ? Math.min(Math.max(high, ((rome - left) / rome) * long), long - 3) : long;
}

/** When the mole strikes, and when the lost distance has gone. */
const [HIT, GONE] = [5.8, 6.5];
/** What the day has come to at this moment, before it is rounded. */
function moved(t: number, covered: number, lost: number) {
  'worklet';
  return covered * out(part(t, 2.5, 3.4)) - lost * part(t, HIT, GONE);
}
/** The big number. It counts in whole tens, up as the bar grows, then down to what the day came to. */
export function kmCounted(t: number, covered: number, lost = 0) {
  'worklet';
  if (t >= GONE) return covered - lost;
  return t >= 3.4 && t <= HIT ? covered : Math.round(moved(t, covered, lost) / 10) * 10;
}
/** What's left at the same moment, so the two always agree. */
export function leftCounted(t: number, { from, covered, lost }: DayMoved) {
  'worklet';
  return covered === null ? from : Math.max(0, from - kmCounted(t, covered, lost));
}
/** "You're in Rome" waits until the bridge has held or gone. */
export function arrivedAt(t: number, { from, covered, lost }: DayMoved) {
  'worklet';
  return from === 0 || (covered !== null && t >= HIT && from <= covered - lost);
}

/** Where the bar's parts are at this moment of the Headline's clip. At its end, that's the bar that stays. */
export function barFrame(t: number, options: BarOptions, { from, covered, lost }: DayMoved): Frame {
  'worklet';
  const f: Record<string, Place> = {};
  // A place already reached can't be lost, so nothing breaks off in Rome.
  const broken = covered !== null && lost > 0 && options.left > 0 && t >= HIT;
  const now = covered === null ? from : t >= GONE ? options.left : Math.max(0, from - moved(t, covered, lost));
  f.fill = [barEnd(now, options), 0, 0, 1, 1, broken ? 0 : 1];
  f.broken = [0, 0, 0, 1, 1, broken ? 1 : 0];
  // It cracks, then drops and tilts.
  const drop = broken ? part(t, 5.95, GONE) : 0;
  f.piece = [mix(-2.5, 3, out(drop)), 7 * drop * drop, 5 * drop, 1, 1, broken ? 1 : 0];
  return f;
}

/** The torn edge: how far to the side, and how far down. */
const TORN = [[0, 0], [-3.5, 0.28], [2.5, 0.52], [-3, 0.78], [0, 1]] as const;
const n = (x: number) => Math.round(x * 100) / 100;

export function barLayers(options: BarOptions, night: boolean, { on, soft, fog: cloud, orange }: BarColours): Layer[] {
  const { w, high, rome, left, lost = 0, fog } = options;
  const long = w - ROOM;
  const round = high / 2;
  const tall = barTall(high);
  const whole = { x: 0, y: 0, w, h: tall };
  const drawn = (shapes: Drawing['shapes']) => ({ ...whole, drawing: { box: [0, 0, w, tall] as const, shapes } });
  const layers: Layer[] = [
    { id: 'track', x: 0, y: TOP, w: long, h: high, colour: soft, round: true },
    { id: 'window', x: 0, y: TOP, w: long, h: high, round: true, clip: true, children: [{ id: 'fill', key: 'fill', x: -long, y: 0, w: long, h: high, colour: on, round: true }] },
  ];
  if (lost > 0 && left > 0) {
    // Not barEnd: this is where the design tears it, also right in front of Rome.
    const at = (km: number) => Math.max(high, ((rome - km) / rome) * long);
    const x = at(left);
    const end = Math.max(Math.min(long, at(left - lost)), x + PIECE);
    const edge = (from: number, corners: readonly (readonly [number, number])[], top = TOP) => corners.map(([a, b]) => `${n(from + a)} ${n(top + b * high)}`).join('L');
    layers.push({ id: 'broken', key: 'broken', ...drawn([{ d: `M${round} ${TOP}L${edge(x, TORN)}L${round} ${TOP + high}A${round} ${round} 0 0 1 ${round} ${TOP}Z`, fill: on }]) });
    // Its own picture has room to spare, so that no corner is cut off.
    const [from, wide] = [x - 6, end - x + 12];
    layers.push({
      id: 'piece', key: 'piece', x: from, y: TOP - 6, w: wide, h: high + 12, pivot: [(end - x) / 2 + 6, high / 2 + 6],
      drawing: { box: [0, 0, wide, high + 12], shapes: [{ d: `M${edge(10, TORN.toReversed(), 6)}L${n(end - from - round)} 6A${round} ${round} 0 0 1 ${n(end - from - round)} ${6 + high}Z`, fill: orange }] },
    });
  }
  if (fog && left > 0) {
    const from = barEnd(left, options) + 13;
    const to = Math.max(from, long - 9);
    const last = Math.max(1, Math.round((to - from) / 11));
    layers.push({
      id: 'fog', ...drawn(Array.from({ length: last + 1 }, (_, i) => {
        const r = i === 0 || i === last ? 10 : 12;
        const [cx, cy] = [n(from + ((to - from) * i) / last), TOP + round + (i % 2 ? -3 : 2)];
        return { d: `M${n(cx - r)} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`, fill: cloud };
      })),
    });
  }
  const city = night ? pictures.smallRomeNight : pictures.smallRomeDay;
  const [, , cw, ch] = city.box;
  layers.push({ id: 'rome', x: w - cw, y: TOP + high + 1 - ch, w: cw, h: ch, drawing: city });
  return layers;
}
