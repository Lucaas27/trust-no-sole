import { EXTRA, GOAL } from './balance.ts';
import { STAYED } from './headline.ts';
import type { Action, Move, Seat, Trip, Turn } from './types.ts';

// The script of the first game: GAMEPLAY.md, section 12. Five parts for five bots, dealt by chance when the game starts.
// The bots only follow it. They never react to you, and never spy on you.

/** Places in `Trip.parts`. The mole's part comes first. */
const [A, B, C, D] = [1, 2, 3, 4] as const;
type Part = 0 | 1 | 2 | 3 | 4;
/** What one part does on one day. `spies` is a part, not a seat. */
type Plan = { pace: number; move: Move; spies: Part | null; alibi: Move; row: 'nothing' | 'sabotage' };

const stays = (pace: number): Plan => ({ pace, move: 'stay', spies: null, alibi: 'stay', row: 'nothing' });
const slips = (pace: number, spies: Part, alibi: Move = 'slip', row: Plan['row'] = 'nothing'): Plan => ({ pace, move: 'slip', spies, alibi, row });

/** A row for each part, with its five days. Each uses exactly 7 soles. */
const SCRIPT: readonly (readonly Plan[])[] = [
  [stays(EXTRA), stays(GOAL), slips(GOAL, C, 'stay'), slips(EXTRA, B, 'slip', 'sabotage'), slips(GOAL, A, 'stay', 'sabotage')],
  [stays(GOAL), slips(GOAL, D), stays(GOAL), stays(EXTRA), stays(EXTRA)],
  [stays(GOAL), stays(GOAL), slips(GOAL, A), stays(EXTRA), stays(EXTRA)],
  [stays(GOAL), stays(GOAL), stays(GOAL), slips(EXTRA, A), stays(EXTRA)],
  [stays(GOAL), stays(GOAL), stays(GOAL), stays(EXTRA), stays(EXTRA)],
];

/** What the bot in this seat does next. At night it suspects nobody, and it doesn't vote: only your vote counts. */
export function scripted({ day, phase, seats }: Trip, parts: readonly Seat[], seat: Seat): Action[] {
  if (phase === 'over' || seats[seat]!.done) return [];
  const done: Action = { type: 'done', seat };
  if (phase !== 'day') return [done];
  const { pace, move, spies, alibi, row } = SCRIPT[parts.indexOf(seat)]![day - 1]!;
  const turn: Turn = { ...STAYED, move, follow: spies === null ? [] : [parts[spies]!], alibi, row };
  return [{ type: 'pace', seat, tenths: pace }, { type: 'turn', seat, turn }, done];
}
