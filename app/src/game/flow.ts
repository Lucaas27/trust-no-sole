// A quick game from one screen to the next. The rules decide what happened, and this decides which screen comes after it.
// Nothing here draws, saves or picks by chance, so a whole game can be played in a test.
import { EASY, EXTRA, GOAL, play, quickGame, viewFor, type Action, type Seat, type ShoeId, type Trip, type Turn, type View } from '@trust-no-sole/engine';

export type Player = { name: string; shoe: ShoeId };
export type Step = 'role' | 'energy' | 'turn' | 'headline' | 'early' | 'suspect' | 'errand' | 'morning' | 'last' | 'verdict' | 'unmask' | 'replay' | 'again';

/** Everything about the game being played. Screens never get this: `trip` holds the mole. They get `seen`. */
export type Game = {
  trip: Trip;
  at: Step;
  /** The shoe has been turned over once, so Continue shows. */
  turned: boolean;
  /** What's chosen but not done yet. The rules hear about it with Continue or Done. */
  pace: number;
  turn: Turn;
  pick: Seat | null;
  /** The errand page has been shown. Missing in games saved when it still came after the first Sole Suspect. */
  told?: boolean;
};
/** All a screen may know. */
export type Seen = Omit<Game, 'trip'> & { view: View };

const YOU: Seat = 0;
export const STAYED: Turn = { move: 'stay', follow: [], alibi: 'stay', row: 'nothing', trail: null, free: false };

/** Where the arrow goes. Only these screens have one that stays in the game. */
export const BACK: Partial<Record<Step, Step>> = { turn: 'energy', suspect: 'headline', verdict: 'last' };

const PHASE: Record<Step, View['phase']> = {
  role: 'day', energy: 'day', turn: 'day', morning: 'day',
  headline: 'night', early: 'night', errand: 'night', suspect: 'night',
  last: 'vote', verdict: 'vote',
  unmask: 'over', replay: 'over', again: 'over',
};

/** It's day while you choose a pace and a turn. Night runs from the Headline until the next pace. */
export const isNight = (at: Step) => at !== 'energy' && at !== 'turn';

export const seen = ({ trip, ...rest }: Game): Seen => ({ ...rest, view: viewFor(trip, YOU) });

/** A saved game this version can go on with. */
export const canResume = ({ at, trip }: Game) => trip.version === 1 && (PHASE[at] === trip.phase || (at === 'errand' && trip.phase === 'day'));

const fresh = (trip: Trip) => ({ trip, pace: trip.seats[YOU]!.energy ? GOAL : EASY, turn: STAYED, pick: trip.seats[YOU]!.suspect });

export function newGame(player: Player, seed: number, light: number): Game {
  // You always play as an innocent for now.
  return { ...fresh(quickGame({ seed, light, ...player, role: 'innocent' })), at: 'role', turned: false, told: false };
}

/** How many players a turn can follow. */
export const mostFollows = (pace: number, free: boolean) => (pace === EXTRA || free ? 2 : 1);

export function choosePace(game: Game, pace: number): Game {
  const { turn } = game;
  // An Easy day has no turn. Your guess stays, in case you change your mind.
  if (pace === EASY) return { ...game, pace, turn: { ...STAYED, row: turn.row } };
  return { ...game, pace, turn: fit({ ...turn, free: turn.free && pace === GOAL }, pace) };
}

export const chooseTurn = (game: Game, change: Partial<Turn>): Game => ({ ...game, turn: fit({ ...game.turn, ...change }, game.pace) });

const fit = (turn: Turn, pace: number): Turn => ({ ...turn, follow: turn.move === 'stay' ? [] : turn.follow.slice(0, mostFollows(pace, turn.free)) });

/** Did the group get to Rome at this Headline, and not before? */
const justArrived = ({ trip }: Game) => {
  const lefts = viewFor(trip, YOU).days.map(({ left }) => left);
  return lefts.at(-1) === 0 && lefts.at(-2) !== 0;
};

/** The main button. `skip` leaves the night without a new suspect. */
export function next(game: Game, now: number, skip = false): Game {
  const { at, pick } = game;
  const go = (to: Step): Game => ({ ...game, at: to });
  const act = (trip: Trip, ...actions: Action[]) => actions.reduce((one, action) => play(one, action, now), trip);
  const done: Action = { type: 'done', seat: YOU };
  // The errand comes first on day 1, because one of them starts with that night's suspect.
  const evening = () => go(game.trip.day === 1 ? 'errand' : 'suspect');
  const endDay = (trip: Trip): Game => {
    const after = act(trip, done);
    return { ...game, ...fresh(after), at: after.phase === 'vote' ? 'last' : 'headline' };
  };

  switch (at) {
    case 'role':
      return go('energy');
    case 'energy': {
      const trip = act(game.trip, { type: 'pace', seat: YOU, tenths: game.pace });
      // An Easy day has no turn screen, but a guess made there before still counts.
      return game.pace === EASY ? endDay(act(trip, { type: 'turn', seat: YOU, turn: game.turn })) : { ...go('turn'), trip };
    }
    case 'turn':
      return endDay(act(game.trip, { type: 'turn', seat: YOU, turn: game.turn }));
    case 'headline':
      return justArrived(game) ? go('early') : evening();
    case 'early':
      return evening();
    case 'errand':
      return { ...go(game.trip.phase === 'night' ? 'suspect' : 'morning'), told: true };
    case 'suspect': {
      const trip = act(game.trip, ...(skip || pick === null ? [] : [{ type: 'suspect', seat: YOU, who: pick } as const]), done);
      // A guess made on the errand page is about tomorrow.
      const turn = { ...STAYED, row: game.turn.row };
      return { ...game, ...fresh(trip), turn, at: trip.day === 2 && !game.told ? 'errand' : 'morning' };
    }
    case 'morning':
      return go('energy');
    case 'last':
      return go('verdict');
    case 'verdict': {
      const trip = act(game.trip, ...(pick === null ? [] : [{ type: 'vote', seat: YOU, who: pick } as const]), done);
      return { ...game, trip, at: 'unmask' };
    }
    case 'unmask':
      return go('replay');
    case 'replay':
    case 'again':
      return go('again');
  }
}
