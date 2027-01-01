// A quick game from one screen to the next. The rules decide what happened, and this decides which screen comes after it.
// Nothing here draws, saves or picks by chance, so a whole game can be played in a test.
import { EASY, EXTRA, firstGame as scripted, GOAL, play, quickGame, viewFor, type Action, type Seat, type ShoeId, type Trip, type Turn, type View } from '@trust-no-sole/engine';

export type Player = { name: string; shoe: ShoeId };
/** What you'll do and say today, as far as you've chosen it. The rules only ever get a whole one. */
export type Choices = Omit<Turn, 'move' | 'alibi'> & { move: Turn['move'] | null; alibi: Turn['alibi'] | null };
/** `energy` is the day's page: the pace, what you'll do and what you'll say. Saved games know it by that name. */
export type Step = 'role' | 'energy' | 'headline' | 'tricks' | 'early' | 'suspect' | 'errand' | 'finished' | 'morning' | 'map' | 'last' | 'verdict' | 'unmask' | 'replay' | 'again';

/** Everything about the game being played. Screens never get this: `trip` holds the mole. They get `seen`. */
export type Game = {
  trip: Trip;
  at: Step;
  /** The shoe has been turned over once, so Continue shows. */
  turned: boolean;
  /** What's chosen but not done yet. The rules hear about it with Done. */
  pace: number;
  turn: Choices;
  pick: Seat | null;
  /** `turn` holds only what the player chose. Missing in games saved when it was filled in by itself. */
  asks?: boolean;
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
const NOTHING: Choices = { move: null, follow: [], alibi: null, row: 'nothing', trail: null, free: false };

const isWhole = (turn: Choices): turn is Turn => turn.move !== null && turn.alibi !== null && (turn.move === 'stay' || turn.follow.length > 0);
/** What Done still needs, the first in the order of the page: what you'll do, who to spy on, or what you'll say. */
export const missing = (turn: Choices) => (isWhole(turn) ? null : turn.move === null ? 'do' : turn.move === 'slip' && !turn.follow.length ? 'who' : 'say');

/** Where the arrow goes. Only these screens have one that stays in the game. The page about the tricks comes after the last Headline when that has the first sabotage. */
export const back = ({ at, view: { phase } }: Pick<Seen, 'at' | 'view'>): Step | undefined =>
  at === 'suspect' ? 'headline' : at === 'verdict' ? 'last' : at === 'tricks' ? (phase === 'vote' ? 'last' : 'headline') : undefined;

const PHASE: Record<Step, View['phase']> = {
  role: 'day', energy: 'day', morning: 'day', map: 'day',
  headline: 'night', tricks: 'night', early: 'night', errand: 'night', finished: 'night', suspect: 'night',
  last: 'vote', verdict: 'vote',
  unmask: 'over', replay: 'over', again: 'over',
};

/** It's day from the map until Done. Night runs from the Headline until the next map. */
export const isNight = (at: Step) => at !== 'map' && at !== 'energy';

export function seen({ trip, ...rest }: Game): Seen {
  const view = viewFor(trip, YOU);
  return { ...rest, view, tracker: tracker(rest, view) };
}
function tracker({ told, cheered }: Omit<Game, 'trip'>, { day, you: { errand } }: View): Tracker {
  if (!errand || !(told || day > 1)) return null;
  // While your finished errand still waits for its page, this stays the same as for everyone else.
  return cheered ? 'done' : errand.daysLeft ? 'open' : 'up';
}

/** What you'll do and say used to have a page of its own, after the pace. */
const pageOf = (at: Step | 'turn'): Step => (at === 'turn' ? 'energy' : at);

/** A saved game this version can go on with. */
export function canResume({ at: saved, trip }: Game) {
  const at = pageOf(saved);
  return trip.version === 1 && (PHASE[at] === trip.phase || (at === 'tricks' && trip.phase === 'vote') || ((at === 'errand' || at === 'finished') && trip.phase === 'day'));
}

/** Brings a game saved by an earlier version up to date. */
export function upgrade(game: Game): Game {
  const { trip } = game;
  let { pace, turn, cheered } = game;
  if (cheered === undefined) {
    const { errandDone, freeUsed } = trip.seats[YOU]!;
    // These pages come before the errand's own page, so it still comes.
    cheered = errandDone !== null && (freeUsed || !['headline', 'early', 'morning'].includes(game.at));
  }
  // The free extra mile used to be a switch on a Goal day. It costs the same as the Fast day it now is.
  if (turn.free && trip.phase === 'day') {
    pace = EXTRA;
    turn = { ...turn, free: false };
  }
  // Nothing says whether these were chosen or filled in. Stay was the first choice, so it may be nobody's. Nobody slips away by accident, but what they'd say was filled in then too.
  if (!game.asks) turn = { ...turn, move: turn.move === 'slip' ? 'slip' : null, alibi: null };
  return { ...game, at: pageOf(game.at), pace, turn, cheered, asks: true };
}

/** A new day opens on Steady, or on Fast while an errand's reward makes it as cheap. */
const fresh = (trip: Trip) => ({ trip, pace: !trip.seats[YOU]!.energy ? EASY : viewFor(trip, YOU).you.free ? EXTRA : GOAL, turn: NOTHING, pick: trip.seats[YOU]!.suspect });

export function newGame(player: Player, seed: number, light: number): Game {
  // You always play as an innocent for now.
  return { ...fresh(quickGame({ seed, light, ...player, role: 'innocent' })), at: 'role', turned: false, told: false, cheered: false, asks: true };
}

/** The first game, which teaches one new thing a day. It opens on Fast, and only on day 1. */
export const firstGame = (player: Player, seed: number, light: number): Game => ({ ...fresh(scripted({ seed, light, ...player })), pace: EXTRA, at: 'role', turned: false, told: false, cheered: false, asks: true });
const isFirst = ({ parts }: Trip) => parts !== undefined;

/** How many players a turn can follow. */
export const mostFollows = (pace: number) => (pace === EXTRA ? 2 : 1);

export function choosePace(game: Game, pace: number): Game {
  // On a Slow day everyone stays, and the rules never hear of a turn. What was chosen waits for another pace.
  return pace === EASY ? { ...game, pace } : { ...game, pace, turn: fit(game.turn, pace) };
}

export function chooseTurn(game: Game, change: Partial<Turn>): Game {
  const { move } = game.turn;
  // Someone who changes their mind says it again. The old words could be a lie nobody meant.
  const switched = move !== null && change.move !== undefined && change.move !== move;
  const turn = fit({ ...game.turn, ...(switched && { alibi: null }), ...change }, game.pace);
  // Until the first game teaches that anyone can lie, on day 3, the app tells the truth for you.
  return { ...game, turn: isFirst(game.trip) && game.trip.day < 3 ? { ...turn, alibi: turn.move } : turn };
}

const fit = (turn: Choices, pace: number): Choices => ({ ...turn, follow: turn.move === 'slip' ? turn.follow.slice(0, mostFollows(pace)) : [] });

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
  const first = isFirst(game.trip);
  /** The night of a first game has nothing to do, so the next day opens at once. */
  const morning = (): Game => ({ ...game, ...fresh(act(game.trip, done)), at: 'map' });
  // The errand comes first on day 1, because one of them starts with that night's suspect.
  const evening = () => first ? morning() : go(game.trip.day === 1 ? 'errand' : finished ? 'finished' : 'suspect');
  const afterHeadline = () => (game.trip.phase === 'vote' ? go('verdict') : justArrived(game) ? go('early') : evening());
  const endDay = (trip: Trip): Game => {
    const evening = act(trip, done);
    // Table Talk has no screen yet, so nobody says anything.
    const after = evening.phase === 'talk' ? act(evening, done) : evening;
    return { ...game, ...fresh(after), at: after.phase === 'vote' ? 'last' : 'headline' };
  };

  switch (at) {
    // Every day opens with where the group is: day 1 at the start.
    case 'role':
      return go('map');
    case 'energy': {
      const { pace, turn } = game;
      const travel: Action = { type: 'pace', seat: YOU, tenths: pace };
      // Everyone stays on a Slow day, and on day 1 of a first game.
      if (pace === EASY || (first && game.trip.day === 1)) return endDay(act(game.trip, travel));
      return isWhole(turn) ? endDay(act(game.trip, travel, { type: 'turn', seat: YOU, turn })) : game;
    }
    // The first Headline with a sabotage explains the tricks, to everyone alike. It never looks at whether one was used.
    case 'headline':
    case 'last':
      // A first game has no tricks to explain.
      return !first && !knows && viewFor(game.trip, YOU).days.at(-1)!.sabotage !== 'none' ? go('tricks') : afterHeadline();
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
