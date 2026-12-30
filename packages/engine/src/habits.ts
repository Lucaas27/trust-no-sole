import type { ShoeId } from './types.ts';

/** Habits, the same whatever the role, so they never give it away. */
export type Habits = {
  /** Out of a hundred. */
  slips: number;
  /** Out of a hundred: lies when an errand asks for it. */
  lies: number;
  /** Out of a hundred: slips away and hides it for no reason at all. Without this, every other liar would be the mole. */
  fibs: number;
  /** How much they like each pace: easy, goal, extra mile. */
  paces: readonly [number, number, number];
  /** How far a hunch, a change of mood, the last pick and the crowd move their suspicion. */
  hunch: number;
  mood: number;
  clings: number;
  crowd: number;
  /** How far somebody else's word moves their suspicion. */
  sways: number;
  /** Out of a hundred: how easily they believe an answer. */
  credits: number;
  /** Out of a hundred: says something untrue about what they saw. See LIES_AS_MOLE. */
  fudges: number;
  /** Out of a hundred: how much they talk. */
  talks: number;
};
export const HABITS: Record<ShoeId, Habits> = {
  bramble: { slips: 22, lies: 45, fibs: 20, paces: [8, 60, 35], hunch: 12, mood: 2, clings: 20, crowd: 2, sways: 4, credits: 30, fudges: 24, talks: 100 },
  pip: { slips: 22, lies: 65, fibs: 30, paces: [12, 60, 30], hunch: 10, mood: 10, clings: 0, crowd: 8, sways: 12, credits: 55, fudges: 32, talks: 110 },
  otto: { slips: 20, lies: 45, fibs: 20, paces: [10, 65, 30], hunch: 8, mood: 6, clings: 4, crowd: 6, sways: 14, credits: 70, fudges: 24, talks: 100 },
  magda: { slips: 30, lies: 65, fibs: 30, paces: [10, 60, 35], hunch: 10, mood: 6, clings: 2, crowd: 8, sways: 16, credits: 50, fudges: 0, talks: 125 },
  rufus: { slips: 24, lies: 25, fibs: 8, paces: [8, 65, 35], hunch: 8, mood: 4, clings: 4, crowd: 3, sways: 7, credits: 45, fudges: 8, talks: 100 },
  juno: { slips: 42, lies: 60, fibs: 30, paces: [16, 45, 50], hunch: 12, mood: 18, clings: 0, crowd: 4, sways: 14, credits: 50, fudges: 40, talks: 110 },
  stan: { slips: 24, lies: 50, fibs: 22, paces: [12, 50, 60], hunch: 4, mood: 2, clings: 2, crowd: 2, sways: 5, credits: 40, fudges: 20, talks: 60 },
  duchess: { slips: 26, lies: 60, fibs: 30, paces: [14, 55, 35], hunch: 12, mood: 6, clings: 6, crowd: 2, sways: 7, credits: 35, fudges: 32, talks: 75 },
};

/** The mole says untrue things about what they saw this many times as often as the same shoe would when innocent. So a caught lie points at the mole only a little. */
export const LIES_AS_MOLE = 1.5;
