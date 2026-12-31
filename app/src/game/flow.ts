// A quick game from one screen to the next. The rules decide what happened, and this decides which screen comes after it.
// Nothing here draws, saves or picks by chance, so a whole game can be played in a test.
import { EASY, EXTRA, GOAL, play, quickGame, viewFor, type Action, type Seat, type ShoeId, type Trip, type Turn, type View } from '@trust-no-sole/engine';

export type Player = { name: string; shoe: ShoeId };
export type Step = 'role' | 'energy' | 'turn' | 'headline' | 'tricks' | 'early' | 'suspect' | 'errand' | 'finished' | 'morning' | 'map' | 'last' | 'verdict' | 'unmask' | 'replay' | 'again';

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
  /** The page for your finished errand has been shown. Missing in games saved before it existed. */
  cheered?: boolean;
};
/** What the green buttons say about errands. Null until they're given out. Only 'done' is about yours, and only once its page has been shown. */
export type Tracker = 'open' | 'done' | 'up' | null;
/** All a screen may know. */
export type Seen = Omit<Game, 'trip'> & { view: View; tracker: Tracker };

const YOU: Seat = 0;
export const STAYED: Turn = { move: 'stay', follow: [], alibi: 'stay', row: 'nothing', trail: null, free: false };

/** Where the arrow goes. Only these screens have one that stays in the game. The page about the tricks comes after the last Headline when that has the first sabotage. */
export const back = ({ at, view: { phase } }: Pick<Seen, 'at' | 'view'>): Step | undefined =>
  at === 'turn' ? 'energy' : at === 'suspect' ? 'headline' : at === 'verdict' ? 'last' : at === 'tricks' ? (phase === 'vote' ? 'last' : 'headline') : undefined;

const PHASE: Record<Step, View['phase']> = {
  role: 'day', energy: 'day', turn: 'day', morning: 'day', map: 'day',
  headline: 'night', tricks: 'night', early: 'night', errand: 'night', finished: 'night', suspect: 'night',
  last: 'vote', verdict: 'vote',
  unmask: 'over', replay: 'over', again: 'over',
};

/** It's day from the map, or day 1's pace, until your turn is done. Night runs from the Headline until the next map. */
export const isNight = (at: Step) => at !== 'map' && at !== 'energy' && at !== 'turn';

export function seen({ trip, ...rest }: Game): Seen {
  const view = viewFor(trip, YOU);
  return { ...rest, view, tracker: tracker(rest, view) };
}
function tracker({ told, cheered }: Omit<Game, 'trip'>, { day, you: { errand } }: View): Tracker {
  if (!errand || !(told || day > 1)) return null;
  // While your finished errand still waits for its page, this stays the same as for everyone else.
  return cheered ? 'done' : errand.daysLeft ? 'open' : 'up';
}

/** A saved game this version can go on with. */
export const canResume = ({ at, trip }: Game) => trip.version === 1 && (PHASE[at] === trip.phase || (at === 'tricks' && trip.phase === 'vote') || ((at === 'errand' || at === 'finished') && trip.phase === 'day'));

/** Brings a game saved before the errand's reward changed up to date. */
export function upgrade(game: Game): Game {
  let { trip, pace, turn, cheered } = game;
  if (cheered === undefined) {
    const { errandDone, freeUsed } = trip.seats[YOU]!;
    // These pages come before the errand's own page, so it still comes.
    cheered = errandDone !== null && (freeUsed || !['headline', 'early', 'morning'].includes(game.at));
  }
  // The free extra mile used to be a switch on a Goal day. It costs the same as the Fast day it now is.
  if (turn.free && trip.phase === 'day') {
    pace = EXTRA;
    turn = { ...turn, free: false };
    if (game.at === 'turn') trip = play(trip, { type: 'pace', seat: YOU, tenths: EXTRA }, 0);
  }
  return { ...game, trip, pace, turn, cheered };
}

/** A new day opens on Steady, or on Fast while an errand's reward makes it as cheap. */
const fresh = (trip: Trip) => ({ trip, pace: !trip.seats[YOU]!.energy ? EASY : viewFor(trip, YOU).you.free ? EXTRA : GOAL, turn: STAYED, pick: trip.seats[YOU]!.suspect });

export function newGame(player: Player, seed: number, light: number): Game {
  // You always play as an innocent for now.
  return { ...fresh(quickGame({ seed, light, ...player, role: 'innocent' })), at: 'role', turned: false, told: false, cheered: false };
}

/** How many players a turn can follow. */
export const mostFollows = (pace: number) => (pace === EXTRA ? 2 : 1);

export function choosePace(game: Game, pace: number): Game {
  const { turn } = game;
  // A Slow day has no turn.
  if (pace === EASY) return { ...game, pace, turn: STAYED };
  return { ...game, pace, turn: fit(turn, pace) };
}

export const chooseTurn = (game: Game, change: Partial<Turn>): Game => ({ ...game, turn: fit({ ...game.turn, ...change }, game.pace) });

const fit = (turn: Turn, pace: number): Turn => ({ ...turn, follow: turn.move === 'stay' ? [] : turn.follow.slice(0, mostFollows(pace)) });

/** Did the group get to Rome at this Headline, and not before? */
const justArrived = ({ trip }: Game) => {
  const lefts = viewFor(trip, YOU).days.map(({ left }) => left);
  return lefts.at(-1) === 0 && lefts.at(-2) !== 0;
};

/** The main button. `skip` leaves the night without a new suspect. `knows` is whether this phone has shown the page about the mole's tricks. */
export function next(game: Game, now: number, { skip = false, knows = true } = {}): Game {
  const { at, pick } = game;
  const go = (to: Step): Game => ({ ...game, at: to });
  const act = (trip: Trip, ...actions: Action[]) => actions.reduce((one, action) => play(one, action, now), trip);
  const done: Action = { type: 'done', seat: YOU };
  const finished = game.trip.seats[YOU]!.errandDone !== null && !game.cheered;
  // The errand comes first on day 1, because one of them starts with that night's suspect.
  const evening = () => go(game.trip.day === 1 ? 'errand' : finished ? 'finished' : 'suspect');
  const afterHeadline = () => (game.trip.phase === 'vote' ? go('verdict') : justArrived(game) ? go('early') : evening());
  const endDay = (trip: Trip): Game => {
    const evening = act(trip, done);
    // Table Talk has no screen yet, so nobody says anything.
    const after = evening.phase === 'talk' ? act(evening, done) : evening;
    return { ...game, ...fresh(after), at: after.phase === 'vote' ? 'last' : 'headline' };
  };

  switch (at) {
    case 'role':
      return go('energy');
    case 'energy': {
      const trip = act(game.trip, { type: 'pace', seat: YOU, tenths: game.pace });
      return game.pace === EASY ? endDay(trip) : { ...go('turn'), trip };
    }
    case 'turn':
      return endDay(act(game.trip, { type: 'turn', seat: YOU, turn: game.turn }));
    // The first Headline with a sabotage explains the tricks, to everyone alike. It never looks at whether one was used.
    case 'headline':
    case 'last':
      return !knows && viewFor(game.trip, YOU).days.at(-1)!.sabotage !== 'none' ? go('tricks') : afterHeadline();
    case 'tricks':
      return afterHeadline();
    case 'early':
      return evening();
    case 'errand':
      return { ...go(game.trip.phase === 'night' ? 'suspect' : 'morning'), told: true };
    case 'suspect': {
      const trip = act(game.trip, ...(skip || pick === null ? [] : [{ type: 'suspect', seat: YOU, who: pick } as const]), done);
      return { ...game, ...fresh(trip), at: trip.day === 2 && !game.told ? 'errand' : 'morning' };
    }
    case 'morning':
      return go(finished ? 'finished' : 'map');
    case 'finished':
      return { ...go(game.trip.phase === 'night' ? 'suspect' : 'map'), cheered: true };
    // Each day but the first opens with where the group is now.
    case 'map':
      return go('energy');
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
