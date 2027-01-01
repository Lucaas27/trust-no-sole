import type { Balance, Move, Strike } from './types.ts';

const shared = { rome: 1800, groupKm: 480, slipKeeps: 75, strikeTakes: 75, days: 5, bag: { sabotage: 3, falseTrail: 1, coverStory: 1 }, errandsBy: 4, oneVote: true };
const quick: Balance = { ...shared, energy: 7 };
/** One set for each way of playing. Provisional: GAMEPLAY.md, section 15. */
export const balances: { quick: Balance; first: Balance; walking: Balance } = {
  quick,
  /** Your first game: no tricks and no errands. */
  first: { ...quick, bag: { sabotage: 3, falseTrail: 0, coverStory: 0 }, errandsBy: 0 },
  walking: { ...shared, energy: null },
};

/** Levels in tenths of a goal. */
export const EASY = 5;
export const GOAL = 10;
export const EXTRA = 20;
export const PACES: readonly number[] = [EASY, GOAL, EXTRA];

/** Energy for a pace. `reward` is an errand's reward, ready to use: the next extra mile costs 1 instead of 2. */
export const costOf = (tenths: number, reward = false) => (tenths >= EXTRA ? (reward ? 1 : 2) : tenths >= GOAL ? 1 : 0);

/** Games saved before 31 December 2026 don't say. In those, slipping away and a sabotage each cost half. */
const HALF = 50;
/** What a level counts for, in thousandths of a goal, so that every number stays whole. */
const counted = ({ slipKeeps = HALF }: Balance, tenths: number, move: Move) => tenths * (move === 'slip' ? slipKeeps : 100);

/** The whole group's kilometres for a day, to the nearest ten. `total` is everyone's level in thousandths of a goal, with less for those who slipped away. */
export const covered = ({ groupKm }: Balance, players: number, total: number) => 10 * Math.floor((groupKm * total + 5000 * players) / (10000 * players));

export const groupTotal = (balance: Balance, deeds: readonly { tenths: number; move: Move }[]) => deeds.reduce((sum, { tenths, move }) => sum + counted(balance, tenths, move), 0);

/** What a sabotage destroys of a day, down to the nearest ten. All of it after a Fast day. */
export const destroyed = ({ strikeTakes = HALF }: Balance, km: number, strength: Strike['strength']) => (strength === 'all' ? km : 10 * Math.floor((km * strikeTakes) / 1000));

/** What one player's choice adds, in whole kilometres: "This adds 80 km." */
export const kmAdded = (balance: Balance, players: number, tenths: number, move: Move) => Math.round((balance.groupKm * counted(balance, tenths, move)) / (1000 * players));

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
