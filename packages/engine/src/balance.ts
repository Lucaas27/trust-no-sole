import type { Balance, Move } from './types.ts';

const shared = { rome: 1680, groupKm: 480, days: 5, bag: { sabotage: 3, falseTrail: 1, coverStory: 1 }, errandsBy: 4 };
/** One set for each way of playing. Provisional: GAMEPLAY.md, section 15. */
export const balances: { quick: Balance; walking: Balance } = {
  quick: { ...shared, energy: 7 },
  walking: { ...shared, energy: null },
};

/** Levels in tenths of a goal. */
export const EASY = 5;
export const GOAL = 10;
export const EXTRA = 20;
export const PACES: readonly number[] = [EASY, GOAL, EXTRA];

/** Energy for a pace. `reward` is an errand's reward, ready to use: the next extra mile costs 1 instead of 2. */
export const costOf = (tenths: number, reward = false) => (tenths >= EXTRA ? (reward ? 1 : 2) : tenths >= GOAL ? 1 : 0);

const counted = (tenths: number, move: Move) => (move === 'slip' ? tenths / 2 : tenths);

/** The whole group's kilometres for a day, to the nearest ten. `tenths` is everyone's level added up, after halving. */
export const covered = ({ groupKm }: Balance, players: number, tenths: number) => 10 * Math.floor((groupKm * tenths + 50 * players) / (100 * players));

export const groupTenths = (deeds: readonly { tenths: number; move: Move }[]) => deeds.reduce((sum, { tenths, move }) => sum + counted(tenths, move), 0);

/** What one player's choice adds, in whole kilometres: "This adds 80 km." */
export const kmAdded = ({ groupKm }: Balance, players: number, tenths: number, move: Move) => Math.round((groupKm * counted(tenths, move)) / (10 * players));

/** What a pace leaves, for the energy screen. Null if there isn't enough energy for it. */
export function energyAfter({ days }: Balance, energy: number, day: number, tenths: number, reward = false) {
  const left = energy - costOf(tenths, reward);
  if (left < 0) return null;
  const daysAfter = days - day;
  // A reward that waits makes one of the later extra miles cheaper.
  const most = 2 * daysAfter - (reward && tenths < EXTRA && daysAfter ? 1 : 0);
  return {
    left,
    daysAfter,
    /** Later days that can't have a turn. */
    easyDays: Math.max(0, daysAfter - left),
    /** The most energy the later days can use. */
    most,
    /** Energy there is no day left to use. */
    wasted: Math.max(0, left - most),
  };
}
