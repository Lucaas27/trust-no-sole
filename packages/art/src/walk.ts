// How each shoe walks, from design/characters/motion.css. Nothing here ever depends on a role.
import { bezier, mix } from './curves.ts';

/** Moved by x and y as a share of the drawing's size, turned by `turn` degrees, then stretched. */
export type Pose = { x: number; y: number; turn: number; sx: number; sy: number };
type Step = readonly [at: number, x: number, y: number, turn: number, sx: number, sy: number];
type Walk = { seconds: number; curve: readonly number[]; steps: readonly Step[] };

const EASE = [0.25, 0.1, 0.25, 1] as const;
export const WALKS = {
  rufus: { seconds: 0.6, curve: EASE, steps: [[0, 0, 0, 0, 1.06, 0.92], [0.14, 0, -0.03, 5, 0.96, 1.06], [0.42, 0, -0.13, -3, 1, 1], [0.66, 0, -0.02, -7, 1, 1], [0.8, 0, 0, 0, 1.07, 0.9], [0.9, 0, 0, 0, 1.02, 0.97], [1, 0, 0, 0, 1.06, 0.92]] },
  bramble: { seconds: 0.8, curve: EASE, steps: [[0, 0, 0, 0, 1.05, 0.94], [0.3, 0, -0.1, -9, 1, 1], [0.52, 0, -0.1, -10, 1, 1], [0.64, 0, 0, 0, 1.1, 0.86], [0.76, 0, 0, 0, 0.98, 1.03], [1, 0, 0, 0, 1.05, 0.94]] },
  pip: { seconds: 0.4, curve: EASE, steps: [[0, 0, 0, 4, 1.03, 0.96], [0.25, 0, -0.07, 8, 1, 1], [0.5, 0, 0, -1, 1.03, 0.96], [0.75, 0, -0.07, -5, 1, 1], [1, 0, 0, 4, 1.03, 0.96]] },
  otto: { seconds: 0.7, curve: EASE, steps: [[0, 0, 0, 0, 1, 1], [0.3, 0, -0.03, 13, 1, 1], [0.55, 0, -0.07, -6, 1, 1], [0.72, 0, 0, -9, 1, 1], [0.84, 0, 0, 0, 1.06, 0.88], [1, 0, 0, 0, 1, 1]] },
  magda: { seconds: 0.66, curve: EASE, steps: [[0, 0, 0, -4, 1.02, 0.97], [0.25, 0, -0.08, 3, 1, 1], [0.5, 0, 0, 6, 1.03, 0.96], [0.75, 0, -0.08, 0, 1, 1], [1, 0, 0, -4, 1.02, 0.97]] },
  stan: { seconds: 0.84, curve: [0.3, 0, 0.7, 1], steps: [[0, 0, 0, 0, 1, 1], [0.24, 0, 0, 0, 1, 1], [0.46, 0, -0.08, -4, 1, 1], [0.62, 0, 0, -8, 1, 1], [0.7, 0, 0, -8, 1, 1], [0.78, 0, 0, 0, 1, 1], [1, 0, 0, 0, 1, 1]] },
  juno: { seconds: 1.5, curve: [0.42, 0, 0.58, 1], steps: [[0, -0.07, 0, -3, 1, 1], [0.3, 0.03, 0, 5, 1, 1], [0.55, 0.08, 0, 2, 1, 1], [0.75, 0.01, 0, -10, 1, 1], [1, -0.07, 0, -3, 1, 1]] },
  duchess: { seconds: 0.5, curve: EASE, steps: [[0, 0, 0, 0, 1, 1], [0.25, 0, -0.045, 2, 1, 1], [0.5, 0, 0, 0, 1, 1], [0.75, 0, -0.045, -1.5, 1, 1], [1, 0, 0, 0, 1, 1]] },
} as const satisfies Record<string, Walk>;

/** A shoe turns and stretches about the ground under its middle. */
export const FEET = { x: 0.5, y: 0.883 };

export function walkPose(walk: Walk, seconds: number): Pose {
  'worklet';
  const t = (seconds / walk.seconds) % 1;
  let i = 0;
  while (i < walk.steps.length - 2 && t >= walk.steps[i + 1][0]) i++;
  const a = walk.steps[i];
  const b = walk.steps[i + 1];
  const k = bezier((t - a[0]) / (b[0] - a[0]), walk.curve);
  return { x: mix(a[1], b[1], k), y: mix(a[2], b[2], k), turn: mix(a[3], b[3], k), sx: mix(a[4], b[4], k), sy: mix(a[5], b[5], k) };
}
