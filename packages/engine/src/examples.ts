import data from '../data/examples.json' with { type: 'json' };
import { balances, GOAL } from './balance.ts';
import { apply, newTrip, settle } from './rules.ts';
import type { ErrandId, Move, Row, Seat, ShoeId, Trip } from './types.ts';
import { stampFor, viewFor } from './view.ts';

type Told = { who: Seat; saw: Move }[];
export type Example = {
  players: { name: string; bot: boolean }[];
  mole: Seat;
  errands: ErrandId[];
  levels: number[][];
  free: number[][];
  turns: { day: number; seat: Seat; follows: Told; alibi: Move; row: Row; trail: Seat | null }[];
  suspects: Seat[][];
  votes: Seat[];
  claims: { night: number; seat: Seat; day: number; who: Seat; saw: Move; stamp: 'lie' | 'fooled' | null }[];
  expected: {
    days: { covered: number; slippedAway: number; lied: number; lost: number; left: number; followed: Seat[] }[];
    errandsDone: (number | null)[];
    votes: number[];
    named: Seat | null;
    spare: number;
    result: string;
  };
};
/** The three example games in GAMEPLAY.md, made by make.mjs. */
export const examples = data as unknown as Example[];

const SHOES: readonly ShoeId[] = ['bramble', 'pip', 'otto', 'magda', 'rufus', 'juno'];

/** Plays an example game through the real rules, and gives back what `expected`, `turns` and `claims` should say. */
export function playExample(example: Example): Example['expected'] & { told: { day: number; seat: Seat; follows: Told }[]; stamps: ('lie' | 'fooled' | null)[] } {
  const quick = example.players.filter(({ bot }) => !bot).length === 1;
  const seats = example.players.map((_, seat) => seat);
  let trip = newTrip({
    seed: 1,
    light: 1,
    balance: quick ? balances.quick : balances.walking,
    // Two moments for each day: its Headline and the morning after. The last one is the end of the vote.
    schedule: quick ? null : Array.from({ length: 2 * balances.walking.days }, (_, i) => i + 1),
    players: example.players.map((player, i) => ({ ...player, shoe: SHOES[i]! })),
    mole: example.mole,
    errands: example.errands,
  });
  let now = 0;
  const act = (action: Parameters<typeof apply>[1]) => (trip = apply(trip, action, now));
  const end = () => {
    if (quick) for (const seat of seats) act({ type: 'done', seat });
    now++;
    trip = settle(trip, now);
  };
  const told: { day: number; seat: Seat; follows: Told }[] = [];
  const followed: Seat[][] = [];
  for (let day = 1; day <= trip.balance.days; day++) {
    for (const seat of seats) {
      const free = example.free[seat]!.includes(day);
      act({ type: 'pace', seat, tenths: free ? GOAL : example.levels[seat]![day - 1]! });
      const turn = example.turns.find((one) => one.day === day && one.seat === seat);
      if (turn) act({ type: 'turn', seat, turn: { move: 'slip', follow: turn.follows.map(({ who }) => who), alibi: turn.alibi, row: turn.row, trail: turn.trail, free } });
      else if (free) act({ type: 'turn', seat, turn: { move: 'stay', follow: [], alibi: 'stay', row: 'nothing', trail: null, free } });
    }
    end();
    const mine = seats.map((seat) => viewFor(trip, seat).you.days.at(-1)!);
    for (const { seat } of example.turns.filter((turn) => turn.day === day)) told.push({ day, seat, follows: mine[seat]!.saw });
    followed.push(seats.filter((seat) => mine[seat]!.followed));
    if (quick) {
      // Said out loud at Table Talk. A walking trip has none yet, so there the claims are only stamped.
      for (const { night, seat, day: about, who, saw } of example.claims) if (night === day) act({ type: 'say', seat, line: { type: 'claim', day: about, who, saw }, to: null });
      end();
    }
    if (day < trip.balance.days) for (const seat of seats) act({ type: 'suspect', seat, who: example.suspects[day - 1]![seat]! });
    else for (const seat of seats) act({ type: 'vote', seat, who: example.votes[seat]! });
    end();
  }
  return { ...resultsOf(trip, followed), told, stamps: example.claims.map((claim) => stampFor(viewFor(trip, 0).ending!.replay, claim)) };
}

function resultsOf(trip: Trip, followed: Seat[][]): Example['expected'] {
  const { days, ending } = viewFor(trip, 0);
  const { errands, counts, named, spare, result } = ending!;
  return {
    days: days.map(({ covered, slippedAway, lied, lost, left }, i) => ({ covered: covered!, slippedAway, lied, lost: lost!, left: left!, followed: followed[i]! })),
    errandsDone: errands.map(({ doneOn }) => doneOn),
    votes: counts,
    named,
    spare,
    result,
  };
}
