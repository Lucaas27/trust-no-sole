// What the drawing test measures. The pass mark is in docs/architecture.md, section 5.
export const PASS_FPS = 55;
/** Longer than this is a frame you can see arrive late, at 60 frames a second. */
export const LATE_MS = 25;
/** Longer than this is a stutter anyone would see, so one is enough to fail. */
export const FREEZE_MS = 100;

export type Rate = { fps: number; slowest: number; late: number; frames: number };

/** From the milliseconds between one frame and the next. */
export function rate(gaps: readonly number[]): Rate {
  const total = gaps.reduce((sum, gap) => sum + gap, 0);
  if (total === 0) return { fps: 0, slowest: 0, late: 0, frames: 0 };
  return { fps: (gaps.length / total) * 1000, slowest: Math.max(...gaps), late: gaps.filter((gap) => gap > LATE_MS).length, frames: gaps.length };
}
export const passes = (r: Rate) => r.fps >= PASS_FPS && r.slowest <= FREEZE_MS;
