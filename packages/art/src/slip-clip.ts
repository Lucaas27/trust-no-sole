// Lacing up after a turn, as a drawing of time. From design/screens/moments.js.
// It isn't given the turn: one peep for every plan. The shoe looks left, looks right and ducks.
import { back, part, smooth } from './curves.ts';
import { lacing, type ShoeId } from './data.ts';
import { LILAC, twoFaces, type Frame, type Layer, type Place } from './layers.ts';

const INK = '#2A1238';
const GREEN = '#0F6B4F';
const WHITE = '#FFFFFF';
const HOLES = [8, 20, 32, 56, 68, 80];
/** Each lace crosses from one hole to another, in shares of the screen, from the bottom up. */
const LACES = [[68, 80], [56, 68], [32, 56], [20, 32], [8, 20]].flatMap(([a, b]) => [[22, b!, 78, a!], [78, b!, 22, a!]]);
const LACE = 7;
/** The halves cover half the screen and a little more, and go too far for a moment as they meet. */
const HALF = 0.505;

const length = (lace: readonly number[], w: number, h: number) => {
  'worklet';
  return Math.hypot(((lace[2] - lace[0]) * w) / 100, ((lace[3] - lace[1]) * h) / 100);
};

export function slipFrame(t: number, w: number, h: number): Frame {
  'worklet';
  const f: Record<string, Place> = {};
  const shut = back(part(t, 0.36, 0.66));
  f.upper = [0, (shut - 1) * 1.01 * HALF * h, 0, 1, 1, 1];
  f.lower = [0, (1 - shut) * 1.01 * HALF * h, 0, 1, 1, 1];
  f.laces = [0, 0, 0, 1, 1, part(t, 0.6, 0.72)];
  for (let i = 0; i < LACES.length; i++) {
    const lace = LACES[i];
    const j = Math.floor(i / 2);
    const k = part(t, 0.75 + j * 0.14, 0.92 + j * 0.14);
    const turn = (Math.atan2((lace[3] - lace[1]) * h, (lace[2] - lace[0]) * w) * 180) / Math.PI;
    f[`lace${i}`] = [0, 0, turn, 1, 1, k > 0 ? 1 : 0];
    // The lace slides out of a slot of its own length.
    f[`pull${i}`] = [-(1 - k) * (length(lace, w, h) + LACE), 0, 0, 1, 1, 1];
  }
  const eyelet = back(part(t, 0.7, 1));
  const closed = smooth(part(t, 2.5, 2.7));
  f.eyelet = [0, 0, 0, eyelet * (1 - closed), eyelet * (1 - closed), eyelet > 0.01 && closed < 1 ? 1 : 0];
  const look = t < 1.6 ? -1 : t < 1.8 ? 1 : t < 2 ? -1 : 1;
  const up = back(part(t, 0.95, 1.3)) * (1 - smooth(part(t, 2.2, 2.45)));
  const hop = Math.abs(Math.sin(part(t, 1.55, 2.15) * Math.PI * 3)) * 7;
  f.peep = [0, (1 - up) * 104 - hop, 0, -look, 1, 1];
  f.peepa = [0, 0, 0, 1, 1, t > 1.3 ? 0 : 1];
  f.peepb = [0, 0, 0, 1, 1, t > 1.3 ? 1 : 0];
  const bow = back(part(t, 2.68, 2.95));
  f.bow = [0, 0, 0, bow, bow, t > 2.68 ? 1 : 0];
  f.tied = [0, 0, 0, 1, 1, part(t, 2.85, 3.1)];
  return f;
}

export function slipLayers(w: number, h: number, shoe: ShoeId): Layer[] {
  const full = { x: 0, y: 0, w, h };
  const half = h * HALF;
  // Taller than half on the outside, so no gap shows at the edge while they go too far.
  const more = h * 0.1;
  const [cx, cy] = [w / 2, h * 0.44];
  return [
    { id: 'upper', key: 'upper', x: 0, y: -more, w, h: half + more, colour: GREEN },
    { id: 'lower', key: 'lower', x: 0, y: h - half, w, h: half + more, colour: GREEN },
    {
      id: 'laces', key: 'laces', fades: true, ...full,
      children: [
        ...LACES.map((lace, i): Layer => {
          const long = length(lace, w, h) + LACE;
          const at = { w: long, h: LACE, round: true };
          return {
            id: `lace${i}`, key: `lace${i}`, ...at, clip: true,
            x: (lace[0]! * w) / 100 - LACE / 2, y: (lace[1]! * h) / 100 - LACE / 2, pivot: [LACE / 2, LACE / 2],
            children: [{ id: `pull${i}`, key: `pull${i}`, x: 0, y: 0, ...at, colour: WHITE }],
          };
        }),
        ...HOLES.flatMap((y) => [22, 78].map((x): Layer => ({
          id: `hole${x} ${y}`, x: (x * w) / 100 - 13, y: (y * h) / 100 - 13, w: 26, h: 26, colour: '#E3A867', round: true,
          children: [{ id: 'in', x: 6, y: 6, w: 14, h: 14, colour: INK, round: true }],
        }))),
      ],
    },
    {
      id: 'eyelet', key: 'eyelet', x: cx - 100, y: cy - 100, w: 200, h: 200, colour: INK, round: true,
      children: [{
        id: 'inside', x: 12, y: 12, w: 176, h: 176, colour: LILAC, round: true, clip: true,
        children: [
          { id: 'road', x: 0, y: 152, w: 176, h: 24, colour: WHITE },
          { id: 'peep', key: 'peep', x: 32, y: 38, w: 112, h: 112, children: twoFaces('peep', shoe, 112, 'neutral', 'suspicious') },
          { id: 'bush', x: 14, y: 84, w: 150, h: 100, drawing: lacing.bush },
        ],
      }],
    },
    { id: 'bow', key: 'bow', x: cx - 105, y: cy - 105, w: 210, h: 210, drawing: lacing.bow },
  ];
}
