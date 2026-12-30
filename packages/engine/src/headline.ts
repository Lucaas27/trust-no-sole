import { covered, EXTRA, GOAL, groupTenths } from './balance.ts';
import type { DayRecord, Deed, ErrandId, Move, Seat, Strike, Trip, Turn } from './types.ts';

export const STAYED: Turn = { move: 'stay', follow: [], alibi: 'stay', row: 'nothing', trail: null, free: false };

/** The row counts only if it's still in the bag. A trick needs a sabotage to go with it. */
export const inBag = ({ bag }: Trip, row: Turn['row']) => row === 'nothing' || (bag.sabotage > 0 && bag[row] > 0);

/** An errand's reward, not used yet. Errands finish at a Headline or in the morning, so the next turn is always on a later day. */
export const hasFree = ({ seats }: Trip, seat: Seat) => seats[seat]!.errandDone !== null && !seats[seat]!.freeUsed;

/** What a follower is told. The mole is never fooled by their own False Trail, and can't follow themselves. */
function sighting(who: Seat, moved: Move, strike: Strike | null, mole: Seat, follower: Seat): Move {
  if (follower === mole || !strike) return moved;
  if (strike.row === 'falseTrail' && strike.trail === who) return 'slip';
  if (strike.row === 'coverStory' && who === mole) return 'stay';
  return moved;
}

/** Works out a finished day. */
export function workOutDay(trip: Trip): DayRecord {
  const { balance, players, mole } = trip;
  const plans = trip.seats.map(({ tenths, turn }, seat) => {
    const reached = tenths ?? 0;
    // Without the goal the whole plan is cancelled: they stayed, and that's what everyone is told.
    const plan = reached >= GOAL && turn ? turn : STAYED;
    // Quick games use the reward by themselves on the next extra mile. Games saved before that rule may still ask for it on a goal day, for the same energy.
    const quick = trip.seats[seat]!.energy !== null;
    const free = hasFree(trip, seat) && (reached < EXTRA ? plan.free : quick);
    return { ...plan, free, tenths: free ? EXTRA : reached };
  });
  const { row, trail, move, tenths } = plans[mole]!;
  const strike: Strike | null = move === 'slip' && row !== 'nothing' && inBag(trip, row) ? { strength: tenths >= EXTRA ? 'all' : 'half', row, trail } : null;
  const deeds = plans.map(({ follow, ...plan }, seat): Deed => ({
    ...plan,
    follows: follow.slice(0, plan.tenths >= EXTRA ? 2 : 1).map((who) => ({ who, saw: sighting(who, plans[who]!.move, strike, mole, seat) })),
  }));
  const km = covered(balance, players.length, groupTenths(deeds));
  const lost = !strike ? 0 : strike.strength === 'all' ? km : 10 * Math.floor(km / 20);
  return { deeds, strike, covered: km, lost, suspects: null };
}

export const wasFollowed = ({ deeds }: DayRecord, seat: Seat) => deeds.some(({ follows }) => follows.some(({ who }) => who === seat));

export const countPicks = (picks: readonly (Seat | null)[]) => picks.map((_, seat) => picks.filter((who) => who === seat).length);

/** Errands settled at a Headline. They're given out after the first one, so day 1 never counts. */
export function errandDoneByDay(errand: ErrandId, seat: Seat, history: readonly DayRecord[]): boolean {
  const today = history.at(-1)!;
  const { move, alibi, tenths } = today.deeds[seat]!;
  if (history.length < 2) return false;
  switch (errand) {
    case 1:
      return move === 'slip' && alibi === 'stay';
    case 2:
      return move === 'stay' && alibi === 'slip';
    case 5: {
      const followed = history.slice(1).flatMap(({ deeds }) => deeds[seat]!.follows.map(({ who }) => who));
      return new Set(followed).size < followed.length;
    }
    case 7:
      return move === 'stay' && wasFollowed(today, seat);
    case 8:
      return move === 'slip' && tenths >= EXTRA;
    default:
      return false;
  }
}

/** These are finished by the night's picks, so the Headline can't announce them. */
export const byNight = (errand: ErrandId) => errand === 3 || errand === 4 || errand === 6;

/** Errands settled in the morning, when the night's picks are counted. */
export function errandDoneByNight(errand: ErrandId, seat: Seat, history: readonly DayRecord[]): boolean {
  const nights = history.map(({ suspects }) => suspects!);
  const counts = countPicks(nights.at(-1)!);
  const mine = nights.map((picks) => picks[seat] ?? null);
  const tonight = mine.at(-1) ?? null;
  switch (errand) {
    case 3:
      return counts[seat]! > 0 && counts[seat] === Math.max(...counts);
    case 4: {
      const three = mine.slice(-3);
      return three.length === 3 && three.every((who) => who !== null) && new Set(three).size === 3;
    }
    case 6:
      return tonight !== null && counts[tonight]! >= 3;
    default:
      return false;
  }
}
