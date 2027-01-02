import { EXTRA, GOAL } from './balance.ts';
import { STAYED } from './headline.ts';
import type { Random } from './random.ts';
import type { Action, ErrandId, Line, Move, Seat, Trip, Turn } from './types.ts';

// The script of the first game: GAMEPLAY.md, section 12. Five parts for five bots, dealt by chance when the game starts.
// The bots only follow it. They never spy on you, and react to you only in what they answer at the tutorial's Table Talk.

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

/** Whom each bot's part suspects in the tutorial: a column for each part, the mole's first, and a row for each night. Nobody suspects you. */
const SUSPECTS: readonly (readonly Part[])[] = [
  [A, B, C, D, 0],
  [A, C, A, A, B],
  [B, B, A, 0, B],
  [C, 0, C, 0, C],
];

/** Who opens Table Talk in the tutorial, a row for each night: who speaks, what, and about whom. `claim` is what they saw that day. */
const OPENING: readonly (readonly (readonly [Part, 'accuse' | 'trust' | 'claim', Part])[])[] = [
  // Opinions only: nothing has happened that anyone could name.
  [[A, 'accuse', B], [C, 'accuse', D], [0, 'trust', C]],
  [[A, 'claim', D]],
  [[B, 'claim', A]],
  [[C, 'claim', A], [0, 'claim', B]],
  [[0, 'accuse', C], [C, 'accuse', 0]],
];

/** Tonight's first lines in the tutorial, in order. What a bot says it saw comes from the script, so it's true whatever you did. */
export const scriptedTalk = (day: number, parts: readonly Seat[]): { seat: Seat; line: Line }[] =>
  OPENING[day - 1]!.map(([speaker, type, who]) => ({ seat: parts[speaker]!, line: type === 'claim' ? { type, who: parts[who]!, day, saw: SCRIPT[who]![day - 1]!.move } : { type, who: parts[who]! } }));

/** Yours is always to spy on the same person twice. The bots get others, which change nothing they do. */
export const tutorialErrands = (random: Random): ErrandId[] => [5, ...random.shuffle<ErrandId>([1, 2, 3, 4, 6, 7, 8]).slice(0, 5)];

/** What the bot in this seat does next. It doesn't vote: only your vote counts. */
export function scripted({ day, phase, seats, errands }: Trip, parts: readonly Seat[], seat: Seat): Action[] {
  if (phase === 'over' || seats[seat]!.done) return [];
  const done: Action = { type: 'done', seat };
  // Only the tutorial has errands, and only its bots pick Sole Suspects.
  if (phase === 'night' && errands.length) return [{ type: 'suspect', seat, who: parts[SUSPECTS[day - 1]![parts.indexOf(seat)]!]! }, done];
  if (phase !== 'day') return [done];
  const { pace, move, spies, alibi, row } = SCRIPT[parts.indexOf(seat)]![day - 1]!;
  const turn: Turn = { ...STAYED, move, follow: spies === null ? [] : [parts[spies]!], alibi, row };
  return [{ type: 'pace', seat, tenths: pace }, { type: 'turn', seat, turn }, done];
}
