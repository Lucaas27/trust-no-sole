// What a clip is made of. A scene is a list of layers, drawn once. A frame says where each of them is at one moment.
import type { Mood, ShoeId } from './data.ts';
import { travellers } from './data.ts';
import type { Drawing, Fit } from './shapes.ts';

/** Moved by x and y points, turned by degrees, stretched, then faded. */
export type Place = readonly [x: number, y: number, turn: number, sx: number, sy: number, opacity: number];
export type Frame = Record<string, Place>;

/** One picture, or a group of them. `key` names its line in a Frame. Positions are inside the parent. */
export type Layer = {
  id: string;
  key?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  drawing?: Drawing;
  fit?: Fit;
  /** The point it turns and grows about, from its own top left. The middle if left out. */
  pivot?: readonly [number, number];
  colour?: string;
  /** A circle, or the round ends of a bar. */
  round?: boolean;
  /** Cuts off what is outside it. */
  clip?: boolean;
  /** It can be half visible. Everything else is only ever shown or hidden. */
  fades?: boolean;
  children?: readonly Layer[];
};

/** Light and dark: the page by night, the dark of a clip, and the lilac of a pool of light. */
export const DARK = '#2A0B35';
export const LILAC = '#CDB6F5';

export const stand = (id: ShoeId, mood: Mood) => travellers[id].stand[mood] ?? travellers[id].stand.neutral;

/** One shoe with two faces. The frame shows `a` or `b`. */
export const twoFaces = (key: string, id: ShoeId, size: number, a: Mood, b: Mood): Layer[] => [
  { id: `${key}a`, key: `${key}a`, x: 0, y: 0, w: size, h: size, drawing: stand(id, a) },
  { id: `${key}b`, key: `${key}b`, x: 0, y: 0, w: size, h: size, drawing: stand(id, b) },
];

/** A picture 400 wide and 420 high that covers the screen from its bottom edge, as every landscape does. */
export function landscape(w: number, h: number) {
  const unit = Math.max(w / 400, h / 420);
  const [left, top] = [(w - 400 * unit) / 2, h - 420 * unit];
  const at = (id: string, drawing: Drawing, move = 0): Layer => {
    const [x, y, bw, bh] = drawing.box;
    return { id, drawing, x: left + (x + move) * unit, y: top + y * unit, w: bw * unit, h: bh * unit };
  };
  /** For one that stays where it is: only what fits on the screen. A phone is narrow, so that's under half of it, and drawing the rest takes Android a second. */
  const seen = ({ box: [x, y, bw, bh], shapes }: Drawing): Drawing => {
    const from = Math.max(x, -left / unit);
    return { box: [from, y, Math.min(x + bw, (w - left) / unit) - from, bh], shapes };
  };
  return { unit, left, top, at, seen };
}

/** Six shoes in a row on the road, at the bottom of the screen. */
export function roadRow(key: string, w: number, h: number, seats: readonly ShoeId[], a: Mood, b: Mood): Layer[] {
  const row = w * 0.94;
  const size = row * 0.19;
  return seats.map((id, i) => ({
    id: `${key}${i}`, key: `${key}${i}`, w: size, h: size,
    x: w * 0.03 + row * (-0.012 + i * 0.1668), y: h * 0.985 - size,
    pivot: [size / 2, size * 0.88],
    children: twoFaces(`${key}${i}`, id, size, a, b),
  }));
}

/** Where each of six shoes sits in the dark, and how big the light is. */
export const SEATS = 6;
export function seatAt(seat: number, w: number, h: number): [number, number] {
  'worklet';
  return [w * (0.2 + 0.3 * (seat % 3)), h * (seat > 2 ? 0.6 : 0.4)];
}
/** A light that moves over six shoes in the dark. */
export function darkSeats(key: string, light: string, w: number, h: number, seats: readonly ShoeId[]): Layer[] {
  const pool = w * 0.41;
  const size = w * 0.3;
  return [
    { id: light, key: light, x: -pool / 2, y: -pool / 2, w: pool, h: pool, colour: LILAC, round: true },
    ...seats.map((id, i): Layer => {
      const [x, y] = seatAt(i, w, h);
      return { id: `${key}${i}`, w: size, h: size, x: x - size / 2, y: y - w * 0.16, children: twoFaces(`${key}${i}`, id, size, 'neutral', 'nervous') };
    }),
  ];
}
