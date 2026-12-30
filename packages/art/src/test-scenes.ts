// The two small scenes of the drawing test: Rufus walking, and his six faces landing one after another.
import { bezier, mix, part } from './curves.ts';
import { travellers, type Mood } from './data.ts';
import type { Frame } from './unmask-frames.ts';
import type { Layer } from './unmask-scene.ts';
import { FEET, walkPose, WALKS } from './walk.ts';

const FACES = ['shocked', 'suspicious', 'laughing', 'nervous', 'smug', 'innocent'] as const satisfies readonly Mood[];
const POP = [0.3, 1.7, 0.5, 1] as const;

const middle = (w: number, h: number) => {
  const size = w * 0.8;
  return { x: (w - size) / 2, y: (h - size) / 2, w: size, h: size };
};

export function walkScene(w: number, h: number): Layer[] {
  const at = middle(w, h);
  return [{ id: 'walk', key: 'walk', ...at, drawing: travellers.rufus.stand.neutral, pivot: [at.w * FEET.x, at.h * FEET.y] }];
}
export function walkFrame(t: number, w: number): Frame {
  'worklet';
  const p = walkPose(WALKS.rufus, t);
  return { walk: [p.x * w * 0.8, p.y * w * 0.8, p.turn, p.sx, p.sy, 1] };
}

export function facesScene(w: number, h: number): Layer[] {
  return FACES.map((mood, i) => ({ id: mood, key: `face${i}`, ...middle(w, h), drawing: travellers.rufus.stand[mood] }));
}
/** Each face pops in for 0.38 seconds, then holds still. */
export function facesFrame(t: number): Frame {
  'worklet';
  const f: Record<string, Frame[string]> = {};
  const now = Math.floor(t) % 6;
  const k = bezier(part(t % 1, 0, 0.38), POP);
  for (let i = 0; i < 6; i++) f[`face${i}`] = i === now ? [0, 0, mix(-8, 0, k), mix(0.6, 1, k), mix(0.6, 1, k), 1] : [0, 0, 0, 1, 1, 0];
  return f;
}
