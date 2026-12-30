// What the drawing test measures. The pass mark is in docs/architecture.md, section 5.
export const PASS_FPS = 55;
/** The mark was set for 60 frames a second. A 120 Hz screen goes faster, and that must not make up for slow spells. */
const FULL_FPS = 60;
/** Longer than this is a frame you can see arrive late, at 60 frames a second. */
export const LATE_MS = 25;
/** Longer than this is a stutter anyone would see, so one is enough to fail. */
export const FREEZE_MS = 100;

/** `fps` is what the screen really did. `steady` is out of 60, and decides the pass. */
export type Rate = { fps: number; steady: number; slowest: number; late: number; frames: number };

/** From the milliseconds between one frame and the next. */
export function rate(gaps: readonly number[]): Rate {
  const total = gaps.reduce((sum, gap) => sum + gap, 0);
  if (total === 0) return { fps: 0, steady: 0, slowest: 0, late: 0, frames: 0 };
  const counted = gaps.reduce((sum, gap) => sum + Math.min(1, (gap * FULL_FPS) / 1000), 0);
  return { fps: (gaps.length / total) * 1000, steady: (counted / total) * 1000, slowest: Math.max(...gaps), late: gaps.filter((gap) => gap > LATE_MS).length, frames: gaps.length };
}
export const passes = (r: Rate) => r.steady >= PASS_FPS && r.slowest <= FREEZE_MS;
