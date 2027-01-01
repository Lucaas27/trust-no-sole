// The road to Rome: a slim bar that says how far is left. It's given only what a Headline told everyone.
import { mix, out, part } from './curves.ts';
import type { Frame, Layer, Place } from './layers.ts';
import type { Drawing } from './shapes.ts';

/** The space above the bar, and how high the whole is. */
const TOP = 7;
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
  /** What you plan to add today, in km. Only on the day's own page. */
  plan?: number;
};
export type BarColours = { on: string; plan: string; soft: string; fog: string; orange: string; sign: string };
/** What the Headline's clip counts: from last night's place, up by the whole day, then back by what was lost. `covered` is null on the last day, when nothing may move. */
export type DayMoved = { from: number; covered: number | null; lost: number };

/** The folded map at the end of the bar says that the map opens. It's larger with large text, when the bar is thicker. */
const signSize = (high: number) => {
  'worklet';
  return high > 16 ? 32 : 24;
};
/** How long the bar is beside its sign. */
export const barLong = (w: number, high: number) => {
  'worklet';
  return w - signSize(high) - 8;
};
/** The narrowest cloud, at the bar's normal thickness. All of the cloud grows with the bar. */
const CLOUD = 48;
/** The flat base, counted from the top of the bar. */
const BASE = 19;
/** The cloud's bumps are circles: how large, and how high their top is. The first and the last touch its ends. */
const [FIRST, LAST] = [[10, -1], [10, -1.5]] as const;
const BUMPS = [[12.5, -8], [14, -3.5], [17, -6.5], [12, -2.5], [16, -8.5], [13, -4], [18, -7], [12, -2]] as const;
const SIGN = 'M2.500 5.500L9 2.500L15 5.500L21.500 2.500V18.500L15 21.500L9 18.500L2.500 21.500ZM9 2.500V18.500M15 5.500V21.500';

type Sizes = Pick<BarOptions, 'w' | 'high' | 'rome' | 'fog'>;
/**
 * The fog: from where to where, in the bar's points. It starts 3 after the full part. Without room for the small cloud, it lies over the end of that part.
 * It's given only this morning's distance, so it can't tell anything about today.
 */
function cloudSpan(left: number, { w, high, rome }: Sizes) {
  'worklet';
  const long = barLong(w, high);
  const from = Math.max(high, ((rome - left) / rome) * long) + 3;
  return { from: Math.min(from, long + 2 - (CLOUD * high) / 16), to: long + 2 };
}
/** In fog the bar ends under the first bump, so that nothing shows between the bumps. */
const underCloud = (left: number, sizes: Sizes) => {
  'worklet';
  return cloudSpan(left, sizes).from + 0.75 * sizes.high;
};

/** Where the bar's full part ends. It never looks finished before Rome. */
export function barEnd(left: number, sizes: Sizes) {
  'worklet';
  const long = barLong(sizes.w, sizes.high);
  if (left <= 0) return long;
  const end = Math.min(Math.max(sizes.high, ((sizes.rome - left) / sizes.rome) * long), long - 3);
  return sizes.fog ? Math.min(end, underCloud(left, sizes)) : end;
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

/** One cloud with a flat base: a box with uneven bumps on it. It has as many as fill the width with the least stretching between them. */
function cloudShapes(wide: number): string[] {
  let best = { bumps: [] as (readonly [number, number])[], at: [0], stretch: Infinity };
  for (let many = 1; many < 40; many++) {
    const bumps = [FIRST, ...Array.from({ length: many }, (_, i) => BUMPS[i % BUMPS.length]!), LAST];
    const at = [0];
    for (let i = 1; i < bumps.length; i++) at.push(at[i - 1]! + 0.72 * (bumps[i - 1]![0] + bumps[i]![0]));
    const stretch = (wide - 20) / at.at(-1)!;
    if (Math.abs(Math.log(stretch)) < Math.abs(Math.log(best.stretch))) best = { bumps, at, stretch };
  }
  return [
    `M7 2H${n(wide - 7)}A7 7 0 0 1 ${n(wide)} 9V${BASE - 7}A7 7 0 0 1 ${n(wide - 7)} ${BASE}H7A7 7 0 0 1 0 ${BASE - 7}V9A7 7 0 0 1 7 2Z`,
    ...best.bumps.map(([r, top], i) => {
      const [x, y] = [10 + best.at[i]! * best.stretch, top + r];
      // Cut off at the base. A small one only needs its upper half: the box has the rest.
      const cut = y + r > BASE ? BASE : y;
      const half = Math.sqrt(r * r - (cut - y) ** 2);
      return `M${n(x - half)} ${cut}A${r} ${r} 0 1 1 ${n(x + half)} ${cut}Z`;
    }),
  ];
}

/** Where your own part of the bar ends. It's as long as the distance, and never goes past Rome. */
export const planEnd = (left: number, plan: number, sizes: Sizes) => {
  const long = barLong(sizes.w, sizes.high);
  return left <= plan ? long : Math.min(barEnd(left, sizes) + (plan / sizes.rome) * long, long);
};

export function barLayers(options: BarOptions, { on, plan: yours, soft, fog: cloud, orange, sign }: BarColours): Layer[] {
  const { w, high, rome, left, lost = 0, fog, plan = 0 } = options;
  const long = barLong(w, high);
  const round = high / 2;
  const tall = barTall(high);
  const whole = { x: 0, y: 0, w, h: tall };
  const drawn = (shapes: Drawing['shapes']) => ({ ...whole, drawing: { box: [0, 0, w, tall] as const, shapes } });
  const foggy = fog === true && left > 0;
  const shown = foggy ? underCloud(left, options) : long;
  const layers: Layer[] = [
    { id: 'track', x: 0, y: TOP, w: shown, h: high, colour: soft, round: true },
    // Under the bar itself, so that it looks like the same bar going on.
    ...(plan && left > 0 ? [{ id: 'plan', x: 0, y: TOP, w: planEnd(left, plan, options), h: high, colour: yours, round: true }] : []),
    { id: 'window', x: 0, y: TOP, w: shown, h: high, round: true, clip: true, children: [{ id: 'fill', key: 'fill', x: -long, y: 0, w: long, h: high, colour: on, round: true }] },
  ];
  if (lost > 0 && left > 0) {
    // Not barEnd: this is where the design tears it. Right in front of Rome there's still room for the piece before the sign.
    const at = (km: number) => Math.max(high, ((rome - km) / rome) * long);
    const x = Math.min(at(left), long - PIECE);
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
  if (foggy) {
    const { from, to } = cloudSpan(left, options);
    const k = high / 16;
    const wide = (to - from) / k;
    // The highest bump goes 8.5 above the bar.
    layers.push({ id: 'fog', x: from, y: TOP - 9 * k, w: to - from, h: (9 + BASE) * k, drawing: { box: [0, -9, wide, 9 + BASE], shapes: cloudShapes(wide).map((d) => ({ d, fill: cloud })) } });
  }
  const size = signSize(high);
  layers.push({ id: 'sign', x: w - size * 0.95, y: TOP + round - size / 2, w: size, h: size, drawing: { box: [0, 0, 24, 24], shapes: [{ d: SIGN, stroke: sign, width: 2.7, cap: 'round', join: 'round' }] } });
  return layers;
}

/** The torn edge of the last day's bar. */
const RIP = [[0, 0], [-5, 0.28], [4, 0.52], [-4, 0.78], [0, 1]] as const;
/** The last day's distance after the vote: what counts, and the piece the mole took, dropped and tilted beside it. */
export function dayBar(lost: number, of: number, { on, orange }: { on: string; orange: string }): Drawing {
  const [w, high, y] = [332, 30, 8];
  const round = high / 2;
  const x = Math.round(((of - lost) / of) * w);
  const torn = (from: number, corners: readonly (readonly [number, number])[]) => corners.map(([a, b]) => `${n(from + a)} ${n(y + b * high)}`).join('L');
  const [cos, sin] = [Math.cos((2.5 * Math.PI) / 180), Math.sin((2.5 * Math.PI) / 180)];
  const [cx, cy] = [(x + w) / 2, y + round];
  const whole = `M${round} ${y}H${w - round}A${round} ${round} 0 0 1 ${w - round} ${y + high}H${round}A${round} ${round} 0 0 1 ${round} ${y}Z`;
  return {
    // Room at the sides and below, for the corners of the dropped piece.
    box: [-4, 0, w + 8, 56],
    shapes: x === 0 ? [{ d: whole, fill: orange }] : [
      { d: `M${round} ${y}L${torn(x, RIP)}L${round} ${y + high}A${round} ${round} 0 0 1 ${round} ${y}Z`, fill: on },
      { d: `M${torn(x + 6, RIP.toReversed())}L${w - round} ${y}A${round} ${round} 0 0 1 ${w - round} ${y + high}Z`, fill: orange, matrix: [cos, sin, -sin, cos, cx - cos * cx + sin * cy + 2, cy - sin * cx - cos * cy + 6] },
    ],
  };
}
